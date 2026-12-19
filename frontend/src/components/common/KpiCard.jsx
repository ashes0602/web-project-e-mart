export default function KpiCard({ title, value, subtitle, icon: Icon, accent = '#2563eb' }) {
  return (
    <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
      <div>
        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-subtle)', textTransform: 'uppercase' }}>
          {title}
        </div>
        <div style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: 6, color: 'var(--ink)' }}>
          {value}
        </div>
        {subtitle && (
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>{subtitle}</div>
        )}
      </div>
      {Icon && (
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 10,
            background: `${accent}15`,
            color: accent,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
