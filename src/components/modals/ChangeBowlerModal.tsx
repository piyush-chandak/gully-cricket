import React, { useState } from 'react';
import { LIMITS } from '../../constants/appConstants';
import { useFormHook } from '../../hooks/useFormHook';
import { InningsState } from '../../types/cricket';
import { getBallsInCurrentOver } from '../../utils/cricketEngine';
import { Button, Input, Modal, Toggle } from '../ui';

interface ChangeBowlerModalProps {
  open: boolean;
  innings: InningsState;
  bowlingMembers: string[];
  onClose: () => void;
  onSave: (bowler: string, babyOver: boolean) => void;
}

const ChangeBowlerContent: React.FC<Omit<ChangeBowlerModalProps, 'open'>> = ({
  innings,
  bowlingMembers,
  onClose,
  onSave,
}) => {
  const { values, errors, setField, validateAll } = useFormHook(
    { name: innings.bowler },
    { name: { required: 'Bowler name is required', maxLength: LIMITS.PLAYER_NAME_MAX } }
  );
  const [babyOver, setBabyOver] = useState(false);
  const ballsInOver = getBallsInCurrentOver(innings);
  const quickBowlers = Array.from(new Set([...Object.keys(innings.bowlers), ...bowlingMembers]));

  return (
    <Modal
      open={true}
      title="Change Bowler"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="lime"
            onClick={() => {
              if (!validateAll()) return;
              onSave(values.name.trim(), babyOver);
              onClose();
            }}
          >
            Set Bowler
          </Button>
        </>
      }
    >
      {quickBowlers.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div className="nb-label" style={{ marginBottom: 6 }}>
            Quick Pick
          </div>
          <div className="nb-row-gap">
            {quickBowlers.map((b) => (
              <Button
                key={b}
                size="sm"
                variant={values.name === b ? 'yellow' : 'default'}
                onClick={() => setField('name', b)}
              >
                {b}
              </Button>
            ))}
          </div>
        </div>
      )}
      <Input
        label="Bowler Name"
        maxLength={LIMITS.PLAYER_NAME_MAX}
        value={values.name}
        onChange={(e) => setField('name', e.target.value)}
        error={errors.name}
        placeholder="e.g. Piyush"
      />

      {ballsInOver > 0 && (
        <Toggle
          label={`Baby Over (End over at ${ballsInOver}/6 balls)`}
          description="Starts a fresh over for the new bowler & swaps strike"
          checked={babyOver}
          onChange={setBabyOver}
        />
      )}
    </Modal>
  );
};

export const ChangeBowlerModal: React.FC<ChangeBowlerModalProps> = ({ open, ...props }) => {
  if (!open) return null;
  return <ChangeBowlerContent {...props} />;
};
