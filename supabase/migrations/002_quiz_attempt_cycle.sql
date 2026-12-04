-- Persist the quiz set and completion time so refreshes cannot reset an attempt.
ALTER TABLE public.quiz_attempts
  ADD COLUMN IF NOT EXISTS question_ids integer[],
  ADD COLUMN IF NOT EXISTS completed_at timestamptz;

-- Existing attempts were already completed; preserve their original cooldown origin.
UPDATE public.quiz_attempts SET completed_at = created_at WHERE completed_at IS NULL;

-- Legacy rows did not save questions. An empty set marks them as completed history only.
UPDATE public.quiz_attempts SET question_ids = '{}' WHERE question_ids IS NULL;

ALTER TABLE public.quiz_attempts
  ALTER COLUMN question_ids SET NOT NULL,
  ADD CONSTRAINT quiz_attempt_question_set_valid
  CHECK (cardinality(question_ids) IN (0, 10));

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_open_quiz_attempt_per_user
  ON public.quiz_attempts (user_id) WHERE completed_at IS NULL;

-- The client supplies a randomized set of IDs from the shipped bank; the server stores it
-- once, and subsequent calls resume the same attempt. IDs must be ten unique positive values.
CREATE OR REPLACE FUNCTION public.start_quiz_attempt(p_question_ids integer[])
RETURNS public.quiz_attempts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.quiz_attempts;
  v_last_completed timestamptz;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));

  SELECT * INTO v_row FROM public.quiz_attempts
   WHERE user_id = v_uid AND completed_at IS NULL
   ORDER BY created_at DESC LIMIT 1;
  IF FOUND THEN RETURN v_row; END IF;

  SELECT max(completed_at) INTO v_last_completed FROM public.quiz_attempts WHERE user_id = v_uid;
  IF v_last_completed IS NOT NULL AND v_last_completed > now() - interval '12 hours' THEN
    RAISE EXCEPTION 'Quiz unavailable until %', (v_last_completed + interval '12 hours');
  END IF;

  IF p_question_ids IS NULL OR cardinality(p_question_ids) <> 10
     OR (SELECT count(DISTINCT question_id) FROM unnest(p_question_ids) AS q(question_id)) <> 10
     OR EXISTS (SELECT 1 FROM unnest(p_question_ids) AS q(question_id) WHERE question_id < 1 OR question_id > 20) THEN
    RAISE EXCEPTION 'Invalid quiz question set';
  END IF;

  INSERT INTO public.quiz_attempts(user_id, score, total_questions, question_ids)
  VALUES (v_uid, 0, 10, p_question_ids) RETURNING * INTO v_row;
  RETURN v_row;
END;
$$;

DROP FUNCTION IF EXISTS public.submit_quiz_attempt(integer, integer);

CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(
  p_attempt_id uuid,
  p_correct_count integer
)
RETURNS public.quiz_attempts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.quiz_attempts;
  v_score integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_correct_count < 0 OR p_correct_count > 10 THEN RAISE EXCEPTION 'Invalid quiz submission'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));
  SELECT * INTO v_row FROM public.quiz_attempts
    WHERE id = p_attempt_id AND user_id = v_uid FOR UPDATE;
  IF NOT FOUND OR cardinality(v_row.question_ids) <> 10 THEN
    RAISE EXCEPTION 'Quiz attempt is missing or invalid';
  END IF;
  -- A retried request returns the stored result and never awards the points twice.
  IF v_row.completed_at IS NOT NULL THEN RETURN v_row; END IF;

  v_score := p_correct_count * 20;
  UPDATE public.quiz_attempts
    SET score = v_score, completed_at = now()
    WHERE id = p_attempt_id RETURNING * INTO v_row;
  INSERT INTO public.activity_logs(user_id, activity_type, description, points)
    VALUES (v_uid, 'quiz_completed', 'Completed EcoSort Quiz (' || p_correct_count || '/10 correct)', v_score);
  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.start_quiz_attempt(integer[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_quiz_attempt(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_quiz_attempt(integer[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_quiz_attempt(uuid, integer) TO authenticated;

-- quiz_attempts already has RLS enabled and an own-user SELECT policy from migration 001.
