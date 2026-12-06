import React from 'react';

export const SkeletonBlock = ({ width = '100%', height = '16px', borderRadius = 'var(--radius-sm)' }) => (
  <div className="ms-skeleton" style={{ width, height, borderRadius }} aria-hidden="true" />
);

export const DashboardSkeleton = ({ cards = 4 }) => {
  return (
    <div aria-busy="true" aria-label="Loading workspace">
      <div className="ms-kpi-grid">
        {Array.from({ length: cards }).map((_, idx) => (
          <div key={idx} className="kpi-card-v2">
            <SkeletonBlock width="55%" height="14px" />
            <SkeletonBlock width="40%" height="30px" />
            <SkeletonBlock width="70%" height="12px" />
          </div>
        ))}
      </div>
      <div className="ms-grid-2">
        <div className="card">
          <SkeletonBlock width="45%" height="18px" />
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <SkeletonBlock height="52px" />
            <SkeletonBlock height="52px" />
            <SkeletonBlock height="52px" />
          </div>
        </div>
        <div className="card">
          <SkeletonBlock width="45%" height="18px" />
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <SkeletonBlock height="52px" />
            <SkeletonBlock height="52px" />
            <SkeletonBlock height="52px" />
          </div>
        </div>
      </div>
    </div>
  );
};

export const TableSkeleton = ({ rows = 5, cols = 5 }) => {
  return (
    <div aria-busy="true" aria-label="Loading records" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gap: '0.75rem',
          paddingBottom: '0.5rem',
          borderBottom: '1px solid var(--border-light)',
        }}
      >
        {Array.from({ length: cols }).map((_, idx) => (
          <SkeletonBlock key={idx} width="70%" height="12px" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: '0.75rem',
            padding: '0.4rem 0',
          }}
        >
          {Array.from({ length: cols }).map((_, colIdx) => (
            <SkeletonBlock key={colIdx} width={colIdx === 0 ? '85%' : '65%'} height="16px" />
          ))}
        </div>
      ))}
    </div>
  );
};

export default DashboardSkeleton;
