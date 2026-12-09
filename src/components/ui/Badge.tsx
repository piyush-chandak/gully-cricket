import React from 'react';

export type BadgeVariant = 'default' | 'lime' | 'yellow' | 'pink' | 'blue' | 'coral' | 'mint' | 'ink';

export interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'default', children, className = '' }) => {
  const classes = ['nb-badge', variant !== 'default' ? `nb-badge--${variant}` : '', className]
    .filter(Boolean)
    .join(' ');
  return <span className={classes}>{children}</span>;
};
