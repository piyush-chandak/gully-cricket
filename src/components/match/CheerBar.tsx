import React, { useState } from 'react';
import { Flame, HandHeart, Rocket, Zap } from 'lucide-react';
import { ReactionKind } from '../../hooks/useLivePeer';
import { Button, Card } from '../ui';

interface CheerBarProps {
  title?: string;
  disabled?: boolean;
  onCheer: (reaction: ReactionKind) => void;
}

export const CheerBar: React.FC<CheerBarProps> = ({
  title = 'Send Cheer',
  disabled = false,
  onCheer,
}) => {
  const [cooldown, setCooldown] = useState(false);

  const handleTap = (kind: ReactionKind) => {
    if (disabled || cooldown) return;
    onCheer(kind);
    setCooldown(true);
    window.setTimeout(() => setCooldown(false), 1200);
  };

  return (
    <Card title={title}>
      <div className="nb-cheer-bar">
        <Button
          size="sm"
          variant="lime"
          disabled={disabled || cooldown}
          onClick={() => handleTap('clap')}
        >
          <HandHeart size={13} /> Clap
        </Button>
        <Button
          size="sm"
          variant="yellow"
          disabled={disabled || cooldown}
          onClick={() => handleTap('fire')}
        >
          <Flame size={13} /> Fire
        </Button>
        <Button
          size="sm"
          variant="pink"
          disabled={disabled || cooldown}
          onClick={() => handleTap('six')}
        >
          <Rocket size={13} /> Boom
        </Button>
        <Button
          size="sm"
          variant="coral"
          disabled={disabled || cooldown}
          onClick={() => handleTap('wicket')}
        >
          <Zap size={13} /> Howzat
        </Button>
      </div>
    </Card>
  );
};
