import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { APP_TITLE, TOAST_MESSAGES } from '../constants/appConstants';
import { useMatchController } from '../hooks/useMatchController';
import { ReactionEvent, useLivePeer } from '../hooks/useLivePeer';
import { FloatingReaction } from '../components/match/ReactionOverlay';
import { CelebrationType, MatchState } from '../types/cricket';
import { buildMatchSummaryText } from '../utils/shareSummary';
import { playReactionSound, shareMatchText, triggerHaptic } from '../utils/browserEffects';

interface MatchContextValue {
  controller: ReturnType<typeof useMatchController>;
  livePeer: ReturnType<typeof useLivePeer>;
  remoteMatch: MatchState | null;
  setRemoteMatch: React.Dispatch<React.SetStateAction<MatchState | null>>;
  showLiveShare: boolean;
  setShowLiveShare: React.Dispatch<React.SetStateAction<boolean>>;
  reactions: FloatingReaction[];
  copyLiveLink: () => Promise<void>;
  shareLiveLink: () => Promise<void>;
  copyRemoteSummary: (m: MatchState) => Promise<void>;
}

const MatchContext = createContext<MatchContextValue | null>(null);

export const MatchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const broadcastRef = useRef<
    (prev: MatchState | null, next: MatchState, c?: CelebrationType | null) => void
  >(() => {});

  const controller = useMatchController((prevMatch, nextMatch, celebration) => {
    broadcastRef.current(prevMatch, nextMatch, celebration);
  });

  const [showLiveShare, setShowLiveShare] = useState(false);
  const [remoteMatch, setRemoteMatch] = useState<MatchState | null>(null);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);

  const handleRemoteUpdate = useCallback(
    (incoming: MatchState, celeb?: CelebrationType | null) => {
      setRemoteMatch(incoming);
      if (celeb) {
        controller.triggerCelebration(celeb);
      }
    },
    [controller]
  );

  const handleBecomeHost = useCallback(
    (adoptedMatch: MatchState) => {
      controller.actions.adoptRemoteMatch(adoptedMatch);
      setRemoteMatch(null);
    },
    [controller.actions]
  );

  const handleReactionReceived = useCallback(
    (event: ReactionEvent) => {
      playReactionSound(event.reaction, controller.soundEnabled);
      triggerHaptic('tap');

      const baseLeft = 22 + Math.random() * 56;
      const sway = (Math.random() > 0.5 ? 1 : -1) * (12 + Math.random() * 18);

      const batch: FloatingReaction[] = [
        {
          id: event.id,
          reaction: event.reaction,
          from: event.from,
          leftPct: baseLeft,
          swayPx: sway,
        },
        {
          id: `${event.id}_m1`,
          reaction: event.reaction,
          from: event.from,
          leftPct: Math.max(10, baseLeft - 14),
          swayPx: -sway,
          isMini: true,
        },
        {
          id: `${event.id}_m2`,
          reaction: event.reaction,
          from: event.from,
          leftPct: Math.min(90, baseLeft + 14),
          swayPx: sway * 0.8,
          isMini: true,
        },
      ];

      setReactions((prev) => [...prev.slice(-18), ...batch]);
      window.setTimeout(() => {
        const ids = new Set(batch.map((b) => b.id));
        setReactions((prev) => prev.filter((r) => !ids.has(r.id)));
      }, 2400);
    },
    [controller.soundEnabled]
  );

  const livePeer = useLivePeer({
    localMatch: controller.match,
    onBecomeHostWithMatch: handleBecomeHost,
    onRemoteMatchUpdate: handleRemoteUpdate,
    onReactionReceived: handleReactionReceived,
    onToast: controller.showToast,
  });

  useEffect(() => {
    broadcastRef.current = (prevMatch, nextMatch, celebration) => {
      if (livePeer.role === 'host' && livePeer.status === 'connected') {
        livePeer.broadcastUpdate(prevMatch, nextMatch, celebration);
      }
    };
  }, [livePeer]);

  const copyLiveLink = useCallback(async () => {
    const url = livePeer.getShareUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      controller.showToast(TOAST_MESSAGES.LIVE_LINK_COPIED);
    } catch {
      controller.showToast(TOAST_MESSAGES.LIVE_LINK_COPY_FAILED);
    }
  }, [controller, livePeer]);

  const shareLiveLink = useCallback(async () => {
    const url = livePeer.getShareUrl();
    if (!url) return;
    const { teamA, teamB } = controller.match.config;
    const text = `Watch ${teamA} vs ${teamB} LIVE on ${APP_TITLE}!\n${url}`;
    const res = await shareMatchText(`Watch Live ${APP_TITLE}`, text);
    if (res === 'shared') controller.showToast(TOAST_MESSAGES.LIVE_LINK_SHARED);
    else if (res === 'copied') controller.showToast(TOAST_MESSAGES.LIVE_LINK_COPIED);
  }, [controller, livePeer]);

  const copyRemoteSummary = useCallback(
    async (m: MatchState) => {
      const text = buildMatchSummaryText(m);
      const res = await shareMatchText(`${m.config.teamA} vs ${m.config.teamB}`, text);
      if (res === 'shared') controller.showToast(TOAST_MESSAGES.SHARE_SCORECARD_SHARED);
      else if (res === 'copied') controller.showToast(TOAST_MESSAGES.SHARE_SCORECARD_COPIED);
    },
    [controller]
  );

  return (
    <MatchContext.Provider
      value={{
        controller,
        livePeer,
        remoteMatch,
        setRemoteMatch,
        showLiveShare,
        setShowLiveShare,
        reactions,
        copyLiveLink,
        shareLiveLink,
        copyRemoteSummary,
      }}
    >
      {children}
    </MatchContext.Provider>
  );
};

export function useMatch(): MatchContextValue {
  const ctx = useContext(MatchContext);
  if (!ctx) {
    throw new Error('useMatch must be used inside <MatchProvider>');
  }
  return ctx;
}
