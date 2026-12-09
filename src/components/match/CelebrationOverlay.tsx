import React from 'react';
import { Flame, Rocket, Scale, Trophy, Zap } from 'lucide-react';
import { CelebrationType } from '../../types/cricket';

interface CelebrationOverlayProps {
  type: CelebrationType | null;
  resultText?: string | null;
}

const CONFETTI_COLORS = ['#c8f169', '#ffd166', '#ff8fab', '#9bd7ff', '#ff6b5b', '#a8f5c8'];

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({ type, resultText }) => {
  if (!type) return null;

  const config: Record<
    CelebrationType,
    { label: string; sub: string; bg: string; icon: React.ReactNode }
  > = {
    four: {
      label: 'FOUR!',
      sub: 'CRACKING BOUNDARY',
      bg: 'var(--yellow)',
      icon: <Flame size={42} strokeWidth={2.5} />,
    },
    six: {
      label: 'SIXER!',
      sub: 'OUT OF THE GULLY',
      bg: 'var(--pink)',
      icon: <Rocket size={42} strokeWidth={2.5} />,
    },
    wicket: {
      label: 'OUT!',
      sub: 'CLEANED UP',
      bg: 'var(--coral)',
      icon: <Zap size={42} strokeWidth={2.5} />,
    },
    win: {
      label: 'MATCH WON!',
      sub: resultText || 'CHAMPIONS',
      bg: 'var(--lime)',
      icon: <Trophy size={42} strokeWidth={2.5} />,
    },
    tie: {
      label: 'MATCH TIED!',
      sub: 'SCORES LEVEL — SUPER OVER?',
      bg: 'var(--blue)',
      icon: <Scale size={42} strokeWidth={2.5} />,
    },
    super_over: {
      label: 'SUPER OVER!',
      sub: '1 OVER · 2 WICKETS · DECIDER',
      bg: 'var(--pink)',
      icon: <Zap size={42} strokeWidth={2.5} />,
    },
  };

  const c = config[type];

  return (
    <div className={`celeb-overlay celeb-overlay--${type}`} aria-live="assertive">
      {(type === 'six' || type === 'win' || type === 'super_over') && (
        <div className="confetti-layer" aria-hidden="true">
          {Array.from({ length: 24 }).map((_, i) => (
            <span
              key={i}
              className="confetti-piece"
              style={{
                left: `${(i * 4.2) % 100}%`,
                backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                animationDelay: `${(i % 6) * 0.08}s`,
                animationDuration: `${1.1 + (i % 4) * 0.25}s`,
              }}
            />
          ))}
        </div>
      )}

      <div className="celeb-card" style={{ background: c.bg }}>
        <div className="celeb-emoji" style={{ display: 'flex', justifyContent: 'center' }}>
          {c.icon}
        </div>
        <div className="celeb-title">{c.label}</div>
        <div className="celeb-sub">{c.sub}</div>
      </div>
    </div>
  );
};
