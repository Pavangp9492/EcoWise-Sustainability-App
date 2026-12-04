-- ============================================================================
-- EcoWise — Initial Supabase PostgreSQL Schema, RLS Policies & Scoring RPCs
-- Execute this script in the Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) > 0),
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. WASTE LOGS TABLE
CREATE TABLE IF NOT EXISTS public.waste_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_name text NOT NULL CHECK (char_length(trim(item_name)) > 0),
  waste_category text NOT NULL CHECK (
    waste_category IN (
      'Wet Waste',
      'Dry Waste',
      'Recyclable',
      'E-Waste',
      'Donate / Reuse',
      'Hazardous Disposal'
    )
  ),
  recommended_action text NOT NULL,
  points_awarded integer NOT NULL DEFAULT 10 CHECK (points_awarded = 10),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_waste_logs_user_created
  ON public.waste_logs (user_id, created_at DESC);

-- 3. CHALLENGE COMPLETIONS TABLE
CREATE TABLE IF NOT EXISTS public.challenge_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  challenge_id text NOT NULL,
  points_awarded integer NOT NULL CHECK (points_awarded BETWEEN 10 AND 50),
  completed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_challenge UNIQUE (user_id, challenge_id)
);

CREATE INDEX IF NOT EXISTS idx_challenge_completions_user
  ON public.challenge_completions (user_id, completed_at DESC);

-- 4. QUIZ ATTEMPTS TABLE
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score integer NOT NULL CHECK (score >= 0 AND score <= 200 AND score % 20 = 0),
  total_questions integer NOT NULL CHECK (total_questions > 0 AND total_questions <= 20),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_created
  ON public.quiz_attempts (user_id, created_at DESC);

-- 5. ACTIVITY LOGS TABLE
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_type text NOT NULL CHECK (
    activity_type IN ('waste_sorted', 'challenge_completed', 'quiz_completed')
  ),
  description text NOT NULL,
  points integer NOT NULL DEFAULT 0 CHECK (points >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created
  ON public.activity_logs (user_id, created_at DESC);

-- 6. CHAT HISTORY TABLE
CREATE TABLE IF NOT EXISTS public.chat_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message text NOT NULL CHECK (char_length(trim(message)) > 0),
  response text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chat_history_user_created
  ON public.chat_history (user_id, created_at ASC);

-- ============================================================================
-- PROFILE AUTO-CREATION TRIGGER ON USER SIGNUP
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waste_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_history ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Waste logs policies (inserts go through secure RPC)
CREATE POLICY "Users can view own waste logs"
  ON public.waste_logs FOR SELECT
  USING (auth.uid() = user_id);

-- Challenge completions policies (inserts go through secure RPC)
CREATE POLICY "Users can view own challenge completions"
  ON public.challenge_completions FOR SELECT
  USING (auth.uid() = user_id);

-- Quiz attempts policies (inserts go through secure RPC)
CREATE POLICY "Users can view own quiz attempts"
  ON public.quiz_attempts FOR SELECT
  USING (auth.uid() = user_id);

-- Activity logs policies (inserts go through secure RPC)
CREATE POLICY "Users can view own activity logs"
  ON public.activity_logs FOR SELECT
  USING (auth.uid() = user_id);

-- Chat history policies
CREATE POLICY "Users can view own chat history"
  ON public.chat_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own chat history"
  ON public.chat_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- SECURE SERVER-SIDE / DATABASE SCORING FUNCTIONS (RPCs)
-- Never trust arbitrary point values submitted by the frontend.
-- ============================================================================

-- 1. Log waste identification (+10 points fixed)
CREATE OR REPLACE FUNCTION public.log_waste_identification(
  p_item_name text,
  p_waste_category text,
  p_recommended_action text
)
RETURNS public.waste_logs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.waste_logs;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  INSERT INTO public.waste_logs (user_id, item_name, waste_category, recommended_action, points_awarded)
  VALUES (v_uid, trim(p_item_name), p_waste_category, trim(p_recommended_action), 10)
  RETURNING * INTO v_row;

  INSERT INTO public.activity_logs (user_id, activity_type, description, points)
  VALUES (v_uid, 'waste_sorted', 'Identified ' || trim(p_item_name) || ' (' || p_waste_category || ')', 10);

  RETURN v_row;
END;
$$;

-- 2. Complete an eco challenge (fixed server-validated points, one-time only)
CREATE OR REPLACE FUNCTION public.complete_eco_challenge(
  p_challenge_id text
)
RETURNS public.challenge_completions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_points integer;
  v_title text;
  v_row public.challenge_completions;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  CASE p_challenge_id
    WHEN 'refillable-bottle' THEN
      v_title := 'Use a Refillable Bottle';
      v_points := 20;
    WHEN 'avoid-single-use-plastic' THEN
      v_title := 'Avoid Single-Use Plastic';
      v_points := 30;
    WHEN 'public-transport' THEN
      v_title := 'Use Public Transport';
      v_points := 40;
    WHEN 'switch-off-lights' THEN
      v_title := 'Switch Off Unused Lights';
      v_points := 15;
    WHEN 'plant-a-plant' THEN
      v_title := 'Plant or Grow a Plant';
      v_points := 50;
    ELSE
      RAISE EXCEPTION 'Invalid challenge ID: %', p_challenge_id;
  END CASE;

  INSERT INTO public.challenge_completions (user_id, challenge_id, points_awarded)
  VALUES (v_uid, p_challenge_id, v_points)
  RETURNING * INTO v_row;

  INSERT INTO public.activity_logs (user_id, activity_type, description, points)
  VALUES (v_uid, 'challenge_completed', 'Completed challenge: ' || v_title, v_points);

  RETURN v_row;
END;
$$;

-- 3. Submit EcoSort quiz attempt (+20 points per correct answer, max 200)
CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(
  p_correct_count integer,
  p_total_questions integer
)
RETURNS public.quiz_attempts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_score integer;
  v_row public.quiz_attempts;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_total_questions <> 10 OR p_correct_count < 0 OR p_correct_count > p_total_questions THEN
    RAISE EXCEPTION 'Invalid quiz submission';
  END IF;

  v_score := p_correct_count * 20;

  INSERT INTO public.quiz_attempts (user_id, score, total_questions)
  VALUES (v_uid, v_score, p_total_questions)
  RETURNING * INTO v_row;

  INSERT INTO public.activity_logs (user_id, activity_type, description, points)
  VALUES (
    v_uid,
    'quiz_completed',
    'Completed EcoSort Quiz (' || p_correct_count || '/' || p_total_questions || ' correct)',
    v_score
  );

  RETURN v_row;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION public.log_waste_identification(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_eco_challenge(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(integer, integer) TO authenticated;
