import { useCallback, useEffect, useRef, useState } from 'react';
import Peer, { DataConnection } from 'peerjs';
import { MAX_LIVE_VIEWERS, TOAST_MESSAGES } from '../constants/appConstants';
import { CelebrationType, MatchState } from '../types/cricket';
import { applyMatchDelta, buildMatchDelta } from '../utils/cricketEngine';
import {
  buildIceServers,
  ConnectionStatus,
  LiveRole,
  loadSavedViewerName,
  PeerMessage,
  ReactionEvent,
  ReactionKind,
  saveViewerName,
  ViewerInfo,
} from '../utils/peerProtocol';

export type {
  ConnectionStatus,
  LiveRole,
  ReactionEvent,
  ReactionKind,
  ViewerInfo,
} from '../utils/peerProtocol';
export { loadSavedViewerName, saveViewerName };

export const MAX_VIEWERS = MAX_LIVE_VIEWERS;

interface UseLivePeerOptions {
  localMatch: MatchState;
  onBecomeHostWithMatch: (match: MatchState) => void;
  onRemoteMatchUpdate: (match: MatchState, celebration?: CelebrationType | null) => void;
  onReactionReceived?: (event: ReactionEvent) => void;
  onToast: (msg: string) => void;
}

const PEER_CONFIG = {
  config: {
    iceServers: buildIceServers(),
  },
};

export function useLivePeer({
  localMatch,
  onBecomeHostWithMatch,
  onRemoteMatchUpdate,
  onReactionReceived,
  onToast,
}: UseLivePeerOptions) {
  const [role, setRole] = useState<LiveRole>('none');
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [hostName, setHostName] = useState<string>('Host');
  const [myName, setMyName] = useState<string>(() => loadSavedViewerName() || 'Scorer');
  const [viewers, setViewers] = useState<ViewerInfo[]>([]);
  const [pendingHostOffer, setPendingHostOffer] = useState<{ fromHostName: string } | null>(null);
  const [hostDisconnected, setHostDisconnected] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [reconnectAttempt, setReconnectAttempt] = useState<number>(0);

  const peerRef = useRef<Peer | null>(null);
  const hostConnsRef = useRef<Map<string, DataConnection>>(new Map());
  const hostFastConnsRef = useRef<Map<string, DataConnection>>(new Map());
  const viewerConnRef = useRef<DataConnection | null>(null);
  const viewerFastConnRef = useRef<DataConnection | null>(null);
  const viewersRef = useRef<ViewerInfo[]>([]);
  const latestMatchRef = useRef<MatchState>(localMatch);
  const latestRemoteMatchRef = useRef<MatchState | null>(null);
  const hostNameRef = useRef<string>(hostName);
  const myNameRef = useRef<string>(myName);
  const roleRef = useRef<LiveRole>(role);
  const roomIdRef = useRef<string | null>(roomId);
  const pingMsRef = useRef<number | null>(pingMs);
  const seqRef = useRef<number>(0);
  const reconnectCountRef = useRef<number>(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const manualLeaveRef = useRef<boolean>(false);
  const onReactionRef = useRef(onReactionReceived);
  const joinRoomRef = useRef<(targetRoomId: string, viewerName: string, isRetry?: boolean) => void>(
    () => { }
  );

  useEffect(() => {
    onReactionRef.current = onReactionReceived;
    latestMatchRef.current = localMatch;
    hostNameRef.current = hostName;
    myNameRef.current = myName;
    roleRef.current = role;
    roomIdRef.current = roomId;
    pingMsRef.current = pingMs;
  }, [onReactionReceived, localMatch, hostName, myName, role, roomId, pingMs]);

  const cleanupPeer = useCallback(() => {
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    hostConnsRef.current.forEach((c) => {
      try {
        c.close();
      } catch {
        // ignore
      }
    });
    hostConnsRef.current.clear();
    hostFastConnsRef.current.forEach((c) => {
      try {
        c.close();
      } catch {
        // ignore
      }
    });
    hostFastConnsRef.current.clear();

    [viewerConnRef.current, viewerFastConnRef.current].forEach((c) => {
      if (!c) return;
      try {
        c.close();
      } catch {
        // ignore
      }
    });
    viewerConnRef.current = null;
    viewerFastConnRef.current = null;

    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        // ignore
      }
      peerRef.current = null;
    }
    viewersRef.current = [];
    latestRemoteMatchRef.current = null;
    setViewers([]);
    setPendingHostOffer(null);
    setHostDisconnected(false);
    setPingMs(null);
    setLastSyncedAt(null);
    setErrorDetail(null);
  }, []);

  useEffect(() => {
    return () => {
      cleanupPeer();
    };
  }, [cleanupPeer]);

  // Track browser online/offline state and auto-reconnect host peer
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (roleRef.current === 'host' && peerRef.current?.disconnected) {
        try {
          peerRef.current.reconnect();
        } catch {
          // ignore
        }
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Periodic Ping over unreliable/unordered fast channel
  useEffect(() => {
    if (role !== 'viewer' || status !== 'connected') return;
    const interval = window.setInterval(() => {
      const fast = viewerFastConnRef.current;
      const target = fast?.open ? fast : viewerConnRef.current;
      if (target?.open) {
        target.send({
          type: 'PING',
          ts: Date.now(),
          lastPingMs: pingMsRef.current,
        } satisfies PeerMessage);
      }
    }, 4000);
    return () => window.clearInterval(interval);
  }, [role, status]);

  // Notify host immediately if viewer closes or refreshes the tab
  useEffect(() => {
    const handleUnload = () => {
      if (roleRef.current === 'viewer' && viewerConnRef.current?.open) {
        try {
          viewerConnRef.current.send({ type: 'LEAVE' } satisfies PeerMessage);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, []);

  const broadcastFullState = useCallback(
    (match: MatchState, celebration?: CelebrationType | null) => {
      const payload: PeerMessage = {
        type: 'SYNC_STATE',
        match,
        viewers: viewersRef.current,
        hostName: hostNameRef.current,
        celebration: celebration ?? null,
        sentAt: Date.now(),
      };
      hostConnsRef.current.forEach((conn) => {
        if (conn.open) conn.send(payload);
      });
    },
    []
  );

  const broadcastUpdate = useCallback(
    (
      prevMatch: MatchState | null,
      nextMatch: MatchState,
      celebration?: CelebrationType | null
    ) => {
      if (prevMatch) {
        seqRef.current += 1;
        const delta = buildMatchDelta(prevMatch, nextMatch, seqRef.current);
        if (delta) {
          const payload: PeerMessage = {
            type: 'BALL_DELTA',
            delta,
            celebration: celebration ?? null,
          };
          hostConnsRef.current.forEach((conn) => {
            if (conn.open) conn.send(payload);
          });
          return;
        }
      }
      broadcastFullState(nextMatch, celebration);
    },
    [broadcastFullState]
  );

  const attachHostConnectionListeners = useCallback(
    (peer: Peer, joinRoomFn: (targetRoomId: string, name: string) => void) => {
      peer.on('connection', (conn) => {
        // Fast unreliable channel for PING & REACT
        if (conn.label === 'fast') {
          hostFastConnsRef.current.set(conn.peer, conn);

          conn.on('data', (raw) => {
            const msg = raw as PeerMessage;
            if (!msg || typeof msg !== 'object') return;

            if (msg.type === 'PING') {
              const now = Date.now();
              viewersRef.current = viewersRef.current.map((v) =>
                v.peerId === conn.peer
                  ? {
                    ...v,
                    lastSeenAt: now,
                    pingMs:
                      msg.lastPingMs !== undefined && msg.lastPingMs !== null
                        ? msg.lastPingMs
                        : v.pingMs,
                  }
                  : v
              );
              setViewers([...viewersRef.current]);
              if (conn.open) {
                conn.send({ type: 'PONG', ts: msg.ts } satisfies PeerMessage);
              }
            } else if (msg.type === 'REACT') {
              const event: ReactionEvent = {
                id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                reaction: msg.reaction,
                from: msg.from,
              };
              onReactionRef.current?.(event);
              const broadcastMsg: PeerMessage = { type: 'REACT_BROADCAST', ...event };
              hostFastConnsRef.current.forEach((fc) => {
                if (fc.open && fc.peer !== conn.peer) fc.send(broadcastMsg);
              });
            }
          });

          const cleanupFast = () => {
            hostFastConnsRef.current.delete(conn.peer);
          };
          conn.on('close', cleanupFast);
          conn.on('error', cleanupFast);
          return;
        }

        // Primary reliable channel for score state
        const alreadyJoined = viewersRef.current.some((v) => v.peerId === conn.peer);
        if (!alreadyJoined && viewersRef.current.length >= MAX_VIEWERS) {
          conn.on('open', () => {
            conn.send({ type: 'ROOM_FULL', max: MAX_VIEWERS } satisfies PeerMessage);
            setTimeout(() => {
              try {
                conn.close();
              } catch {
                // ignore
              }
            }, 150);
          });
          onToast(TOAST_MESSAGES.roomFull(MAX_VIEWERS));
          return;
        }

        hostConnsRef.current.set(conn.peer, conn);

        const removeViewer = () => {
          if (hostConnsRef.current.has(conn.peer)) {
            hostConnsRef.current.delete(conn.peer);
            hostFastConnsRef.current.delete(conn.peer);
            const updated = viewersRef.current.filter((v) => v.peerId !== conn.peer);
            viewersRef.current = updated;
            setViewers(updated);
            if (roleRef.current === 'host') {
              broadcastFullState(latestMatchRef.current);
            }
          }
        };

        conn.on('data', (raw) => {
          const msg = raw as PeerMessage;
          if (!msg || typeof msg !== 'object') return;

          if (msg.type === 'JOIN') {
            const cleanName = msg.name?.trim() || 'Viewer';
            const now = Date.now();
            const updated = [
              ...viewersRef.current.filter((v) => v.peerId !== conn.peer),
              { peerId: conn.peer, name: cleanName, joinedAt: now, lastSeenAt: now },
            ];
            viewersRef.current = updated;
            setViewers(updated);
            onToast(TOAST_MESSAGES.viewerJoined(cleanName));
            broadcastFullState(latestMatchRef.current);
          } else if (msg.type === 'LEAVE') {
            removeViewer();
          } else if (msg.type === 'PING') {
            if (conn.open) {
              conn.send({ type: 'PONG', ts: msg.ts } satisfies PeerMessage);
            }
          } else if (msg.type === 'REQUEST_SYNC') {
            viewersRef.current = viewersRef.current.map((v) =>
              v.peerId === conn.peer ? { ...v, lastSeenAt: Date.now() } : v
            );
            setViewers([...viewersRef.current]);
            if (conn.open) {
              conn.send({
                type: 'SYNC_STATE',
                match: latestMatchRef.current,
                viewers: viewersRef.current,
                hostName: hostNameRef.current,
                celebration: null,
                sentAt: Date.now(),
              } satisfies PeerMessage);
            }
          } else if (msg.type === 'REACT') {
            const event: ReactionEvent = {
              id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              reaction: msg.reaction,
              from: msg.from,
            };
            onReactionRef.current?.(event);
            const broadcastMsg: PeerMessage = { type: 'REACT_BROADCAST', ...event };
            hostConnsRef.current.forEach((c) => {
              if (c.open && c.peer !== conn.peer) c.send(broadcastMsg);
            });
          } else if (msg.type === 'HOST_ACCEPT') {
            const newHostName = msg.name?.trim() || 'New Host';
            const newRoomId = conn.peer;
            const transferMsg: PeerMessage = {
              type: 'HOST_TRANSFERRED',
              newRoomId,
              newHostName,
              match: latestMatchRef.current,
            };
            hostConnsRef.current.forEach((c) => {
              if (c.open) c.send(transferMsg);
            });
            onToast(TOAST_MESSAGES.hostTransferred(newHostName));
            setTimeout(() => {
              joinRoomFn(newRoomId, hostNameRef.current);
            }, 250);
          } else if (msg.type === 'HOST_DECLINE') {
            onToast(TOAST_MESSAGES.hostDeclined(msg.name));
          }
        });

        conn.on('close', removeViewer);
        conn.on('error', removeViewer);

        const pc = (conn as unknown as { peerConnection?: RTCPeerConnection }).peerConnection;
        if (pc) {
          pc.addEventListener('iceconnectionstatechange', () => {
            if (
              pc.iceConnectionState === 'disconnected' ||
              pc.iceConnectionState === 'failed' ||
              pc.iceConnectionState === 'closed'
            ) {
              removeViewer();
            }
          });
        }
      });
    },
    [broadcastFullState, onToast]
  );

  const joinRoom = useCallback(
    (targetRoomId: string, viewerName: string, isRetry = false) => {
      const cleanName = viewerName.trim() || 'Viewer';
      saveViewerName(cleanName);
      setMyName(cleanName);
      manualLeaveRef.current = false;
      if (!isRetry) {
        reconnectCountRef.current = 0;
        setReconnectAttempt(0);
      }
      cleanupPeer();

      setRole('viewer');
      setStatus('connecting');
      setErrorDetail(null);
      setRoomId(targetRoomId);

      const peer = new Peer(PEER_CONFIG);
      peerRef.current = peer;

      const scheduleReconnect = () => {
        if (manualLeaveRef.current || roleRef.current !== 'viewer') return;
        if (reconnectCountRef.current >= 4) {
          if (latestRemoteMatchRef.current) {
            setHostDisconnected(true);
          }
          return;
        }
        const nextAttempt = reconnectCountRef.current + 1;
        reconnectCountRef.current = nextAttempt;
        setReconnectAttempt(nextAttempt);
        const delay = Math.min(8000, 1000 * Math.pow(2, nextAttempt - 1));
        reconnectTimerRef.current = window.setTimeout(() => {
          if (!manualLeaveRef.current && roleRef.current === 'viewer') {
            joinRoomRef.current(targetRoomId, cleanName, true);
          }
        }, delay);
      };

      const connectTimer = window.setTimeout(() => {
        if (roleRef.current === 'viewer' && !viewerConnRef.current?.open) {
          setStatus('error');
          setErrorDetail(
            !window.isSecureContext
              ? 'Connection timed out. Mobile browsers block live WebRTC.'
              : 'Connection timed out. Make sure the Host is online or connect both phones to the same Wi-Fi / Mobile Hotspot (some 4G/5G networks block).'
          );
          scheduleReconnect();
        }
      }, 12000);

      peer.on('open', () => {
        // 1. Reliable channel for scores & state
        const conn = peer.connect(targetRoomId, {
          label: 'score',
          reliable: true,
          serialization: 'json',
        });
        viewerConnRef.current = conn;

        // 2. Unreliable / unordered channel for PING & REACT cheers
        const fastConn = peer.connect(targetRoomId, {
          label: 'fast',
          reliable: false,
          serialization: 'json',
        });
        viewerFastConnRef.current = fastConn;

        fastConn.on('data', (raw) => {
          const msg = raw as PeerMessage;
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'PONG') {
            setPingMs(Math.max(1, Date.now() - msg.ts));
          } else if (msg.type === 'REACT_BROADCAST') {
            onReactionRef.current?.({
              id: msg.id,
              reaction: msg.reaction,
              from: msg.from,
            });
          }
        });

        conn.on('open', () => {
          window.clearTimeout(connectTimer);
          reconnectCountRef.current = 0;
          setReconnectAttempt(0);
          setHostDisconnected(false);
          setStatus('connected');
          setErrorDetail(null);
          conn.send({ type: 'JOIN', name: cleanName } satisfies PeerMessage);
          const pingTarget = fastConn.open ? fastConn : conn;
          pingTarget.send({ type: 'PING', ts: Date.now() } satisfies PeerMessage);
        });

        conn.on('data', (raw) => {
          const msg = raw as PeerMessage;
          if (!msg || typeof msg !== 'object') return;

          if (msg.type === 'SYNC_STATE') {
            latestRemoteMatchRef.current = msg.match;
            setViewers(msg.viewers || []);
            setHostName(msg.hostName || 'Host');
            setLastSyncedAt(Date.now());
            onRemoteMatchUpdate(msg.match, msg.celebration);
          } else if (msg.type === 'BALL_DELTA') {
            const base = latestRemoteMatchRef.current;
            const patched = base ? applyMatchDelta(base, msg.delta) : null;
            if (patched) {
              latestRemoteMatchRef.current = patched;
              setLastSyncedAt(Date.now());
              onRemoteMatchUpdate(patched, msg.celebration);
            } else if (conn.open) {
              conn.send({ type: 'REQUEST_SYNC' } satisfies PeerMessage);
            }
          } else if (msg.type === 'PONG') {
            setPingMs(Math.max(1, Date.now() - msg.ts));
          } else if (msg.type === 'REACT_BROADCAST') {
            onReactionRef.current?.({
              id: msg.id,
              reaction: msg.reaction,
              from: msg.from,
            });
          } else if (msg.type === 'HOST_OFFER') {
            setPendingHostOffer({ fromHostName: msg.fromHostName });
          } else if (msg.type === 'ROOM_FULL') {
            window.clearTimeout(connectTimer);
            setStatus('error');
            setErrorDetail(`Room is full (max ${msg.max} viewers allowed for smooth P2P sync).`);
            try {
              conn.close();
            } catch {
              // ignore
            }
          } else if (msg.type === 'HOST_TRANSFERRED') {
            if (msg.newRoomId === peer.id) return;
            onToast(TOAST_MESSAGES.hostChangedReconnecting(msg.newHostName));
            setTimeout(() => {
              joinRoomRef.current(msg.newRoomId, cleanName);
            }, 350);
          }
        });

        conn.on('close', () => {
          window.clearTimeout(connectTimer);
          if (roleRef.current === 'viewer' && !manualLeaveRef.current) {
            setStatus('error');
            setErrorDetail('Connection interrupted. Reconnecting...');
            scheduleReconnect();
          }
        });

        conn.on('error', (err) => {
          window.clearTimeout(connectTimer);
          setStatus('error');
          setErrorDetail(err?.message || 'Data channel error');
          scheduleReconnect();
        });
      });

      peer.on('error', (err) => {
        window.clearTimeout(connectTimer);
        setStatus('error');
        const type = (err as { type?: string })?.type;
        if (type === 'peer-unavailable') {
          setErrorDetail(`Room "${targetRoomId}" was not found. Ask the host to check their Live room.`);
          if (latestRemoteMatchRef.current) {
            setHostDisconnected(true);
          }
        } else if (type === 'network' || type === 'server-error') {
          setErrorDetail('Cannot reach signaling server. Retrying...');
          scheduleReconnect();
        } else {
          setErrorDetail(err?.message || `WebRTC error (${type || 'unknown'})`);
        }
        onToast(TOAST_MESSAGES.LIVE_CONNECT_ERROR);
      });
    },
    [cleanupPeer, onRemoteMatchUpdate, onToast]
  );

  useEffect(() => {
    joinRoomRef.current = joinRoom;
  }, [joinRoom]);

  const startHosting = useCallback(
    (customHostName?: string) => {
      const cleanHost = customHostName?.trim() || myNameRef.current || 'Host';
      saveViewerName(cleanHost);
      setMyName(cleanHost);
      setHostName(cleanHost);
      cleanupPeer();

      const generatedId = `gully-${Math.random().toString(36).slice(2, 8)}`;
      setRole('host');
      setStatus('connecting');
      setErrorDetail(null);
      setRoomId(generatedId);

      const peer = new Peer(generatedId, PEER_CONFIG);
      peerRef.current = peer;

      peer.on('open', (id) => {
        setRoomId(id);
        setStatus('connected');
        onToast(TOAST_MESSAGES.LIVE_STARTED);
      });

      attachHostConnectionListeners(peer, joinRoom);

      peer.on('error', (err) => {
        setStatus('error');
        setErrorDetail(err?.message || 'Live broadcast error');
        onToast(TOAST_MESSAGES.LIVE_ERROR);
      });
    },
    [attachHostConnectionListeners, cleanupPeer, joinRoom, onToast]
  );

  const stopLive = useCallback(() => {
    manualLeaveRef.current = true;
    const activeConn = viewerConnRef.current;
    const activePeer = peerRef.current;

    if (activeConn?.open) {
      try {
        activeConn.send({ type: 'LEAVE' } satisfies PeerMessage);
      } catch {
        // ignore
      }
    }

    roleRef.current = 'none';
    setRole('none');
    setStatus('idle');
    setRoomId(null);
    setReconnectAttempt(0);

    if (activeConn?.open && activePeer) {
      viewerConnRef.current = null;
      peerRef.current = null;
      window.setTimeout(() => {
        try {
          activeConn.close();
        } catch {
          // ignore
        }
        try {
          activePeer.destroy();
        } catch {
          // ignore
        }
      }, 100);
    }

    cleanupPeer();
    onToast(TOAST_MESSAGES.LIVE_ENDED);
  }, [cleanupPeer, onToast]);

  const sendReaction = useCallback((reaction: ReactionKind) => {
    const sender =
      roleRef.current === 'host'
        ? hostNameRef.current || 'Host'
        : myNameRef.current || 'Viewer';
    const event: ReactionEvent = {
      id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      reaction,
      from: sender,
    };
    onReactionRef.current?.(event);

    if (roleRef.current === 'host') {
      const broadcastMsg: PeerMessage = { type: 'REACT_BROADCAST', ...event };
      hostFastConnsRef.current.forEach((fc) => {
        if (fc.open) fc.send(broadcastMsg);
      });
      // Fallback for viewers whose fast channel isn't open
      hostConnsRef.current.forEach((c) => {
        if (c.open && !hostFastConnsRef.current.get(c.peer)?.open) {
          c.send(broadcastMsg);
        }
      });
    } else if (roleRef.current === 'viewer') {
      const fast = viewerFastConnRef.current;
      const target = fast?.open ? fast : viewerConnRef.current;
      if (target?.open) {
        target.send({ type: 'REACT', reaction, from: sender } satisfies PeerMessage);
      }
    }
  }, []);

  const offerHostTransfer = useCallback(
    (viewerPeerId: string) => {
      const conn = hostConnsRef.current.get(viewerPeerId);
      if (!conn || !conn.open) {
        onToast(TOAST_MESSAGES.LIVE_VIEWER_OFFLINE);
        return;
      }
      conn.send({ type: 'HOST_OFFER', fromHostName: hostNameRef.current } satisfies PeerMessage);
      onToast(TOAST_MESSAGES.LIVE_OFFER_SENT);
    },
    [onToast]
  );

  const acceptHostTransfer = useCallback(() => {
    const conn = viewerConnRef.current;
    const peer = peerRef.current;
    if (!conn || !peer) return;

    conn.send({ type: 'HOST_ACCEPT', name: myNameRef.current } satisfies PeerMessage);
    setPendingHostOffer(null);

    const matchToAdopt = latestRemoteMatchRef.current || latestMatchRef.current;
    onBecomeHostWithMatch(matchToAdopt);

    setTimeout(() => {
      try {
        conn.close();
      } catch {
        // ignore
      }
      viewerConnRef.current = null;
      viewerFastConnRef.current = null;
      viewersRef.current = [];
      setViewers([]);
      setRole('host');
      setHostName(myNameRef.current);
      setRoomId(peer.id);
      setStatus('connected');
      attachHostConnectionListeners(peer, joinRoom);
      onToast(TOAST_MESSAGES.LIVE_BECAME_HOST);
    }, 150);
  }, [attachHostConnectionListeners, joinRoom, onBecomeHostWithMatch, onToast]);

  const declineHostTransfer = useCallback(() => {
    const conn = viewerConnRef.current;
    if (conn && conn.open) {
      conn.send({ type: 'HOST_DECLINE', name: myNameRef.current } satisfies PeerMessage);
    }
    setPendingHostOffer(null);
    onToast(TOAST_MESSAGES.LIVE_DECLINED_HOST);
  }, [onToast]);

  const requestSync = useCallback(() => {
    if (roleRef.current !== 'viewer') return;
    if (viewerConnRef.current?.open) {
      viewerConnRef.current.send({ type: 'REQUEST_SYNC' } satisfies PeerMessage);
      const fast = viewerFastConnRef.current;
      const pingTarget = fast?.open ? fast : viewerConnRef.current;
      pingTarget.send({ type: 'PING', ts: Date.now() } satisfies PeerMessage);
      onToast('Refreshing live score...');
    } else if (roomId) {
      joinRoom(roomId, myNameRef.current);
    }
  }, [joinRoom, onToast, roomId]);

  const getShareUrl = useCallback(() => {
    if (!roomId) return '';
    const base = window.location.href.split('#')[0];
    return `${base}#/watch/${roomId}?match=${encodeURIComponent(latestMatchRef.current.id)}`;
  }, [roomId]);

  return {
    role,
    status,
    errorDetail,
    roomId,
    hostName,
    myName,
    viewers,
    pendingHostOffer,
    hostDisconnected,
    isOnline,
    pingMs,
    lastSyncedAt,
    reconnectAttempt,
    dismissHostDisconnected: () => setHostDisconnected(false),
    requestSync,
    sendReaction,
    startHosting,
    joinRoom,
    stopLive,
    broadcastUpdate,
    offerHostTransfer,
    acceptHostTransfer,
    declineHostTransfer,
    getShareUrl,
  };
}
