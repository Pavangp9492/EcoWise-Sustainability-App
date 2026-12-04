import { Sprout, Compass, Recycle, ShieldCheck, Globe, Award } from 'lucide-react';

const BADGE_ICONS = {
  Sprout,
  Compass,
  Recycle,
  ShieldCheck,
  Globe
};

export default function BadgeCard({ badge }) {
  const Icon = BADGE_ICONS[badge.icon] || Award;

  return (
    <div
      className="card card-hover"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.85rem',
        background: 'linear-gradient(135deg, var(--green-soft) 0%, var(--white) 100%)',
        borderColor: '#bbf7d0'
      }}
    >
      <div className="stat-icon tone-green" style={{ flexShrink: 0 }}>
        <Icon size={20} />
      </div>
      <div>
        <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--green-darker)' }}>
          {badge.name}
        </div>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          {badge.description}
        </p>
      </div>
    </div>
  );
}
