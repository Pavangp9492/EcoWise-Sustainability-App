import { useEffect, useState } from 'react';
import { Trophy, CheckCircle2 } from 'lucide-react';
import { ECO_CHALLENGES } from '../data/challenges';
import { useAuth } from '../context/AuthContext';
import { completeEcoChallenge, fetchUserStatsAndActivity } from '../services/ecoService';
import ChallengeCard from '../components/ChallengeCard';

export default function Challenges() {
  const { user } = useAuth();
  const [completedIds, setCompletedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completingId, setCompletingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      try {
        setLoading(true);
        const data = await fetchUserStatsAndActivity(user.id);
        if (active) setCompletedIds(data.completedChallengeIds || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load challenges.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  const handleComplete = async (challenge) => {
    if (completedIds.includes(challenge.id)) return;
    setError('');
    setMessage('');

    try {
      setCompletingId(challenge.id);
      await completeEcoChallenge(challenge.id);
      setCompletedIds((prev) => [...prev, challenge.id]);
      setMessage(`Completed "${challenge.title}"! +${challenge.points} Eco Points added.`);
    } catch (err) {
      const msg = err.message || 'Could not complete challenge.';
      if (msg.toLowerCase().includes('duplicate') || msg.toLowerCase().includes('unique')) {
        setCompletedIds((prev) => (prev.includes(challenge.id) ? prev : [...prev, challenge.id]));
        setError('You have already completed this challenge.');
      } else {
        setError(msg);
      }
    } finally {
      setCompletingId(null);
    }
  };

  const completedCount = completedIds.length;
  const totalCount = ECO_CHALLENGES.length;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Eco Challenges</h1>
          <p className="page-subtitle">
            Complete each sustainable habit once to earn bonus Eco Points.
          </p>
        </div>
        <div className="pill tone-green" style={{ fontSize: '0.9rem', padding: '0.45rem 0.95rem' }}>
          <Trophy size={16} />
          <span>
            {completedCount} / {totalCount} Completed
          </span>
        </div>
      </div>

      {message && (
        <div className="alert alert-success">
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <div className="spinner" style={{ margin: '0 auto 0.75rem' }} />
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Loading your challenges...</p>
        </div>
      ) : (
        <div className="grid-3">
          {ECO_CHALLENGES.map((challenge) => (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              completed={completedIds.includes(challenge.id)}
              loading={completingId === challenge.id}
              onComplete={handleComplete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
