import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, Copy, Eye, Radio, Share2, UserCheck, Users, Wifi } from 'lucide-react';
import { LIMITS } from '../../constants/appConstants';
import { ConnectionStatus, LiveRole, MAX_VIEWERS, ViewerInfo } from '../../hooks/useLivePeer';
import { Badge, Button, Input, Modal } from '../ui';

interface LiveShareModalProps {
  open: boolean;
  role: LiveRole;
  status: ConnectionStatus;
  roomId: string | null;
  defaultHostName: string;
  viewers: ViewerInfo[];
  shareUrl: string;
  onClose: () => void;
  onStartHosting: (hostName: string) => void;
  onJoinByRoomId: (roomId: string, viewerName: string) => void;
  onStopLive: () => void;
  onTransferHost?: (viewerPeerId: string) => void;
  onCopyLink: () => void;
  onShareLink: () => void;
}

function extractRoomId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/watch\/([^/?#]+)/i);
  if (match && match[1]) return match[1];
  return trimmed;
}

function formatLastSeen(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  return `${Math.floor(diffSec / 60)}m ago`;
}

export const LiveShareModal: React.FC<LiveShareModalProps> = ({
  open,
  role,
  status,
  roomId,
  defaultHostName,
  viewers,
  shareUrl,
  onClose,
  onStartHosting,
  onJoinByRoomId,
  onStopLive,
  onCopyLink,
  onShareLink,
}) => {
  const [nameInput, setNameInput] = useState(defaultHostName || 'Scorer');
  const [joinInput, setJoinInput] = useState('');

  return (
    <Modal
      open={open}
      title="Live Match"
      onClose={onClose}
      footer={
        role === 'host' ? (
          <>
            <Button variant="coral" onClick={onStopLive}>
              Stop Live
            </Button>
            <Button variant="lime" onClick={onClose}>
              Done
            </Button>
          </>
        ) : (
          <Button onClick={onClose}>Close</Button>
        )
      }
    >
      {role !== 'host' ? (
        <div className="nb-stack nb-stack--lg">
          <Input
            label="Your Name"
            maxLength={LIMITS.USER_NAME_MAX}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="e.g. Piyush"
          />

          <div className="nb-box">
            <div className="nb-label">Host a Live Match</div>
            <p className="nb-muted-text" style={{ marginBottom: 10, marginTop: 4 }}>
              Generate a Room ID &amp; QR code so players can watch your live score.
            </p>
            <Button variant="lime" block onClick={() => onStartHosting(nameInput)}>
              <Radio size={16} /> Create Live Match Room
            </Button>
          </div>

          <div className="nb-box">
            <div className="nb-label" style={{ marginBottom: 6 }}>
              Or Join an Existing Match
            </div>
            <Input
              placeholder="Paste Room ID (e.g. gully-abc123) or Link"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value)}
            />
            <Button
              variant="blue"
              block
              disabled={!joinInput.trim()}
              onClick={() => {
                const parsed = extractRoomId(joinInput);
                if (!parsed) return;
                onJoinByRoomId(parsed, nameInput.trim() || 'Viewer');
                onClose();
              }}
            >
              <Eye size={16} /> Connect &amp; Watch Live
            </Button>
          </div>
        </div>
      ) : (
        <div className="nb-stack">
          <div className="nb-row-between">
            <Badge variant={status === 'connected' ? 'lime' : 'yellow'}>
              {status === 'connected' ? (
                <>
                  <Radio size={12} /> LIVE BROADCASTING
                </>
              ) : (
                <>
                  <Clock size={12} /> CONNECTING...
                </>
              )}
            </Badge>
            {roomId && <Badge variant="blue">ID: {roomId}</Badge>}
          </div>

          {shareUrl && (
            <div className="nb-qr-frame">
              <QRCodeSVG value={shareUrl} size={168} level="M" />
              <span className="nb-qr-caption">Scan to Watch Live Score</span>
              <input
                type="text"
                readOnly
                value={shareUrl}
                onClick={(e) => (e.target as HTMLInputElement).select()}
                aria-label="Live match join URL"
                className="nb-url-input"
              />
            </div>
          )}

          <div className="preset-row">
            <Button variant="yellow" onClick={onCopyLink}>
              <Copy size={14} /> Copy Link
            </Button>
            <Button variant="blue" onClick={onShareLink}>
              <Share2 size={14} /> Share Link
            </Button>
          </div>

          <div className="nb-box">
            <div className="nb-row-between" style={{ marginBottom: 8 }}>
              <span className="nb-label nb-row-gap">
                <Users size={13} /> Connected Viewers ({viewers.length}/{MAX_VIEWERS})
              </span>
            </div>

            {viewers.length === 0 ? (
              <div className="nb-muted-text">
                Waiting for players to scan the QR code or open the link...
              </div>
            ) : (
              <div className="nb-stack">
                {viewers.map((v) => {
                  const ping = v.pingMs;
                  const sigVariant =
                    ping === undefined
                      ? 'default'
                      : ping < 120
                        ? 'lime'
                        : ping < 280
                          ? 'yellow'
                          : 'coral';

                  return (
                    <div key={v.peerId} className="nb-viewer-row">
                      <div>
                        <div className="nb-row-gap" style={{ fontSize: 13, fontWeight: 800 }}>
                          <UserCheck size={14} />
                          <span>{v.name}</span>
                        </div>
                        <div className="nb-row-gap" style={{ marginTop: 4 }}>
                          <Badge variant={sigVariant}>
                            <Wifi size={10} /> {ping !== undefined ? `${ping}ms` : 'Online'}
                          </Badge>
                          <span className="nb-muted-text">{formatLastSeen(v.lastSeenAt)}</span>
                        </div>
                      </div>
                      {/* <Button
                        size="sm"
                        variant="pink"
                        onClick={() => onTransferHost(v.peerId)}
                        title="Transfer scoring control to this viewer"
                      >
                        <Crown size={12} /> Make Host
                      </Button> */}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};
