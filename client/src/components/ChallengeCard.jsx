import {
  Droplets,
  ShoppingBag,
  Bus,
  Lightbulb,
  Sprout,
  CheckCircle2,
  Sparkles
} from 'lucide-react';

const ICON_MAP = {
  Droplets,
  ShoppingBag,
  Bus,
  Lightbulb,
  Sprout
};

export default function ChallengeCard({ challenge, completed, loading, onComplete }) {
  const Icon = ICON_MAP[challenge.icon] || Sparkles;

  return (
    <div
      className="card card-hover"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '1rem',
        borderColor: completed ? '#86efac' : 'var(--border)',
        background: completed ? 'var(--green-soft)' : 'var(--white)'
      }}
    >
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.85rem'
          }}
        >
          <div className={`stat-icon ${completed ? 'tone-green' : 'tone-blue'}`}>
            <Icon size={20} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span className="pill tone-amber">+{challenge.points} pts</span>
            <span className="pill tone-purple">{challenge.sdg}</span>
          </div>
        </div>

        <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '0.4rem' }}>
          {challenge.title}
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
          {challenge.description}
        </p>
      </div>

      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.8rem',
            fontWeight: 600,
            color: completed ? 'var(--green-dark)' : 'var(--text-secondary)',
            marginBottom: '0.4rem'
          }}
        >
          <span>{completed ? 'Status: Completed' : 'Status: Available'}</span>
          <span>{completed ? '100%' : '0%'}</span>
        </div>
        <div className="progress-track" style={{ marginBottom: '0.9rem' }}>
          <div className="progress-fill" style={{ width: completed ? '100%' : '0%' }} />
        </div>

        <button
          type="button"
          className={`btn ${completed ? 'btn-secondary' : 'btn-primary'}`}
          style={{ width: '100%' }}
          disabled={completed || loading}
          onClick={() => onComplete(challenge)}
        >
          {completed ? (
            <>
              <CheckCircle2 size={17} />
              <span>Completed</span>
            </>
          ) : loading ? (
            <span>Saving...</span>
          ) : (
            <span>Complete Challenge (+{challenge.points} pts)</span>
          )}
        </button>
      </div>
    </div>
  );
}
