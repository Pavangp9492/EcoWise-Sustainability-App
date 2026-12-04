import { CheckCircle2, Info, Sparkles, Recycle, AlertTriangle } from 'lucide-react';

const CATEGORY_TONE = {
  'Wet Waste': 'tone-green',
  'Dry Waste': 'tone-amber',
  Recyclable: 'tone-blue',
  'E-Waste': 'tone-purple',
  'Donate / Reuse': 'tone-green',
  'Hazardous Disposal': 'tone-red'
};

export default function WasteResult({ item, alreadyLogged, logging, onLogWaste }) {
  if (!item) return null;

  const tone = CATEGORY_TONE[item.category] || 'tone-green';
  const isHazardous = item.category === 'Hazardous Disposal' || item.category === 'E-Waste';

  return (
    <div className="card" style={{ borderColor: '#bbf7d0', marginTop: '1.25rem' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          marginBottom: '1rem'
        }}
      >
        <div>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Identified Item
          </span>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800 }}>{item.name}</h2>
        </div>

        <span className={`pill ${tone}`} style={{ fontSize: '0.88rem', padding: '0.4rem 0.9rem' }}>
          {isHazardous ? <AlertTriangle size={15} /> : <Recycle size={15} />}
          <span>{item.category}</span>
        </span>
      </div>

      <div className="grid-2" style={{ marginBottom: '1rem' }}>
        <div
          style={{
            background: 'var(--green-soft)',
            border: '1px solid #bbf7d0',
            borderRadius: 'var(--radius-md)',
            padding: '1rem'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontWeight: 700,
              color: 'var(--green-darker)',
              marginBottom: '0.35rem'
            }}
          >
            <CheckCircle2 size={17} />
            <span>Recommended Action</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.94rem', color: 'var(--text-dark)' }}>
            {item.recommendedAction}
          </p>
        </div>

        <div
          style={{
            background: 'var(--blue-light)',
            border: '1px solid #bae6fd',
            borderRadius: 'var(--radius-md)',
            padding: '1rem'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontWeight: 700,
              color: '#075985',
              marginBottom: '0.35rem'
            }}
          >
            <Sparkles size={17} />
            <span>Eco Tip</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.94rem', color: '#0c4a6e' }}>{item.ecoTip}</p>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '0.55rem',
          padding: '0.85rem 1rem',
          background: 'var(--bg-page)',
          borderRadius: 'var(--radius-md)',
          marginBottom: '1.15rem'
        }}
      >
        <Info size={18} style={{ color: 'var(--text-secondary)', flexShrink: 0, marginTop: '2px' }} />
        <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-dark)' }}>Why it matters: </strong>
          {item.explanation}
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem' }}>
        <button
          type="button"
          className={`btn ${alreadyLogged ? 'btn-secondary' : 'btn-primary'}`}
          disabled={alreadyLogged || logging}
          onClick={() => onLogWaste(item)}
        >
          {alreadyLogged ? (
            <>
              <CheckCircle2 size={17} />
              <span>Logged & +10 Points Awarded</span>
            </>
          ) : logging ? (
            <span>Saving to Supabase...</span>
          ) : (
            <span>Log Disposal & Earn +10 Points</span>
          )}
        </button>
      </div>
    </div>
  );
}
