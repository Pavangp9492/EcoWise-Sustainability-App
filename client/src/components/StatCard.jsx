export default function StatCard({ icon: Icon, label, value, tone = 'tone-green', helper }) {
  return (
    <div className="card card-hover stat-card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className={`stat-icon ${tone}`}>
          <Icon size={20} />
        </div>
        {helper && (
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            {helper}
          </span>
        )}
      </div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}
