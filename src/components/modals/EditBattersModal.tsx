import React, { useState } from 'react';
import { LIMITS } from '../../constants/appConstants';
import { useFormHook } from '../../hooks/useFormHook';
import { InningsState } from '../../types/cricket';
import { Button, Input, Modal, Select } from '../ui';

interface EditBattersModalProps {
  open: boolean;
  innings: InningsState;
  battingMembers: string[];
  onClose: () => void;
  onSave: (striker: string, nonStriker: string | null) => void;
  onRetire: (slot: 'striker' | 'nonStriker', nextBatter: string) => void;
}

const EditBattersContent: React.FC<Omit<EditBattersModalProps, 'open'>> = ({
  innings,
  battingMembers,
  onClose,
  onSave,
  onRetire,
}) => {
  const [mode, setMode] = useState<'rename' | 'retire'>('rename');
  const [retireSlot, setRetireSlot] = useState<'striker' | 'nonStriker'>('striker');

  const renameForm = useFormHook(
    {
      striker: innings.striker,
      nonStriker: innings.nonStriker || '',
    },
    {
      striker: { required: 'Striker name is required', maxLength: LIMITS.PLAYER_NAME_MAX },
      nonStriker: {
        maxLength: LIMITS.PLAYER_NAME_MAX,
        validate: (val, all) => {
          if (innings.nonStriker === null) return undefined;
          if (!val.trim()) return 'Non-striker name is required';
          if (val.trim().toLowerCase() === all.striker.trim().toLowerCase()) {
            return 'Enter two different batter names';
          }
          return undefined;
        },
      },
    }
  );

  const retireForm = useFormHook(
    { nextBatter: '' },
    { nextBatter: { required: 'Enter incoming batter name', maxLength: LIMITS.PLAYER_NAME_MAX } }
  );

  const availableBatters = Array.from(
    new Set([
      ...battingMembers,
      ...Object.keys(innings.batters).filter((b) => innings.batters[b]?.retired),
    ])
  ).filter((m) => m !== innings.striker && m !== innings.nonStriker && !innings.batters[m]?.outHow);

  return (
    <Modal
      open={true}
      title={mode === 'rename' ? 'Edit Batters' : 'Retire & Replace Batter'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {mode === 'rename' ? (
            <Button
              variant="lime"
              onClick={() => {
                if (!renameForm.validateAll()) return;
                const s = renameForm.values.striker.trim();
                const n = renameForm.values.nonStriker.trim();
                onSave(s, innings.nonStriker === null && !n ? null : n);
                onClose();
              }}
            >
              Save Names
            </Button>
          ) : (
            <Button
              variant="yellow"
              onClick={() => {
                if (!retireForm.validateAll()) return;
                onRetire(retireSlot, retireForm.values.nextBatter.trim());
                onClose();
              }}
            >
              Retire &amp; Replace
            </Button>
          )}
        </>
      }
    >
      <div className="preset-row">
        <Button
          size="sm"
          variant={mode === 'rename' ? 'yellow' : 'default'}
          onClick={() => setMode('rename')}
        >
          Edit Names
        </Button>
        <Button
          size="sm"
          variant={mode === 'retire' ? 'pink' : 'default'}
          onClick={() => setMode('retire')}
        >
          Retire / Change Batter
        </Button>
      </div>

      {mode === 'rename' ? (
        <>
          {battingMembers.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div className="nb-label" style={{ marginBottom: 5 }}>
                Tap to set Striker
              </div>
              <div className="nb-row-gap">
                {battingMembers.map((m) => (
                  <Button
                    key={m}
                    size="sm"
                    variant={renameForm.values.striker === m ? 'lime' : 'default'}
                    onClick={() => renameForm.setField('striker', m)}
                  >
                    {m}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <Input
            label="Striker"
            maxLength={LIMITS.PLAYER_NAME_MAX}
            value={renameForm.values.striker}
            onChange={(e) => renameForm.setField('striker', e.target.value)}
            error={renameForm.errors.striker}
          />
          {innings.nonStriker !== null && (
            <Input
              label="Non-Striker"
              maxLength={LIMITS.PLAYER_NAME_MAX}
              value={renameForm.values.nonStriker}
              onChange={(e) => renameForm.setField('nonStriker', e.target.value)}
              error={renameForm.errors.nonStriker}
            />
          )}
        </>
      ) : (
        <>
          <Select
            label="Batter Retiring"
            value={retireSlot}
            onChange={(e) => setRetireSlot(e.target.value as 'striker' | 'nonStriker')}
            options={[
              { label: `${innings.striker} (Striker)`, value: 'striker' },
              ...(innings.nonStriker
                ? [{ label: `${innings.nonStriker} (Non-striker)`, value: 'nonStriker' }]
                : []),
            ]}
          />

          {availableBatters.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              <div className="nb-label" style={{ marginBottom: 5 }}>
                Quick Pick Incoming Batter
              </div>
              <div className="nb-row-gap">
                {availableBatters.map((b) => (
                  <Button
                    key={b}
                    size="sm"
                    variant={retireForm.values.nextBatter === b ? 'lime' : 'default'}
                    onClick={() => retireForm.setField('nextBatter', b)}
                  >
                    {b}
                    {innings.batters[b]?.retired ? ' (Ret)' : ''}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <Input
            label="Incoming Batter Name"
            maxLength={LIMITS.PLAYER_NAME_MAX}
            placeholder="e.g. Rohit"
            value={retireForm.values.nextBatter}
            onChange={(e) => retireForm.setField('nextBatter', e.target.value)}
            error={retireForm.errors.nextBatter}
          />
        </>
      )}
    </Modal>
  );
};

export const EditBattersModal: React.FC<EditBattersModalProps> = ({ open, ...props }) => {
  if (!open) return null;
  return <EditBattersContent {...props} />;
};
