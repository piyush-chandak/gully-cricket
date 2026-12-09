import React, { useState } from 'react';
import { LIMITS } from '../../constants/appConstants';
import { DismissalType, InningsState } from '../../types/cricket';
import { Button, Input, Modal, Select } from '../ui';

interface WicketModalProps {
  open: boolean;
  innings: InningsState;
  battingMembers: string[];
  oneTipOneHand?: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    outSlot: 'striker' | 'nonStriker';
    how: DismissalType;
    nextBatter: string;
    runsCompleted: number;
  }) => void;
}

const WicketModalContent: React.FC<Omit<WicketModalProps, 'open'>> = ({
  innings,
  battingMembers,
  oneTipOneHand = false,
  onClose,
  onConfirm,
}) => {
  const [outSlot, setOutSlot] = useState<'striker' | 'nonStriker'>('striker');
  const [how, setHow] = useState<DismissalType>(innings.isFreeHit ? 'Run out' : 'Bowled');
  const [nextBatter, setNextBatter] = useState('');
  const [runsCompleted, setRunsCompleted] = useState('0');

  const availableBatters = battingMembers.filter(
    (m) => m !== innings.striker && m !== innings.nonStriker && !innings.batters[m]?.outHow
  );

  return (
    <Modal
      open={true}
      title="Record Wicket"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="coral"
            onClick={() => {
              onConfirm({
                outSlot,
                how,
                nextBatter,
                runsCompleted: Math.max(0, Number(runsCompleted) || 0),
              });
              onClose();
            }}
          >
            Out! Save Wicket
          </Button>
        </>
      }
    >
      {innings.isFreeHit && (
        <div className="free-hit-banner" style={{ marginTop: 0, marginBottom: 12 }}>
          FREE HIT ACTIVE — Only Run Out counts
        </div>
      )}

      <Select
        label="Batter Out"
        value={outSlot}
        onChange={(e) => setOutSlot(e.target.value as 'striker' | 'nonStriker')}
        options={[
          { label: `${innings.striker} (Striker)`, value: 'striker' },
          ...(innings.nonStriker
            ? [{ label: `${innings.nonStriker} (Non-striker)`, value: 'nonStriker' }]
            : []),
        ]}
      />

      <Select
        label="Dismissal Type"
        value={how}
        onChange={(e) => setHow(e.target.value as DismissalType)}
        options={
          innings.isFreeHit
            ? [{ label: 'Run out', value: 'Run out' }]
            : [
                { label: 'Bowled', value: 'Bowled' },
                { label: 'Caught', value: 'Caught' },
                ...(oneTipOneHand ? [{ label: '1-Tip 1-Hand', value: '1-Tip 1-Hand' }] : []),
                { label: 'Run out', value: 'Run out' },
                { label: 'LBW', value: 'LBW' },
                { label: 'Stumped', value: 'Stumped' },
                { label: 'Hit wicket', value: 'Hit wicket' },
              ]
        }
      />

      {how === 'Run out' && (
        <Input
          label="Runs Completed Before Run Out"
          type="number"
          min={0}
          max={4}
          value={runsCompleted}
          onChange={(e) => setRunsCompleted(e.target.value)}
        />
      )}

      {availableBatters.length > 0 && (
        <div style={{ marginBottom: 8 }}>
          <div className="nb-label" style={{ marginBottom: 5 }}>
            Next Batter Quick Pick
          </div>
          <div className="nb-row-gap">
            {availableBatters.map((b) => (
              <Button
                key={b}
                size="sm"
                variant={nextBatter === b ? 'lime' : 'default'}
                onClick={() => setNextBatter(b)}
              >
                {b}
              </Button>
            ))}
          </div>
        </div>
      )}

      <Input
        label="Next Batter Name (optional)"
        maxLength={LIMITS.PLAYER_NAME_MAX}
        value={nextBatter}
        onChange={(e) => setNextBatter(e.target.value)}
        placeholder="Leave blank for auto name"
      />
    </Modal>
  );
};

export const WicketModal: React.FC<WicketModalProps> = ({ open, ...props }) => {
  if (!open) return null;
  return <WicketModalContent {...props} />;
};
