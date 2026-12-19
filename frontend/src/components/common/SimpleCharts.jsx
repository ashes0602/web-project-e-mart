export function BarChart({ data = [], labelKey, valueKey, color = '#2563eb', valuePrefix = '$' }) {
  if (!data.length) {
    return <div style={{ color: 'var(--ink-subtle)', padding: '24px 0', textAlign: 'center' }}>No chart data yet.</div>;
  }
  const max = Math.max(...data.map((d) => Number(d[valueKey] || 0)), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {data.map((item, idx) => {
        const val = Number(item[valueKey] || 0);
        const pct = Math.max((val / max) * 100, 3);
        return (
          <div key={idx}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4 }}>
              <span style={{ fontWeight: 600, color: 'var(--ink)' }}>{item[labelKey]}</span>
              <span style={{ fontWeight: 700, color: 'var(--ink-muted)' }}>
                {valuePrefix}
                {val.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
            </div>
            <div style={{ height: 10, background: 'var(--surface-muted)', borderRadius: 999, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  background: color,
                  borderRadius: 999,
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SparklineAreaChart({ data = [], labelKey, valueKey, color = '#2563eb' }) {
  if (!data.length) {
    return <div style={{ color: 'var(--ink-subtle)', padding: '24px 0', textAlign: 'center' }}>No time-series data yet.</div>;
  }
  const width = 520;
  const height = 180;
  const pad = 24;
  const vals = data.map((d) => Number(d[valueKey] || 0));
  const max = Math.max(...vals, 1);

  const pts = vals.map((v, i) => {
    const x = data.length === 1 ? width / 2 : pad + (i / (data.length - 1)) * (width - pad * 2);
    const y = height - pad - (v / max) * (height - pad * 2);
    return { x, y, v, label: data[i][labelKey] };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${height - pad} L ${pts[0].x} ${height - pad} Z`;

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', maxHeight: 200 }}>
        <path d={areaPath} fill={`${color}18`} />
        <path d={linePath} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="4.5" fill="#fff" stroke={color} strokeWidth="2.5" />
            <text x={p.x} y={height - 6} fontSize="10" textAnchor="middle" fill="#64748b">
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
