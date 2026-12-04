import { useEffect, useRef, useState } from 'react';
import { Award, Sparkles, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { QUIZ_QUESTIONS } from '../data/quizQuestions';
import { fetchLastQuizAttempt, startQuizAttempt, submitQuizAttempt } from '../services/ecoService';
import QuizCard from '../components/QuizCard';

function shuffledQuestionIds() {
  const ids = QUIZ_QUESTIONS.map((question) => question.id);
  for (let index = ids.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [ids[index], ids[swapIndex]] = [ids[swapIndex], ids[index]];
  }
  return ids.slice(0, 10);
}

function countdown(until, now) {
  const remaining = Math.max(0, new Date(until).getTime() - now);
  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  return `${hours}h ${minutes}m ${seconds}s`;
}

export default function EcoSort() {
  const { user } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [attemptId, setAttemptId] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [loading, setLoading] = useState(true);
  const [availableAt, setAvailableAt] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [cooldownRetry, setCooldownRetry] = useState(0);
  const startingAfterCooldown = useRef(false);
  const isCoolingDown = availableAt && new Date(availableAt).getTime() > now;
  const cooldownExpired = Boolean(availableAt && new Date(availableAt).getTime() <= now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadAttempt() {
      if (!user?.id) return;
      setLoading(true);
      setSaveError('');
      try {
        const attempt = await startQuizAttempt(shuffledQuestionIds());
        if (!active) return;
        const byId = new Map(QUIZ_QUESTIONS.map((question) => [question.id, question]));
        const fixedQuestions = (attempt.question_ids || []).map((id) => byId.get(id)).filter(Boolean);
        if (fixedQuestions.length !== 10) throw new Error('The saved quiz question set is invalid. Please contact support.');
        setAttemptId(attempt.id);
        setQuestions(fixedQuestions);
        setLoading(false);
      } catch (error) {
        try {
          const lastAttempt = await fetchLastQuizAttempt(user.id);
          if (!active) return;
          if (lastAttempt?.completed_at) {
            const ready = new Date(new Date(lastAttempt.completed_at).getTime() + 12 * 60 * 60 * 1000);
            if (ready.getTime() > Date.now()) {
              setAvailableAt(ready.toISOString());
              setLoading(false);
              return;
            }
          }
        } catch (statusError) {
          if (active) setSaveError(statusError.message || error.message || 'Could not load your quiz status.');
        }
        if (active) {
          setSaveError(error.message || 'Could not start the quiz.');
          setLoading(false);
        }
      }
    }
    loadAttempt();
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !cooldownExpired || startingAfterCooldown.current) return undefined;
    let active = true;
    startingAfterCooldown.current = true;
    setLoading(true);
    async function beginNextAttempt() {
      try {
        const attempt = await startQuizAttempt(shuffledQuestionIds());
        if (!active) return;
        const byId = new Map(QUIZ_QUESTIONS.map((question) => [question.id, question]));
        const fixedQuestions = (attempt.question_ids || []).map((id) => byId.get(id)).filter(Boolean);
        if (fixedQuestions.length !== 10) throw new Error('The saved quiz question set is invalid. Please contact support.');
        setAttemptId(attempt.id);
        setQuestions(fixedQuestions);
        setCurrentIndex(0);
        setSelectedAnswer(null);
        setCorrectCount(0);
        setFinished(false);
        setSavedSuccess(false);
        setSaveError('');
        startingAfterCooldown.current = false;
        setAvailableAt(null);
      } catch (error) {
        if (!active) return;
        try {
          const lastAttempt = await fetchLastQuizAttempt(user.id);
          if (lastAttempt?.completed_at) {
            const ready = new Date(new Date(lastAttempt.completed_at).getTime() + 12 * 60 * 60 * 1000);
            if (ready.getTime() > Date.now()) {
              startingAfterCooldown.current = false;
              setAvailableAt(ready.toISOString());
            } else {
              setAvailableAt(null);
              setSaveError(error.message || 'Could not start the next quiz.');
            }
          } else {
            setAvailableAt(null);
            setSaveError(error.message || 'Could not start the next quiz.');
          }
        } catch (statusError) {
          setAvailableAt(null);
          setSaveError(statusError.message || error.message || 'Could not load your quiz status.');
        }
      } finally {
        setLoading(false);
      }
    }
    beginNextAttempt();
    return () => { active = false; };
  }, [user?.id, cooldownExpired, cooldownRetry]);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length || 10;
  const currentScore = correctCount * 20;
  const maxScore = totalQuestions * 20;
  const handleSelectAnswer = (choice) => {
    if (selectedAnswer || !currentQuestion) return;
    setSelectedAnswer(choice);
    if (choice === currentQuestion.correctAnswer) setCorrectCount((prev) => prev + 1);
  };

  const saveAttempt = async () => {
    if (saving || savedSuccess) return;
    setFinished(true);
    setSaving(true);
    setSaveError('');
    try {
      const attempt = await submitQuizAttempt({ attemptId, correctCount });
      setSavedSuccess(true);
      if (attempt.completed_at) {
        setAvailableAt(new Date(new Date(attempt.completed_at).getTime() + 12 * 60 * 60 * 1000).toISOString());
      }
    } catch (error) {
      setSaveError(error.message || 'Could not save quiz score to Supabase.');
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    if (currentIndex + 1 < totalQuestions) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      return;
    }
    setFinished(true);
    await saveAttempt();
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h1 className="page-title">EcoSort Quiz</h1>
          <p className="page-subtitle">Sort 10 everyday items into the right disposal category. Each correct answer awards +20 points.</p>
        </div>
        <div className="pill tone-purple" style={{ fontSize: '0.92rem', padding: '0.45rem 0.95rem' }}>
          <Sparkles size={16} /><span>Score: {currentScore} / {maxScore}</span>
        </div>
      </div>

      {loading && <div className="card">Loading your saved quiz attempt...</div>}
      {!loading && isCoolingDown && !finished && (
        <div className="card" style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'center', padding: '2rem' }}>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800 }}>Quiz completed</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Your next quiz will be available in <strong>{countdown(availableAt, now)}</strong>.</p>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>Next available: {new Date(availableAt).toLocaleString()}</p>
        </div>
      )}
      {!loading && !isCoolingDown && !finished && currentQuestion && (
        <QuizCard question={currentQuestion} questionIndex={currentIndex} totalQuestions={totalQuestions}
          selectedAnswer={selectedAnswer} onSelectAnswer={handleSelectAnswer} onNext={handleNext}
          isLast={currentIndex + 1 === totalQuestions} />
      )}
      {!loading && finished && (
        <div className="card" style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'center', padding: '2.25rem 1.75rem' }}>
          <div className="stat-icon tone-green" style={{ width: '64px', height: '64px', margin: '0 auto 1rem', borderRadius: '18px' }}><Award size={32} /></div>
          <h2 style={{ fontSize: '1.65rem', fontWeight: 800, marginBottom: '0.4rem' }}>Quiz Complete! 🎉</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 0, marginBottom: '1.25rem' }}>You answered <strong>{correctCount}</strong> out of <strong>{totalQuestions}</strong> questions correctly.</p>
          <div style={{ background: 'var(--green-soft)', border: '1px solid #bbf7d0', borderRadius: 'var(--radius-lg)', padding: '1.25rem', marginBottom: '1.25rem' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--green-dark)' }}>FINAL SCORE</div>
            <div style={{ fontSize: '2.35rem', fontWeight: 800, color: 'var(--green-darker)' }}>{currentScore} / {maxScore}</div>
          </div>
          {saving && <div className="alert alert-info" style={{ justifyContent: 'center' }}><span>Saving your quiz attempt to Supabase...</span></div>}
          {savedSuccess && <div className="alert alert-success" style={{ justifyContent: 'center' }}><CheckCircle2 size={18} /><span>Quiz attempt saved! +{currentScore} Eco Points added to your score.</span></div>}
          {saveError && <div className="alert alert-error"><span>{saveError}</span></div>}
          {saveError && !savedSuccess && <button type="button" className="btn btn-primary" disabled={saving} onClick={saveAttempt}>Retry saving quiz</button>}
          {availableAt && <p style={{ color: 'var(--text-secondary)' }}>Next quiz available in <strong>{countdown(availableAt, now)}</strong>.</p>}
        </div>
      )}
      {saveError && !finished && !loading && !isCoolingDown && <div className="alert alert-error" style={{ marginTop: '1rem' }}>{saveError}</div>}
      {saveError && !finished && !loading && !isCoolingDown && !questions.length && (
        <button type="button" className="btn btn-primary" onClick={() => { startingAfterCooldown.current = false; setCooldownRetry((value) => value + 1); }}>
          Try starting the quiz again
        </button>
      )}
    </div>
  );
}
