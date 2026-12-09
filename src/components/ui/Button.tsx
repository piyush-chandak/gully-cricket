import React from 'react';

export type ButtonVariant = 'default' | 'lime' | 'yellow' | 'pink' | 'blue' | 'coral' | 'mint' | 'ink';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'default',
  size = 'md',
  block = false,
  className = '',
  type = 'button',
  children,
  ...props
}) => {
  const classes = [
    'nb-btn',
    variant !== 'default' ? `nb-btn--${variant}` : '',
    size !== 'md' ? `nb-btn--${size}` : '',
    block ? 'nb-btn--block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
};
