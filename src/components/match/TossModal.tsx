import React, { useState } from 'react';
import { Coins } from 'lucide-react';
import { TossInfo } from '../../types/cricket';
import { Badge, Button, Modal } from '../ui';

interface TossModalProps {
  open: boolean;
  teamA: string;
  teamB: string;
  onClose: () => void;
  onFlipSound: () => void;
  onApplyToss: (toss: TossInfo) => void;
}

const TossModalContent: React.FC<Omit<TossModalProps, 'open'>> = ({
  teamA,
  teamB,
  onClose,
  onFlipSound,
  onApplyToss,
}) => {
  const [caller, setCaller] = useState<'A' | 'B'>('A');
  const [callSide, setCallSide] = useState<'HEADS' | 'TAILS'>('HEADS');
  const [flipping, setFlipping] = useState(false);
  const [coinResult, setCoinResult] = useState<'HEADS' | 'TAILS' | null>(null);
  const [decision, setDecision] = useState<'bat' | 'bowl'>('bat');

  const callerName = caller === 'A' ? teamA : teamB;
  const otherName = caller === 'A' ? teamB : teamA;
  const winner = coinResult ? (coinResult === callSide ? callerName : otherName) : null;

  const flipCoinCrypto = (): 'HEADS' | 'TAILS' => {
    if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
      const buf = new Uint32Array(2);
      window.crypto.getRandomValues(buf);
      const mixed = (buf[0] ^ buf[1] ^ Date.now()) >>> 0;
      return mixed % 2 === 0 ? 'HEADS' : 'TAILS';
    }
    return Math.random() < 0.5 ? 'HEADS' : 'TAILS';
  };

  const handleFlip = () => {
    setFlipping(true);
    setCoinResult(null);
    onFlipSound();
    window.setTimeout(() => {
      setCoinResult(flipCoinCrypto());
      setFlipping(false);
    }, 850);
  };

  return (
    <Modal
      open={true}
      title="Digital Coin Toss"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          {winner && (
            <Button
              variant="lime"
              onClick={() => {
                onApplyToss({ winner, decision });
                onClose();
              }}
            >
              Start Match
            </Button>
          )}
        </>
      }
    >
      <div className="nb-label" style={{ marginBottom: 6 }}>
        Who is calling?
      </div>
      <div className="preset-row">
        <Button variant={caller === 'A' ? 'yellow' : 'default'} onClick={() => setCaller('A')}>
          {teamA}
        </Button>
        <Button variant={caller === 'B' ? 'yellow' : 'default'} onClick={() => setCaller('B')}>
          {teamB}
        </Button>
      </div>

      <div className="nb-label" style={{ marginBottom: 6 }}>
        {callerName} calls:
      </div>
      <div className="preset-row">
        <Button
          variant={callSide === 'HEADS' ? 'pink' : 'default'}
          onClick={() => setCallSide('HEADS')}
        >
          HEADS
        </Button>
        <Button
          variant={callSide === 'TAILS' ? 'blue' : 'default'}
          onClick={() => setCallSide('TAILS')}
        >
          TAILS
        </Button>
      </div>

      <div className="coin-stage">
        <div className={`nb-coin ${flipping ? 'is-flipping' : ''}`}>
          {flipping ? '...' : coinResult || '?'}
        </div>
      </div>

      <Button variant="ink" block onClick={handleFlip} disabled={flipping}>
        <Coins size={16} /> {flipping ? 'Flipping...' : 'Flip Coin'}
      </Button>

      {winner && (
        <div className="nb-box" style={{ marginTop: 14, background: 'var(--mint)', color: '#121212' }}>
          <div className="nb-row-between" style={{ marginBottom: 8 }}>
            <strong>It&apos;s {coinResult}!</strong>
            <Badge variant="yellow">{winner} won the toss</Badge>
          </div>
          <div className="nb-label" style={{ marginBottom: 6 }}>
            {winner} elected to:
          </div>
          <div className="preset-row" style={{ marginBottom: 0 }}>
            <Button
              size="sm"
              variant={decision === 'bat' ? 'lime' : 'default'}
              onClick={() => setDecision('bat')}
            >
              Bat First
            </Button>
            <Button
              size="sm"
              variant={decision === 'bowl' ? 'blue' : 'default'}
              onClick={() => setDecision('bowl')}
            >
              Bowl First
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export const TossModal: React.FC<TossModalProps> = ({ open, ...props }) => {
  if (!open) return null;
  return <TossModalContent {...props} />;
};
