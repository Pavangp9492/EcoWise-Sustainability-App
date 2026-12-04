import { supabase } from '../lib/supabase';
import { calculateDayStreak } from '../utils/gamification';
import { validateWastePhoto } from '../utils/photoValidation';

export async function fetchUserStatsAndActivity(userId) {
  if (!supabase || !userId) {
    throw new Error('Supabase client or user is missing.');
  }

  const [wasteRes, challengeRes, quizRes, activityRes] = await Promise.all([
    supabase
      .from('waste_logs')
      .select('id, item_name, waste_category, points_awarded, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('challenge_completions')
      .select('id, challenge_id, points_awarded, completed_at')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false }),
    supabase
      .from('quiz_attempts')
      .select('id, score, total_questions, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('activity_logs')
      .select('id, activity_type, description, points, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20)
  ]);

  if (wasteRes.error) throw wasteRes.error;
  if (challengeRes.error) throw challengeRes.error;
  if (quizRes.error) throw quizRes.error;
  if (activityRes.error) throw activityRes.error;

  const wasteLogs = wasteRes.data || [];
  const challengeCompletions = challengeRes.data || [];
  const quizAttempts = quizRes.data || [];
  const recentActivity = activityRes.data || [];

  const wastePoints = wasteLogs.reduce((sum, r) => sum + (r.points_awarded || 0), 0);
  const challengePoints = challengeCompletions.reduce((sum, r) => sum + (r.points_awarded || 0), 0);
  const quizPoints = quizAttempts.reduce((sum, r) => sum + (r.score || 0), 0);

  const ecoScore = wastePoints + challengePoints + quizPoints;
  const bestQuizScore = quizAttempts.reduce((max, r) => Math.max(max, r.score || 0), 0);
  const dayStreak = calculateDayStreak(recentActivity);

  return {
    ecoScore,
    wasteSortedCount: wasteLogs.length,
    challengesCompletedCount: challengeCompletions.length,
    bestQuizScore,
    quizAttemptsCount: quizAttempts.length,
    dayStreak,
    completedChallengeIds: challengeCompletions.map((c) => c.challenge_id),
    recentActivity
  };
}

export async function logWasteIdentification({ name, category, recommendedAction }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('log_waste_identification', {
    p_item_name: name,
    p_waste_category: category,
    p_recommended_action: recommendedAction
  });
  if (error) throw error;
  return data;
}

export async function completeEcoChallenge(challengeId) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('complete_eco_challenge', {
    p_challenge_id: challengeId
  });
  if (error) throw error;
  return data;
}

export async function startQuizAttempt(questionIds) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('start_quiz_attempt', {
    p_question_ids: questionIds
  });
  if (error) throw error;
  return data;
}

export async function fetchLastQuizAttempt(userId) {
  if (!supabase || !userId) throw new Error('Supabase or user is missing.');
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('id, score, total_questions, question_ids, created_at, completed_at')
    .eq('user_id', userId)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function submitQuizAttempt({ attemptId, correctCount }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('submit_quiz_attempt', {
    p_attempt_id: attemptId,
    p_correct_count: correctCount
  });
  if (error) throw error;
  return data;
}

export async function fetchChatHistory(userId) {
  if (!supabase || !userId) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('chat_history')
    .select('id, message, response, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function askEcoAiAssistant({ message, accessToken, task }) {
  const res = await fetch('/api/ecoai', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({ message, ...(task ? { task } : {}) })
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `EcoAI request failed (${res.status})`);
  }
  return payload;
}

function readPhotoAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const separator = dataUrl.indexOf(',');
      if (separator < 0) reject(new Error('The selected image could not be read.'));
      else resolve(dataUrl.slice(separator + 1));
    };
    reader.onerror = () => reject(new Error('The selected image could not be read.'));
    reader.readAsDataURL(file);
  });
}

export async function identifyWastePhoto({ file, accessToken }) {
  validateWastePhoto(file);

  const imageBase64 = await readPhotoAsBase64(file);
  const res = await fetch('/api/waste-guide/photo', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({ imageBase64, mimeType: file.type })
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload.error || `Photo identification failed (${res.status}).`);
  return payload.identification;
}
