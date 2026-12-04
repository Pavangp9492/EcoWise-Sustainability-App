import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Recycle,
  Trophy,
  Award,
  Flame,
  Search,
  Gamepad2,
  Bot,
  ArrowRight,
  Globe,
  Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchUserStatsAndActivity } from '../services/ecoService';
import StatCard from '../components/StatCard';

const QUICK_ACTIONS = [
  {
    title: 'Identify Waste',
    description: 'Search everyday items to find the right bin and earn +10 points.',
    to: '/waste-guide',
    icon: Search,
    tone: 'tone-green'
  },
  {
    title: 'Eco Challenges',
    description: 'Complete daily sustainability habits and earn bonus Eco Points.',
    to: '/challenges',
    icon: Trophy,
    tone: 'tone-amber'
  },
  {
    title: 'Play EcoSort',
    description: 'Test your sorting skills in a 10-question interactive quiz.',
    to: '/ecosort',
    icon: Gamepad2,
    tone: 'tone-purple'
  },
  {
    title: 'Ask EcoAI',
    description: 'Chat with your AI sustainability assistant for practical tips.',
    to: '/ecoai',
    icon: Bot,
    tone: 'tone-blue'
  }
];

const SDG_CARDS = [
  {
    code: 'SDG 11',
    title: 'Sustainable Cities & Communities',
    description: 'Proper waste segregation and public transit keep neighborhoods cleaner and safer.',
    tone: 'tone-amber'
  },
  {
    code: 'SDG 12',
    title: 'Responsible Consumption',
    description: 'Reuse, refill, and recycle everyday materials to cut landfill waste.',
    tone: 'tone-green'
  },
  {
    code: 'SDG 13',
    title: 'Climate Action',
    description: 'Composting organics, saving electricity, and planting greenery lower emissions.',
    tone: 'tone-blue'
  }
];

export default function Home() {
  const { user, displayName } = useAuth();
  const navigate = useNavigate();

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
        if (active) setError(err.message || 'Failed to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div>
      <section className="hero-banner">
        <div className="hero-badge">
          <Sparkles size={14} />
          <span>Signed in as {displayName}</span>
        </div>
        <h1 className="hero-title">Welcome back, Eco Warrior! 🌱</h1>
        <p className="hero-subtitle">
          Small steps today can create a greener tomorrow. Track your real impact, sort smarter,
          and build sustainable habits.
        </p>
      </section>

      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
        </div>
      )}

      <section className="grid-stats" aria-label="User statistics">
        <StatCard
          icon={Sparkles}
          label="Eco Score"
          value={loading ? '—' : stats.ecoScore}
          tone="tone-green"
          helper="Total pts"
        />
        <StatCard
          icon={Recycle}
          label="Waste Sorted"
          value={loading ? '—' : stats.wasteSortedCount}
          tone="tone-blue"
          helper="Items"
        />
        <StatCard
          icon={Trophy}
          label="Challenges Completed"
          value={loading ? '—' : `${stats.challengesCompletedCount}/5`}
          tone="tone-amber"
        />
        <StatCard
          icon={Award}
          label="Quiz Score"
          value={loading ? '—' : `${stats.bestQuizScore}/200`}
          tone="tone-purple"
          helper="Best"
        />
        <StatCard
          icon={Flame}
          label="Day Streak"
          value={loading ? '—' : `${stats.dayStreak}d`}
          tone="tone-green"
        />
      </section>

      <div className="flow-strip" aria-label="EcoWise Impact Loop">
        <span className="flow-step">Identify</span>
        <span className="flow-arrow">→</span>
        <span className="flow-step">Learn</span>
        <span className="flow-arrow">→</span>
        <span className="flow-step">Act</span>
        <span className="flow-arrow">→</span>
        <span className="flow-step">Earn</span>
        <span className="flow-arrow">→</span>
        <span className="flow-step">Improve</span>
      </div>

      <section style={{ marginBottom: '2rem' }}>
        <h2 className="section-title">Quick Actions</h2>
        <div className="grid-4">
          {QUICK_ACTIONS.map(({ title, description, to, icon: Icon, tone }) => (
            <div
              key={to}
              className="card card-hover"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}
            >
              <div>
                <div className={`stat-icon ${tone}`} style={{ marginBottom: '0.85rem' }}>
                  <Icon size={20} />
                </div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {title}
                </h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {description}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'space-between' }}
                onClick={() => navigate(to)}
              >
                <span>Open</span>
                <ArrowRight size={16} />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="grid-2" style={{ alignItems: 'start' }}>
        <div>
          <h2 className="section-title">
            <Globe size={19} color="var(--green-primary)" />
            <span>UN Sustainable Development Goals</span>
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {SDG_CARDS.map((sdg) => (
              <div key={sdg.code} className="card">
                <span className={`pill ${sdg.tone}`} style={{ marginBottom: '0.5rem' }}>
                  {sdg.code}
                </span>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  {sdg.title}
                </h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {sdg.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="section-title">
            <Clock size={19} color="var(--blue)" />
            <span>Recent Activity</span>
          </h2>
          <div className="card">
            {loading ? (
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Loading activity...</p>
            ) : stats.recentActivity.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem' }}>
                <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
                  No sustainability actions logged yet.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => navigate('/waste-guide')}
                >
                  Identify Your First Waste Item
                </button>
              </div>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {stats.recentActivity.slice(0, 6).map((act) => (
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
                      <div style={{ fontSize: '0.92rem', fontWeight: 600 }}>{act.description}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {new Date(act.created_at).toLocaleString()}
                      </div>
                    </div>
                    <span className="pill tone-green" style={{ flexShrink: 0 }}>
                      +{act.points} pts
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
