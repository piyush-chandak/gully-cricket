import React, { useState } from 'react';
import { Shuffle, UserPlus } from 'lucide-react';
import {
  DEFAULT_EXTRA_RUNS,
  DEFAULT_OVERS_LIMIT,
  DEFAULT_TEAM_A,
  DEFAULT_TEAM_B,
  DEFAULT_WICKETS_LIMIT,
  LIMITS,
} from '../../constants/appConstants';
import { useFormHook } from '../../hooks/useFormHook';
import { MatchConfig } from '../../types/cricket';
import { Button, Input, Modal, Toggle } from '../ui';

interface NewMatchModalProps {
  open: boolean;
  playerPool: string[];
  onAddPlayer: (name: string) => boolean;
  onClose: () => void;
  onOpenToss: (draftConfig: Partial<MatchConfig>) => void;
  onCreate: (config: Partial<MatchConfig>) => void;
}

export const NewMatchModal: React.FC<NewMatchModalProps> = ({
  open,
  playerPool,
  onAddPlayer,
  onClose,
  onOpenToss,
  onCreate,
}) => {
  const { values, errors, setField, validateAll } = useFormHook(
    {
      teamA: DEFAULT_TEAM_A,
      teamB: DEFAULT_TEAM_B,
      oversInput: String(DEFAULT_OVERS_LIMIT),
      wickets: String(DEFAULT_WICKETS_LIMIT),
      wideRuns: String(DEFAULT_EXTRA_RUNS),
      noBallRuns: String(DEFAULT_EXTRA_RUNS),
      wallBonusRuns: '0',
    },
    {
      teamA: { required: 'Team 1 name is required', maxLength: LIMITS.TEAM_NAME_MAX },
      teamB: {
        required: 'Team 2 name is required',
        maxLength: LIMITS.TEAM_NAME_MAX,
        validate: (val, all) =>
          val.trim().toLowerCase() === all.teamA.trim().toLowerCase()
            ? 'Team names must be different'
            : undefined,
      },
      wickets: { min: LIMITS.WICKETS_MIN, max: LIMITS.WICKETS_MAX },
      wideRuns: { min: 0, max: LIMITS.EXTRA_RULE_MAX },
      noBallRuns: { min: 0, max: LIMITS.EXTRA_RULE_MAX },
      wallBonusRuns: { min: 0, max: LIMITS.WALL_BONUS_MAX },
    }
  );

  const [unlimitedOvers, setUnlimitedOvers] = useState(false);
  const [freeHit, setFreeHit] = useState(true);
  const [lastMan, setLastMan] = useState(true);
  const [oneTipOneHand, setOneTipOneHand] = useState(false);
  const [doubleLastOver, setDoubleLastOver] = useState(false);
  const [teamAMembers, setTeamAMembers] = useState<string[]>([]);
  const [teamBMembers, setTeamBMembers] = useState<string[]>([]);
  const [newPlayer, setNewPlayer] = useState('');

  const parsedOvers = Math.max(
    LIMITS.OVERS_MIN,
    Math.min(LIMITS.OVERS_MAX, parseInt(values.oversInput, 10) || 0)
  );
  const totalBalls = parsedOvers * 6;

  const cycleMember = (player: string) => {
    const inA = teamAMembers.includes(player);
    const inB = teamBMembers.includes(player);

    if (!inA && !inB) {
      setTeamAMembers((prev) => [...prev, player]);
    } else if (inA && !inB) {
      setTeamAMembers((prev) => prev.filter((p) => p !== player));
      setTeamBMembers((prev) => [...prev, player]);
    } else if (!inA && inB) {
      setTeamAMembers((prev) => [...prev, player]);
    } else {
      setTeamAMembers((prev) => prev.filter((p) => p !== player));
      setTeamBMembers((prev) => prev.filter((p) => p !== player));
    }
  };

  const autoSplit = () => {
    const shuffled = [...playerPool].sort(() => Math.random() - 0.5);
    const mid = Math.ceil(shuffled.length / 2);
    setTeamAMembers(shuffled.slice(0, mid));
    setTeamBMembers(shuffled.slice(mid));
  };

  const handleAddInlinePlayer = () => {
    if (onAddPlayer(newPlayer)) {
      setTeamAMembers((prev) => [...prev, newPlayer.trim()]);
      setNewPlayer('');
    }
  };

  const buildConfig = (): Partial<MatchConfig> => {
    const oversNum = unlimitedOvers
      ? null
      : Math.max(LIMITS.OVERS_MIN, parseInt(values.oversInput, 10) || DEFAULT_OVERS_LIMIT);
    const wktsNum = Math.min(
      LIMITS.WICKETS_MAX,
      Math.max(LIMITS.WICKETS_MIN, Number(values.wickets) || DEFAULT_WICKETS_LIMIT)
    );
    const wRuns = Math.max(0, Math.min(LIMITS.EXTRA_RULE_MAX, parseInt(values.wideRuns, 10) || 0));
    const nbRuns = Math.max(
      0,
      Math.min(LIMITS.EXTRA_RULE_MAX, parseInt(values.noBallRuns, 10) || 0)
    );
    return {
      teamA: values.teamA.trim(),
      teamB: values.teamB.trim(),
      teamAMembers,
      teamBMembers,
      oversLimit: oversNum,
      wicketsLimit: wktsNum,
      wideRuns: wRuns,
      noBallRuns: nbRuns,
      freeHitOnNoBall: freeHit,
      lastManBatting: lastMan,
      oneTipOneHand,
      doubleLastOver,
      wallBonusRuns: Math.max(
        0,
        Math.min(LIMITS.WALL_BONUS_MAX, parseInt(values.wallBonusRuns, 10) || 0)
      ),
    };
  };

  return (
    <Modal
      open={open}
      title="New Gully Match"
      onClose={onClose}
      footer={
        <>
          <Button
            variant="yellow"
            onClick={() => {
              if (!validateAll()) return;
              const draft = buildConfig();
              onClose();
              onOpenToss(draft);
            }}
          >
            Toss First
          </Button>
          <Button
            variant="lime"
            onClick={() => {
              if (!validateAll()) return;
              onCreate(buildConfig());
              onClose();
            }}
          >
            Start Match
          </Button>
        </>
      }
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Input
          label="Team 1 (Bat 1st)"
          maxLength={LIMITS.TEAM_NAME_MAX}
          value={values.teamA}
          onChange={(e) => setField('teamA', e.target.value)}
          error={errors.teamA}
        />
        <Input
          label="Team 2 (Bowl 1st)"
          maxLength={LIMITS.TEAM_NAME_MAX}
          value={values.teamB}
          onChange={(e) => setField('teamB', e.target.value)}
          error={errors.teamB}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, alignItems: 'start' }}>
        <div>
          <Input
            label="Overs"
            type="number"
            min={LIMITS.OVERS_MIN}
            max={LIMITS.OVERS_MAX}
            disabled={unlimitedOvers}
            value={values.oversInput}
            onChange={(e) => setField('oversInput', e.target.value)}
          />
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              marginTop: -8,
              marginBottom: 10,
              color: 'var(--muted)',
            }}
          >
            {unlimitedOvers ? 'Unlimited balls' : `= ${totalBalls} total balls (${parsedOvers} x 6)`}
          </div>
        </div>
        <Input
          label="Max Wickets"
          type="number"
          min={LIMITS.WICKETS_MIN}
          max={LIMITS.WICKETS_MAX}
          value={values.wickets}
          onChange={(e) => setField('wickets', e.target.value)}
          error={errors.wickets}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Input
          label="Wide Runs"
          type="number"
          min={0}
          max={LIMITS.EXTRA_RULE_MAX}
          value={values.wideRuns}
          onChange={(e) => setField('wideRuns', e.target.value)}
          error={errors.wideRuns}
        />
        <Input
          label="No-Ball Runs"
          type="number"
          min={0}
          max={LIMITS.EXTRA_RULE_MAX}
          value={values.noBallRuns}
          onChange={(e) => setField('noBallRuns', e.target.value)}
          error={errors.noBallRuns}
        />
      </div>

      <div className="nb-stack" style={{ marginBottom: 12 }}>
        <Toggle label="Unlimited Overs" checked={unlimitedOvers} onChange={setUnlimitedOvers} />
        <Toggle
          label="Free Hit on No-Ball"
          description="Next legal ball is a Free Hit"
          checked={freeHit}
          onChange={setFreeHit}
        />
        <Toggle
          label="Last Man Batting"
          description="Allow solo batter when partner gets out"
          checked={lastMan}
          onChange={setLastMan}
        />
        <Toggle
          label="1-Tip 1-Hand Out"
          description="Enable one-bounce one-hand catch dismissal"
          checked={oneTipOneHand}
          onChange={setOneTipOneHand}
        />
        <Toggle
          label="Double-Run Last Over (2x)"
          description="All runs in the final over count double"
          checked={doubleLastOver}
          onChange={setDoubleLastOver}
        />
        <Input
          label="Wall / Zone Bonus Runs (0 = off)"
          type="number"
          min={0}
          max={LIMITS.WALL_BONUS_MAX}
          value={values.wallBonusRuns}
          onChange={(e) => setField('wallBonusRuns', e.target.value)}
          error={errors.wallBonusRuns}
        />
      </div>

      <div className="nb-box">
        <div className="nb-row-between" style={{ marginBottom: 8 }}>
          <span className="nb-label">Distribute Players (Tap to assign)</span>
          <Button size="sm" variant="yellow" onClick={autoSplit}>
            <Shuffle size={12} /> Split
          </Button>
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
          <input
            className="nb-input"
            style={{ padding: '6px 9px', fontSize: 13 }}
            maxLength={LIMITS.PLAYER_NAME_MAX}
            placeholder="Add new player..."
            value={newPlayer}
            onChange={(e) => setNewPlayer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddInlinePlayer();
              }
            }}
          />
          <Button size="sm" variant="lime" onClick={handleAddInlinePlayer}>
            <UserPlus size={13} />
          </Button>
        </div>

        <div className="nb-row-gap">
          {playerPool.map((p) => {
            const inA = teamAMembers.includes(p);
            const inB = teamBMembers.includes(p);
            const isCommon = inA && inB;
            return (
              <Button
                key={p}
                size="sm"
                variant={isCommon ? 'yellow' : inA ? 'lime' : inB ? 'blue' : 'default'}
                onClick={() => cycleMember(p)}
              >
                {p} {isCommon ? '· BOTH' : inA ? '· T1' : inB ? '· T2' : ''}
              </Button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};
