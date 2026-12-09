import React from 'react';
import { Flame, HandHeart, Rocket, Zap } from 'lucide-react';
import { ReactionKind } from '../../hooks/useLivePeer';

export interface FloatingReaction {
  id: string;
  reaction: ReactionKind;
  from: string;
  leftPct: number;
  swayPx: number;
  isMini?: boolean;
}

interface ReactionOverlayProps {
  reactions: FloatingReaction[];
}

const REACTION_CONFIG: Record<
  ReactionKind,
  { label: string; bg: string; icon: React.ReactNode }
> = {
  clap: {
    label: 'CLAP',
    bg: 'var(--lime)',
    icon: <HandHeart size={18} strokeWidth={2.5} />,
  },
  fire: {
    label: 'FIRE',
    bg: 'var(--yellow)',
    icon: <Flame size={18} strokeWidth={2.5} />,
  },
  six: {
    label: 'BOOM',
    bg: 'var(--pink)',
    icon: <Rocket size={18} strokeWidth={2.5} />,
  },
  wicket: {
    label: 'HOWZAT',
    bg: 'var(--coral)',
    icon: <Zap size={18} strokeWidth={2.5} />,
  },
};

export const ReactionOverlay: React.FC<ReactionOverlayProps> = ({ reactions }) => {
  if (reactions.length === 0) return null;

  return (
    <div className="nb-reaction-layer" aria-hidden="true">
      {reactions.map((item) => {
        const cfg = REACTION_CONFIG[item.reaction];
        return (
          <div
            key={item.id}
            className={`nb-reaction-bubble ${item.isMini ? 'nb-reaction-bubble--mini' : ''}`}
            style={
              {
                left: `${item.leftPct}%`,
                background: cfg.bg,
                '--sway': `${item.swayPx}px`,
              } as React.CSSProperties
            }
          >
            <span className="nb-reaction-icon">{cfg.icon}</span>
            {!item.isMini && (
              <span className="nb-reaction-text">
                {item.from} · {cfg.label}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};
