import React from 'react';

/**
 * Reusable zero-dependency horizontal bar breakdown chart driven exclusively by real API values.
 */
export const HorizontalBreakdownChart = ({
  items = [],
  total: explicitTotal,
  emptyText = 'No breakdown data available yet.',
}) => {
  const validItems = items
    .map((item) =>
      item ? { ...item, resolvedValue: item.value ?? item.count } : null
    )
    .filter((item) => item && Number.isFinite(Number(item.resolvedValue)));
  const computedTotal = validItems.reduce((sum, item) => sum + Number(item.resolvedValue), 0);
  const total = explicitTotal && explicitTotal > 0 ? Number(explicitTotal) : computedTotal;
  const maxVal = Math.max(1, ...validItems.map((item) => Number(item.resolvedValue)));

  if (validItems.length === 0 || computedTotal === 0) {
    return (
      <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', padding: '0.75rem 0' }}>
        {emptyText}
      </p>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }} role="region" aria-label="Metrics breakdown">
      {validItems.map((item, idx) => {
        const value = Number(item.resolvedValue);
        const widthPct = Math.max(value > 0 ? 4 : 0, Math.round((value / maxVal) * 100));
        const sharePct = total > 0 ? Math.round((value / total) * 100) : 0;

        return (
          <div key={item.label || idx} className="ms-bar-row">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem' }}>
              <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.label}</span>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                {value} <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({sharePct}%)</span>
              </span>
            </div>
            <div className="ms-bar-track" aria-hidden="true">
              <div
                className="ms-bar-fill"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: item.color || '#0D9488',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Reusable SVG donut proportion chart for real workspace status distributions.
 */
export const ProportionDonutChart = ({
  segments = [],
  centerValue,
  centerLabel = 'Total',
  emptyText = 'No recorded activity to visualize.',
}) => {
  const cleanSegments = segments.filter((seg) => Number(seg.value) > 0);
  const total = cleanSegments.reduce((sum, seg) => sum + Number(seg.value), 0);

  if (total <= 0) {
    return (
      <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', padding: '0.75rem 0' }}>
        {emptyText}
      </p>
    );
  }

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: '112px', height: '112px', flexShrink: 0 }}>
        <svg viewBox="0 0 112 112" width="112" height="112" aria-label={centerLabel}>
          <circle cx="56" cy="56" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="14" />
          {cleanSegments.map((seg, idx) => {
            const val = Number(seg.value);
            const segmentLength = (val / total) * circumference;
            const dashOffset = circumference - (accumulated / total) * circumference;
            accumulated += val;
            return (
              <circle
                key={seg.label || idx}
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke={seg.color || '#0D9488'}
                strokeWidth="14"
                strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 56 56)"
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--navy-900)', lineHeight: 1 }}>
            {centerValue !== undefined ? centerValue : total}
          </span>
          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', marginTop: '0.15rem' }}>
            {centerLabel}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: '160px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {segments.map((seg, idx) => (
          <div key={seg.label || idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', fontSize: '0.84rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: seg.color || '#0D9488', flexShrink: 0 }} />
              <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{seg.label}</span>
            </div>
            <span style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{Number(seg.value) || 0}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
