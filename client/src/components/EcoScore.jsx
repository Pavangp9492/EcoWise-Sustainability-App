import { Sparkles } from 'lucide-react';
import { getLevelInfo } from '../utils/gamification';

export default function EcoScore({ score = 0 }) {
  const { current, next, pointsToNext } = getLevelInfo(score);
  const progressPercent = next
    ? Math.min(100, Math.max(4, Math.round(((score - current.min) / (next.min - current.min)) * 100)))
    : 100;

  return (
    <div className="card" style={{ background: 'linear-gradient(135deg, #14532d 0%, #166534 100%)', color: 'white', border: 'none' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: '#dcfce7', fontWeight: 600 }}>
            <Sparkles size={15} />
            <span>TOTAL ECO SCORE</span>
          </div>
          <div style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: "'Plus Jakarta Sans', sans-serif", lineHeight: 1.1, marginTop: '0.25rem' }}>
            {score} <span style={{ fontSize: '1rem', fontWeight: 600, color: '#bbf7d0' }}>pts</span>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.8rem', color: '#bbf7d0', fontWeight: 600 }}>CURRENT LEVEL</div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800 }}>{current.name}</div>
        </div>
      </div>

      <div style={{ marginTop: '1.1rem' }}>
        <div className="progress-track" style={{ background: 'rgba(255,255,255,0.2)' }}>
          <div className="progress-fill" style={{ width: `${progressPercent}%`, background: '#4ade80' }} />
        </div>
        <div style={{ marginTop: '0.45rem', fontSize: '0.82rem', color: '#dcfce7' }}>
          {next
            ? `${pointsToNext} more points to reach ${next.name}`
            : 'Maximum level achieved — Planet Protector!'}
        </div>
      </div>
    </div>
  );
}
