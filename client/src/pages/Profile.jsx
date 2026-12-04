import { useEffect, useState } from 'react';
import { User, Recycle, Trophy, Award, Flame, Mail, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchUserStatsAndActivity } from '../services/ecoService';
import { getEarnedBadges, getLevelInfo } from '../utils/gamification';
import EcoScore from '../components/EcoScore';
import StatCard from '../components/StatCard';
import BadgeCard from '../components/BadgeCard';

export default function Profile() {
  const { user, displayName } = useAuth();
  const [stats, setStats] = useState({
    ecoScore: 0,
    wasteSortedCount: 0,
    challengesCompletedCount: 0,
    bestQuizScore: 0,
    dayStreak: 0,
    recentActivity: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      try {
        setLoading(true);
        const data = await fetchUserStatsAndActivity(user.id);
        if (active) setStats(data);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load profile statistics.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  const { current: level } = getLevelInfo(stats.ecoScore);
  const earnedBadges = getEarnedBadges(stats.ecoScore);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profile & Achievements</h1>
        <p className="page-subtitle">Your real sustainability progress, level, and earned badges.</p>
      </div>

      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
        </div>
      )}

      <div className="grid-2" style={{ marginBottom: '1.5rem', alignItems: 'stretch' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div
              className="stat-icon tone-green"
              style={{ width: '58px', height: '58px', borderRadius: '16px' }}
            >
              <User size={28} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>{displayName}</h2>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  color: 'var(--text-secondary)',
                  fontSize: '0.9rem',
                  marginTop: '0.2rem'
                }}
              >
                <Mail size={14} />
                <span>{user?.email}</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span className={`pill ${level.color}`}>Level: {level.name}</span>
            <span className="pill tone-green">{earnedBadges.length} Badge(s) Unlocked</span>
          </div>
        </div>

        <EcoScore score={loading ? 0 : stats.ecoScore} />
      </div>

      <section className="grid-4" style={{ marginBottom: '1.75rem' }}>
        <StatCard
          icon={Recycle}
          label="Waste Sorted"
          value={loading ? '—' : stats.wasteSortedCount}
          tone="tone-blue"
        />
        <StatCard
          icon={Trophy}
          label="Challenges Completed"
          value={loading ? '—' : `${stats.challengesCompletedCount}/5`}
          tone="tone-amber"
        />
        <StatCard
          icon={Award}
          label="Best Quiz Score"
          value={loading ? '—' : `${stats.bestQuizScore}/200`}
          tone="tone-purple"
        />
        <StatCard
          icon={Flame}
          label="Day Streak"
          value={loading ? '—' : `${stats.dayStreak}d`}
          tone="tone-green"
        />
      </section>

      <section style={{ marginBottom: '1.75rem' }}>
        <h2 className="section-title">Unlocked Badges</h2>
        {earnedBadges.length === 0 ? (
          <div className="card">
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              No badges unlocked yet. Complete actions to earn your first badge!
            </p>
          </div>
        ) : (
          <div className="grid-3">
            {earnedBadges.map((badge) => (
              <BadgeCard key={badge.id} badge={badge} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="section-title">
          <Clock size={19} color="var(--blue)" />
          <span>Recent Activity</span>
        </h2>
        <div className="card">
          {loading ? (
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Loading activity...</p>
          ) : stats.recentActivity.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
              No activity recorded yet. Try the Waste Guide, Challenges, or EcoSort Quiz!
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {stats.recentActivity.map((act) => (
                <li
                  key={act.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    paddingBottom: '0.7rem',
                    borderBottom: '1px solid var(--border)'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.93rem' }}>{act.description}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {new Date(act.created_at).toLocaleString()}
                    </div>
                  </div>
                  <span className="pill tone-green">+{act.points} pts</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
