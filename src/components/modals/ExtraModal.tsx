import React, { useState } from 'react';
import { Button, Input, Modal, Select } from '../ui';

interface ExtraModalProps {
  open: boolean;
  wideRuns: number;
  noBallRuns: number;
  onClose: () => void;
  onUpdateRules: (wideRuns: number, noBallRuns: number) => void;
  onConfirm: (kind: 'wide' | 'nb' | 'bye' | 'lb', extraRuns: number, batRuns: number) => void;
}

const ExtraModalContent: React.FC<Omit<ExtraModalProps, 'open'>> = ({
  wideRuns,
  noBallRuns,
  onClose,
  onUpdateRules,
  onConfirm,
}) => {
  const [kind, setKind] = useState<'bye' | 'lb'>('bye');
  const [extraRuns, setExtraRuns] = useState('1');
  const [cfgWide, setCfgWide] = useState(String(wideRuns));
  const [cfgNb, setCfgNb] = useState(String(noBallRuns));

  return (
    <Modal
      open={true}
      title="Bye / Leg Bye & Rules"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="blue"
            onClick={() => {
              const x = Math.max(1, Number(extraRuns) || 1);
              onConfirm(kind, x, 0);
              onClose();
            }}
          >
            Add {kind === 'bye' ? 'Bye' : 'Leg Bye'}
          </Button>
        </>
      }
    >
      <Select
        label="Extra Type"
        value={kind}
        onChange={(e) => setKind(e.target.value as 'bye' | 'lb')}
        options={[
          { label: 'Bye', value: 'bye' },
          { label: 'Leg bye', value: 'lb' },
        ]}
      />

      <Input
        label="Runs"
        type="number"
        min={1}
        value={extraRuns}
        onChange={(e) => setExtraRuns(e.target.value)}
      />

      <div className="nb-box" style={{ marginTop: 14 }}>
        <div className="nb-label" style={{ marginBottom: 8 }}>
          Configure Quick-Tap Runs (Updates Score Pad)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Input
            label="Wide Runs"
            type="number"
            min={0}
            max={5}
            value={cfgWide}
            onChange={(e) => setCfgWide(e.target.value)}
          />
          <Input
            label="No-Ball Runs"
            type="number"
            min={0}
            max={5}
            value={cfgNb}
            onChange={(e) => setCfgNb(e.target.value)}
          />
        </div>
        <Button
          size="sm"
          variant="yellow"
          block
          onClick={() => {
            const w = Math.max(0, Math.min(5, parseInt(cfgWide, 10) || 0));
            const nb = Math.max(0, Math.min(5, parseInt(cfgNb, 10) || 0));
            onUpdateRules(w, nb);
          }}
        >
          Save Quick-Tap Rules
        </Button>
      </div>
    </Modal>
  );
};

export const ExtraModal: React.FC<ExtraModalProps> = ({ open, ...props }) => {
  if (!open) return null;
  return <ExtraModalContent {...props} />;
};
