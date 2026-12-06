import React from 'react';

const SIZE_CLASS_MAP = {
  sm: 'btn-sm',
  small: 'btn-small',
  md: 'btn-md',
  lg: 'btn-lg',
};

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  onClick,
  disabled = false,
  loading = false,
  className = '',
  ...props
}) => {
  const variantClass = `btn-${variant}`;
  const sizeClass = SIZE_CLASS_MAP[size] || 'btn-md';
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`btn ${variantClass} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {loading && <span className="btn-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
};

export default Button;
