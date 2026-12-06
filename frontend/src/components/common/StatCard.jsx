import React from 'react';

const TONE_COLORS = {
  teal: { accent: '#0D9488', iconBg: '#F0FDFA', iconText: '#0F766E' },
  navy: { accent: '#10243A', iconBg: '#F1F5F9', iconText: '#10243A' },
  indigo: { accent: '#4F46E5', iconBg: '#EEF2FF', iconText: '#3730A3' },
  info: { accent: '#2563EB', iconBg: '#EFF6FF', iconText: '#1D4ED8' },
  warning: { accent: '#D97706', iconBg: '#FFFBEB', iconText: '#B45309' },
  success: { accent: '#16A34A', iconBg: '#F0FDF4', iconText: '#15803D' },
  danger: { accent: '#DC2626', iconBg: '#FEF2F2', iconText: '#B91C1C' },
};

export const StatCard = ({
  label,
  title,
  value,
  sublabel,
  subtitle,
  icon,
  tone = 'teal',
  onClick,
}) => {
  const resolvedLabel = label || title;
  const resolvedSublabel = sublabel || subtitle;
  const palette = TONE_COLORS[tone] || TONE_COLORS.teal;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className="kpi-card-v2"
      style={{
        textAlign: 'left',
        borderTop: `3px solid ${palette.accent}`,
        cursor: onClick ? 'pointer' : 'default',
        width: '100%',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
        <span style={{ fontSize: '0.825rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          {resolvedLabel}
        </span>
        {icon && (
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              backgroundColor: palette.iconBg,
              color: palette.iconText,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {icon}
          </div>
        )}
      </div>

      <div>
        <div className="stat-value">{value}</div>
        {resolvedSublabel && (
          <div style={{ marginTop: '0.3rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {resolvedSublabel}
          </div>
        )}
      </div>
    </Wrapper>
  );
};

export default StatCard;
