import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Crown,
  Eye,
  LogOut,
  Plus,
  Radio,
  RefreshCw,
  Wifi,
} from 'lucide-react';
import { LIMITS } from '../../constants/appConstants';
import { MatchState } from '../../types/cricket';
import {
  ConnectionStatus,
  loadSavedViewerName,
  ReactionKind,
  ViewerInfo,
} from '../../hooks/useLivePeer';
import { getCurrentInnings } from '../../utils/cricketEngine';
import { Alert, Badge, Button, Card, ConfirmModal, Input, Modal } from '../ui';
import { HeroScoreboard } from './HeroScoreboard';
import { PlayersPanel } from './PlayersPanel';
import { OverTimeline } from './OverTimeline';
import { ScorecardView } from './ScorecardView';
import { CheerBar } from './CheerBar';

interface WatchLiveViewProps {
  remoteMatch: MatchState | null;
  status: ConnectionStatus;
  errorDetail?: string | null;
  hostName: string;
  defaultViewerName: string;
  viewers: ViewerInfo[];
  pendingHostOffer: { fromHostName: string } | null;
  hostDisconnected: boolean;
  showScorecard?: boolean;
  pingMs?: number | null;
  lastSyncedAt?: number | null;
  reconnectAttempt?: number;
  onRefreshSync: () => void;
  onSendReaction: (reaction: ReactionKind) => void;
  onDismissHostDisconnected: () => void;
  onJoinRoom: (roomId: string, viewerName: string) => void;
  onLeaveRoom: () => void;
  onStartNewMatch: () => void;
  onAcceptHost: () => void;
  onDeclineHost: () => void;
  onCopySummary: (match: MatchState) => void;
}

export const WatchLiveView: React.FC<WatchLiveViewProps> = ({
  remoteMatch,
  status,
  errorDetail,
  hostName,
  defaultViewerName,
  viewers: _viewers,
  pendingHostOffer,
  hostDisconnected,
  showScorecard = false,
  pingMs = null,
  lastSyncedAt = null,
  reconnectAttempt = 0,
  onRefreshSync,
  onSendReaction,
  onDismissHostDisconnected,
  onJoinRoom,
  onLeaveRoom,
  onStartNewMatch,
  onAcceptHost,
  onDeclineHost,
  onCopySummary,
}) => {
  const { roomId } = useParams<{ roomId: string }>();
  const savedName = loadSavedViewerName();
  const [nameInput, setNameInput] = useState(
    defaultViewerName === 'Scorer' ? savedName : defaultViewerName
  );
  const [hasJoined, setHasJoined] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const isLeavingRef = useRef(false);

  // Auto-reconnect on page refresh if viewer already has a saved name
  useEffect(() => {
    if (
      !isLeavingRef.current &&
      roomId &&
      status === 'idle' &&
      !hasJoined &&
      savedName &&
      savedName !== 'Scorer'
    ) {
      onJoinRoom(roomId, savedName);
    }
  }, [roomId, status, hasJoined, savedName, onJoinRoom]);

  if (!roomId) {
    return (
      <Card title="Invalid Room Link" variant="pink">
        <p className="nb-muted-text" style={{ marginBottom: 12 }}>
          No live room ID found in the URL.
        </p>
        <Button variant="lime" onClick={onLeaveRoom}>
          Back to Home
        </Button>
      </Card>
    );
  }

  if (!hasJoined && status === 'idle' && (!savedName || savedName === 'Scorer')) {
    return (
      <Card title="Join Live Gully Match" variant="blue">
        <div style={{ marginBottom: 10 }}>
          <Badge variant="yellow">Room: {roomId}</Badge>
        </div>
        <p className="nb-muted-text" style={{ marginBottom: 12 }}>
          Enter your name so the scorer knows you&apos;re watching (and can transfer host control to
          you if needed).
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setHasJoined(true);
            onJoinRoom(roomId, nameInput.trim() || 'Viewer');
          }}
        >
          <Input
            label="Your Name"
            maxLength={LIMITS.USER_NAME_MAX}
            placeholder="e.g. Piyush"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            required
          />
          <Button type="submit" variant="lime" block size="lg">
            <Radio size={17} /> Watch Live Score
          </Button>
        </form>
      </Card>
    );
  }

  if (!remoteMatch) {
    return (
      <Card
        title={status === 'error' ? 'Unable to Connect' : 'Connecting to Scorer...'}
        variant="yellow"
      >
        <div style={{ fontSize: 14, marginBottom: 12 }}>
          {status === 'error'
            ? errorDetail ||
            'Could not reach the live host. Make sure the scorer is online and the room is active.'
            : reconnectAttempt > 0
              ? `Reconnecting to room ${roomId} (attempt ${reconnectAttempt}/4)...`
              : `Connecting to room ${roomId}...`}
        </div>
        <div className="preset-row" style={{ marginBottom: 0 }}>
          <Button
            variant="lime"
            onClick={() => onJoinRoom(roomId, nameInput.trim() || 'Viewer')}
          >
            Retry
          </Button>
          <Button
            variant="coral"
            onClick={() => {
              isLeavingRef.current = true;
              onLeaveRoom();
            }}
          >
            Leave
          </Button>
        </div>
      </Card>
    );
  }

  const currentInnings = getCurrentInnings(remoteMatch);

  return (
    <div>
      {reconnectAttempt > 0 && status !== 'connected' && (
        <Alert variant="yellow" icon={<Wifi size={16} />}>
          Network switched or interrupted — Reconnecting (attempt {reconnectAttempt}/4)...
        </Alert>
      )}

      <Card variant="blue">
        <div className="nb-row-between">
          <div className="nb-row-gap">
            <Badge variant={status === 'connected' ? 'lime' : 'coral'}>
              <Eye size={12} /> {status === 'connected' ? 'LIVE' : 'RECONNECTING'}
            </Badge>
            <span className="nb-row-gap" style={{ fontSize: 12, fontWeight: 800 }}>
              Host: {hostName}
            </span>
          </div>
          <div className="nb-row-gap">
            <Button size="sm" variant="yellow" onClick={onRefreshSync} title="Refresh live score">
              <RefreshCw size={12} />
            </Button>
            <Button size="sm" variant="coral" onClick={() => setShowLeaveConfirm(true)}>
              <LogOut size={12} /> Leave
            </Button>
          </div>
        </div>
      </Card>

      {showScorecard ? (
        <ScorecardView match={remoteMatch} onCopySummary={() => onCopySummary(remoteMatch)} />
      ) : (
        <>
          <HeroScoreboard
            match={remoteMatch}
            isViewer={true}
            onStartSecondInnings={() => { }}
            onNewMatch={onStartNewMatch}
            onCopySummary={() => onCopySummary(remoteMatch)}
          />
          <PlayersPanel
            innings={currentInnings}
            disabled={true}
            readOnly={true}
            onSwapStrike={() => { }}
            onEditBatters={() => { }}
            onChangeBowler={() => { }}
          />
          <OverTimeline innings={currentInnings} />

          <CheerBar
            title="Send Cheer to Everyone"
            disabled={status !== 'connected'}
            onCheer={onSendReaction}
          />
        </>
      )}

      {/* Bottom Ping & Sync Status */}
      <Card variant="default">
        <div className="nb-row-between" style={{ fontSize: 12 }}>
          <span className="nb-row-gap" style={{ fontWeight: 800 }}>
            <Wifi size={14} />
            Ping:
            <Badge
              variant={
                pingMs === null
                  ? 'default'
                  : pingMs < 120
                    ? 'lime'
                    : pingMs < 280
                      ? 'yellow'
                      : 'coral'
              }
            >
              {pingMs !== null
                ? `${pingMs} ms · ${pingMs < 120 ? 'Fast' : pingMs < 280 ? 'Fair' : 'Slow'}`
                : 'Measuring...'}
            </Badge>
          </span>
          <span className="nb-muted-text">
            {lastSyncedAt
              ? `Synced ${new Date(lastSyncedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}`
              : 'Waiting for update'}
          </span>
        </div>
      </Card>

      <ConfirmModal
        open={showLeaveConfirm}
        title="Leave Live Match?"
        message="Are you sure you want to disconnect from the live score and return to the home screen?"
        confirmLabel="Yes, Leave"
        variant="coral"
        onConfirm={() => {
          isLeavingRef.current = true;
          onLeaveRoom();
        }}
        onClose={() => setShowLeaveConfirm(false)}
      />

      <Modal
        open={Boolean(pendingHostOffer)}
        title="Host Transfer Request"
        onClose={onDeclineHost}
        footer={
          <>
            <Button variant="coral" onClick={onDeclineHost}>
              Decline
            </Button>
            <Button variant="lime" onClick={onAcceptHost}>
              <Crown size={15} /> Accept &amp; Score
            </Button>
          </>
        }
      >
        <p style={{ fontSize: 14, margin: 0 }}>
          <strong>{pendingHostOffer?.fromHostName}</strong> wants to transfer live scoring control
          to you. If you accept, you will become the Host and can update scores for everyone!
        </p>
      </Modal>

      <Modal
        open={hostDisconnected}
        title="Host Disconnected"
        onClose={onDismissHostDisconnected}
        footer={
          <>
            <Button
              onClick={() => {
                onDismissHostDisconnected();
                onJoinRoom(roomId, nameInput.trim() || 'Viewer');
              }}
            >
              Retry
            </Button>
            <Button variant="lime" onClick={onStartNewMatch}>
              <Plus size={15} /> New Match
            </Button>
          </>
        }
      >
        <p style={{ fontSize: 14, margin: 0 }}>
          The live scorer (<strong>{hostName}</strong>) disconnected or ended the broadcast. You can
          retry connecting or start your own new match!
        </p>
      </Modal>
    </div>
  );
};
