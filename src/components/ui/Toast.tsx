import React from 'react';
import { CheckCircle2, Flame, Rocket, Zap } from 'lucide-react';

export type ToastVariant = 'default' | 'four' | 'six' | 'wicket';

export interface ToastData {
  message: string;
  variant?: ToastVariant;
}

export interface ToastProps {
  toast: ToastData | string | null;
}

export const Toast: React.FC<ToastProps> = ({ toast }) => {
  if (!toast) return null;

  const data: ToastData = typeof toast === 'string' ? { message: toast, variant: 'default' } : toast;
  const variant = data.variant || 'default';

  const icon =
    variant === 'four' ? (
      <Flame size={17} color="#ffd166" fill="#ff9f1c" strokeWidth={2.4} />
    ) : variant === 'six' ? (
      <Rocket size={17} color="#ff8fab" fill="#ff4d6d" strokeWidth={2.4} />
    ) : variant === 'wicket' ? (
      <Zap size={17} color="#ff6b5b" fill="#ff6b5b" strokeWidth={2.4} />
    ) : (
      <CheckCircle2 size={16} color="#c8f169" strokeWidth={2.4} />
    );

  return (
    <div className={`nb-toast nb-toast--${variant}`} role="status" aria-live="polite">
      <span className="nb-toast-icon" aria-hidden="true">
        {icon}
      </span>
      <span>{data.message}</span>
    </div>
  );
};
