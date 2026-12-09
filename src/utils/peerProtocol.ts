import { CelebrationType, MatchDelta, MatchState } from '../types/cricket';

export interface ViewerInfo {
  peerId: string;
  name: string;
  joinedAt: number;
  lastSeenAt: number;
  pingMs?: number;
}

export type LiveRole = 'none' | 'host' | 'viewer';
export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';
export type ReactionKind = 'clap' | 'fire' | 'six' | 'wicket';

export interface ReactionEvent {
  id: string;
  reaction: ReactionKind;
  from: string;
}

export type PeerMessage =
  | { type: 'JOIN'; name: string }
  | { type: 'LEAVE' }
  | { type: 'PING'; ts: number; lastPingMs?: number | null }
  | { type: 'PONG'; ts: number }
  | { type: 'REQUEST_SYNC' }
  | { type: 'REACT'; reaction: ReactionKind; from: string }
  | { type: 'REACT_BROADCAST'; id: string; reaction: ReactionKind; from: string }
  | {
      type: 'SYNC_STATE';
      match: MatchState;
      viewers: ViewerInfo[];
      hostName: string;
      celebration?: CelebrationType | null;
      sentAt?: number;
    }
  | {
      type: 'BALL_DELTA';
      delta: MatchDelta;
      celebration?: CelebrationType | null;
    }
  | { type: 'HOST_OFFER'; fromHostName: string }
  | { type: 'HOST_ACCEPT'; name: string }
  | { type: 'HOST_DECLINE'; name: string }
  | { type: 'HOST_TRANSFERRED'; newRoomId: string; newHostName: string; match: MatchState }
  | { type: 'ROOM_FULL'; max: number };

const VIEWER_NAME_KEY = 'gully_cricket_viewer_name_v1';

export function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];

  const turnUrl = import.meta.env.VITE_TURN_URL;
  if (turnUrl) {
    servers.push({
      urls: turnUrl,
      username: import.meta.env.VITE_TURN_USERNAME || undefined,
      credential: import.meta.env.VITE_TURN_CREDENTIAL || undefined,
    });
  }

  return servers;
}

export function loadSavedViewerName(): string {
  try {
    return localStorage.getItem(VIEWER_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function saveViewerName(name: string): void {
  try {
    localStorage.setItem(VIEWER_NAME_KEY, name);
  } catch {
    // Ignore
  }
}
