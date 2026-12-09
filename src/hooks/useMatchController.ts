import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BallKind,
  CelebrationType,
  DismissalType,
  MatchConfig,
  MatchState,
} from '../types/cricket';
import {
  changeBowler,
  createMatch,
  editBallInInnings,
  endFirstInningsManually,
  getCurrentInnings,
  retireBatter,
  scoreDelivery,
  scoreWicket,
  startSecondInnings,
  startSuperOver,
  swapStrike,
  updateBatterNames,
  updateExtraRules,
} from '../utils/cricketEngine';
import {
  deleteMatchFromHistory,
  loadActiveMatch,
  loadMatchHistory,
  loadPlayerPool,
  loadSoundPref,
  loadThemePref,
  loadVoicePref,
  saveActiveMatch,
  saveMatchToHistory,
  savePlayerPool,
  saveSoundPref,
  saveThemePref,
  saveVoicePref,
} from '../utils/storage';
import { buildMatchSummaryText } from '../utils/shareSummary';
import { generateAndSharePoster } from '../utils/matchPoster';
import { ToastData, ToastVariant } from '../components/ui';
import {
  isWakeLockSupported,
  playSoundEffect,
  shareMatchText,
  speakAnnouncement,
  triggerHaptic,
} from '../utils/browserEffects';

export function useMatchController(
  onMatchSync?: (
    prevMatch: MatchState | null,
    nextMatch: MatchState,
    celebration?: CelebrationType | null
  ) => void
) {
  const [match, setMatch] = useState<MatchState>(() => loadActiveMatch() || createMatch());
  const [history, setHistory] = useState<MatchState[]>(() => loadMatchHistory());
  const [playerPool, setPlayerPool] = useState<string[]>(() => loadPlayerPool());
  const [undoStack, setUndoStack] = useState<MatchState[]>([]);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [celebration, setCelebration] = useState<CelebrationType | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundPref());
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => loadVoicePref());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePref());
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);

  // Confirm Alert Modal state
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // Modal states
  const [showNewMatch, setShowNewMatch] = useState(false);
  const [showToss, setShowToss] = useState(false);
  const [pendingMatchConfig, setPendingMatchConfig] = useState<Partial<MatchConfig> | null>(null);
  const [showEditBatters, setShowEditBatters] = useState(false);
  const [showChangeBowler, setShowChangeBowler] = useState(false);
  const [showWicket, setShowWicket] = useState(false);
  const [showExtra, setShowExtra] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const celebTimerRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const syncRef = useRef(onMatchSync);
  const matchRef = useRef(match);

  useEffect(() => {
    syncRef.current = onMatchSync;
    matchRef.current = match;
  }, [onMatchSync, match]);

  const showToast = useCallback((msg: string, variant: ToastVariant = 'default') => {
    setToast({ message: msg, variant });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1900);
  }, []);

  const triggerCelebration = useCallback(
    (type: CelebrationType) => {
      setCelebration(type);
      triggerHaptic(type);
      playSoundEffect(type, soundEnabled);
      if (celebTimerRef.current) window.clearTimeout(celebTimerRef.current);
      celebTimerRef.current = window.setTimeout(
        () => setCelebration(null),
        type === 'win' ? 2800 : 1200
      );
    },
    [soundEnabled]
  );

  const persistMatch = useCallback((next: MatchState) => {
    saveActiveMatch(next);
    const totalBalls = next.innings.reduce((sum, inn) => sum + inn.balls.length, 0);
    if (totalBalls > 0) {
      setHistory(saveMatchToHistory(next));
    }
  }, []);

  // Persist player pool
  useEffect(() => {
    savePlayerPool(playerPool);
  }, [playerPool]);

  // Apply & persist theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveThemePref(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      showToast(next === 'dark' ? 'Dark mode ON' : 'Light mode ON');
      return next;
    });
  }, [showToast]);

  // Release wake lock on unmount
  useEffect(() => {
    return () => {
      wakeLockRef.current?.release().catch(() => { });
    };
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      saveSoundPref(next);
      showToast(next ? 'Sound effects ON' : 'Sound effects OFF');
      return next;
    });
  }, [showToast]);

  const toggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      saveVoicePref(next);
      showToast(next ? 'Voice announcer ON' : 'Voice announcer OFF');
      if (next) speakAnnouncement('Voice announcer enabled', true);
      return next;
    });
  }, [showToast]);

  const toggleWakeLock = useCallback(async () => {
    if (!isWakeLockSupported()) {
      showToast('Screen Wake Lock not supported on this browser');
      return;
    }
    try {
      if (wakeLockActive && wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
        setWakeLockActive(false);
        showToast('Screen auto-lock restored');
      } else {
        const sentinel = await navigator.wakeLock.request('screen');
        wakeLockRef.current = sentinel;
        sentinel.addEventListener('release', () => setWakeLockActive(false));
        setWakeLockActive(true);
        showToast('Screen will stay awake while scoring');
      }
    } catch {
      showToast('Could not enable Wake Lock');
    }
  }, [wakeLockActive, showToast]);

  const applyMutation = useCallback(
    (
      updater: (prev: MatchState) => MatchState,
      immediateCelebration: CelebrationType | null = null
    ) => {
      const prev = matchRef.current;
      const next = updater(prev);
      let celebToSync = immediateCelebration;
      if (prev.status !== 'completed' && next.status === 'completed') {
        celebToSync = next.resultText === 'Match Tied!' ? 'tie' : 'win';
      }
      matchRef.current = next;
      setUndoStack((stack) => [...stack.slice(-49), prev]);
      setMatch(next);
      persistMatch(next);
      syncRef.current?.(prev, next, celebToSync);
    },
    [persistMatch]
  );

  const checkWinOrOver = useCallback(
    (next: MatchState, wasAlreadyCompleted: boolean) => {
      if (!wasAlreadyCompleted && next.status === 'completed') {
        triggerCelebration(next.resultText === 'Match Tied!' ? 'tie' : 'win');
        speakAnnouncement(next.resultText || 'Match completed', voiceEnabled);
        return;
      }
      const nextInn = getCurrentInnings(next);
      if (next.status === 'live' && nextInn.legalBalls > 0 && nextInn.legalBalls % 6 === 0) {
        showToast('Over complete! Change bowler if needed');
        speakAnnouncement(
          `End of over. ${nextInn.runs} for ${nextInn.wickets}`,
          voiceEnabled
        );
      }
    },
    [showToast, triggerCelebration, voiceEnabled]
  );

  const handleScoreRun = useCallback(
    (runs: number) => {
      let celeb: CelebrationType | null = null;
      if (runs === 4) {
        celeb = 'four';
        triggerCelebration('four');
        showToast('FOUR! +4 runs', 'four');
        speakAnnouncement('Four runs!', voiceEnabled);
      } else if (runs === 6) {
        celeb = 'six';
        triggerCelebration('six');
        showToast('SIXER! +6 runs', 'six');
        speakAnnouncement('Six runs!', voiceEnabled);
      } else {
        triggerHaptic('tap');
        playSoundEffect('tap', soundEnabled);
      }

      applyMutation((prev) => {
        const next = scoreDelivery(prev, { kind: 'run', runs });
        checkWinOrOver(next, prev.status === 'completed');
        return next;
      }, celeb);
    },
    [applyMutation, checkWinOrOver, showToast, soundEnabled, triggerCelebration, voiceEnabled]
  );

  const handleQuickWide = useCallback(() => {
    const wRuns = match.config.wideRuns ?? 1;
    triggerHaptic('tap');
    playSoundEffect('tap', soundEnabled);
    applyMutation((prev) => {
      const next = scoreDelivery(prev, { kind: 'wide', extraRuns: wRuns, runs: 0 });
      checkWinOrOver(next, prev.status === 'completed');
      return next;
    });
    showToast(`Wide (+${wRuns})`);
  }, [applyMutation, checkWinOrOver, match.config.wideRuns, showToast, soundEnabled]);

  const handleQuickNoBall = useCallback(() => {
    const nbRuns = match.config.noBallRuns ?? 1;
    triggerHaptic('tap');
    playSoundEffect('tap', soundEnabled);
    applyMutation((prev) => {
      const next = scoreDelivery(prev, { kind: 'nb', extraRuns: nbRuns, runs: 0 });
      checkWinOrOver(next, prev.status === 'completed');
      return next;
    });
    showToast(`No Ball (+${nbRuns})` + (match.config.freeHitOnNoBall ? ' · Free Hit!' : ''));
  }, [
    applyMutation,
    checkWinOrOver,
    match.config.freeHitOnNoBall,
    match.config.noBallRuns,
    showToast,
    soundEnabled,
  ]);

  const handleCustomExtra = useCallback(
    (kind: 'wide' | 'nb' | 'bye' | 'lb', extraRuns: number, batRuns: number) => {
      let celeb: CelebrationType | null = null;
      if (batRuns === 4) {
        celeb = 'four';
        triggerCelebration('four');
      } else if (batRuns === 6) {
        celeb = 'six';
        triggerCelebration('six');
      } else {
        triggerHaptic('tap');
        playSoundEffect('tap', soundEnabled);
      }
      applyMutation((prev) => {
        const next = scoreDelivery(prev, { kind, extraRuns, runs: batRuns });
        checkWinOrOver(next, prev.status === 'completed');
        return next;
      }, celeb);
      showToast(`${kind.toUpperCase()} added`);
    },
    [applyMutation, checkWinOrOver, showToast, soundEnabled, triggerCelebration]
  );

  const handleWicket = useCallback(
    (payload: {
      outSlot: 'striker' | 'nonStriker';
      how: DismissalType;
      nextBatter: string;
      runsCompleted: number;
    }) => {
      triggerCelebration('wicket');
      applyMutation((prev) => {
        const next = scoreWicket(prev, payload);
        if (prev.status !== 'completed' && next.status === 'completed') {
          setTimeout(
            () => triggerCelebration(next.resultText === 'Match Tied!' ? 'tie' : 'win'),
            750
          );
        }
        return next;
      }, 'wicket');
      showToast('Wicket recorded!', 'wicket');
      speakAnnouncement('Wicket!', voiceEnabled);
    },
    [applyMutation, showToast, triggerCelebration, voiceEnabled]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, -1));
    matchRef.current = prev;
    setMatch(prev);
    persistMatch(prev);
    syncRef.current?.(null, prev, null);
    showToast('Last action undone');
  }, [persistMatch, showToast, undoStack]);

  const handleSwapStrike = useCallback(() => {
    applyMutation(swapStrike);
    showToast('Strike swapped');
  }, [applyMutation, showToast]);

  const handleEditBatters = useCallback(
    (s: string, n: string | null) => {
      applyMutation((prev) => updateBatterNames(prev, s, n));
      showToast('Batters updated');
    },
    [applyMutation, showToast]
  );

  const handleRetireBatter = useCallback(
    (slot: 'striker' | 'nonStriker', nextBatter: string) => {
      applyMutation((prev) => retireBatter(prev, slot, nextBatter));
      showToast(`${nextBatter} is in (Retired batter replaced)`);
    },
    [applyMutation, showToast]
  );

  const handleChangeBowler = useCallback(
    (b: string, babyOver = false) => {
      applyMutation((prev) => changeBowler(prev, b, { babyOver }));
      showToast(babyOver ? `Baby over! Bowler: ${b}` : `Bowler: ${b}`);
    },
    [applyMutation, showToast]
  );

  const handleUpdateExtraRules = useCallback(
    (wideRuns: number, noBallRuns: number) => {
      applyMutation((prev) => updateExtraRules(prev, wideRuns, noBallRuns));
      showToast(`Saved: Wide +${wideRuns}, No Ball +${noBallRuns}`);
    },
    [applyMutation, showToast]
  );

  const handleShareWebsite = useCallback(async () => {
    const url = window.location.href.split('#')[0];
    const text = `Score your gully cricket matches live with GULLY CRICKET!\n${url}`;
    const res = await shareMatchText('GULLY CRICKET — Live Scorecard', text);
    if (res === 'shared') showToast('App link shared!');
    else if (res === 'copied') showToast('App link copied to clipboard!');
    else showToast('Could not share link');
  }, [showToast]);

  const handleStartSecondInnings = useCallback(() => {
    applyMutation(startSecondInnings);
    showToast('2nd Innings Chase Started!');
  }, [applyMutation, showToast]);

  const handleEndInnings = useCallback(() => {
    applyMutation(endFirstInningsManually);
    showToast('1st Innings ended');
  }, [applyMutation, showToast]);

  const handleStartSuperOver = useCallback(() => {
    setUndoStack([]);
    triggerCelebration('super_over');
    const next = startSuperOver(matchRef.current);
    matchRef.current = next;
    setMatch(next);
    persistMatch(next);
    syncRef.current?.(null, next, 'super_over');
    showToast('Super Over Started! (1 Over, 2 Wkts)');
  }, [persistMatch, showToast, triggerCelebration]);

  const handleEditBall = useCallback(
    (ballId: string, updated: { kind: Exclude<BallKind, 'wicket'>; runs: number; extraRuns: number }) => {
      applyMutation((prev) => editBallInInnings(prev, ballId, updated));
      showToast('Ball updated');
    },
    [applyMutation, showToast]
  );

  const handleCreateMatch = useCallback(
    (config: Partial<MatchConfig>) => {
      setUndoStack([]);
      const next = createMatch(config);
      matchRef.current = next;
      setMatch(next);
      persistMatch(next);
      showToast('New match started!');
    },
    [persistMatch, showToast]
  );

  const handleResetQuick = useCallback(
    (onAfterReset?: () => void) => {
      setConfirmState({
        title: 'Reset Scorecard?',
        message: 'This will clear the current match balls and start fresh with the same teams.',
        confirmLabel: 'Yes, Reset',
        onConfirm: () => {
          setUndoStack([]);
          const next = createMatch(matchRef.current.config);
          matchRef.current = next;
          setMatch(next);
          persistMatch(next);
          showToast('Scorecard reset');
          onAfterReset?.();
        },
      });
    },
    [persistMatch, showToast]
  );

  const handleShareSummary = useCallback(async () => {
    const text = buildMatchSummaryText(match);
    const res = await shareMatchText(`${match.config.teamA} vs ${match.config.teamB}`, text);
    if (res === 'shared') showToast('Shared scorecard!');
    else if (res === 'copied') showToast('Match summary copied for WhatsApp!');
    else showToast('Could not share/copy automatically');
  }, [match, showToast]);

  const handleSharePoster = useCallback(
    async (targetMatch?: MatchState) => {
      try {
        const res = await generateAndSharePoster(targetMatch ?? matchRef.current);
        showToast(res === 'shared' ? 'Poster shared!' : 'Poster downloaded!');
      } catch {
        showToast('Could not create poster');
      }
    },
    [showToast]
  );

  const handleLoadMatch = useCallback(
    (m: MatchState) => {
      setUndoStack([]);
      matchRef.current = m;
      setMatch(m);
      persistMatch(m);
      showToast('Match loaded');
    },
    [persistMatch, showToast]
  );

  const adoptRemoteMatch = useCallback((m: MatchState) => {
    setUndoStack([]);
    setMatch(m);
  }, []);

  const handleDeleteMatch = useCallback(
    (id: string) => {
      setConfirmState({
        title: 'Delete Saved Match?',
        message: 'This match will be permanently removed from your saved history.',
        confirmLabel: 'Delete',
        onConfirm: () => {
          setHistory(deleteMatchFromHistory(id));
          showToast('Match deleted');
        },
      });
    },
    [showToast]
  );

  const addPlayerToPool = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return false;
      if (playerPool.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
        showToast('Player already in roster');
        return false;
      }
      setPlayerPool((prev) => [...prev, trimmed]);
      showToast(`Added ${trimmed} to roster`);
      return true;
    },
    [playerPool, showToast]
  );

  const removePlayerFromPool = useCallback((name: string) => {
    setPlayerPool((prev) => prev.filter((p) => p !== name));
  }, []);

  return {
    match,
    currentInnings: getCurrentInnings(match),
    history,
    playerPool,
    undoStack,
    toast,
    celebration,
    soundEnabled,
    voiceEnabled,
    theme,
    wakeLockActive,
    confirmState,
    closeConfirm: () => setConfirmState(null),
    showToast,
    triggerCelebration,
    playTossSound: () => playSoundEffect('toss', soundEnabled),
    modals: {
      showNewMatch,
      setShowNewMatch,
      showToss,
      setShowToss,
      pendingMatchConfig,
      setPendingMatchConfig,
      showEditBatters,
      setShowEditBatters,
      showChangeBowler,
      setShowChangeBowler,
      showWicket,
      setShowWicket,
      showExtra,
      setShowExtra,
    },
    actions: {
      handleScoreRun,
      handleQuickWide,
      handleQuickNoBall,
      handleCustomExtra,
      handleWicket,
      handleUndo,
      handleSwapStrike,
      handleEditBatters,
      handleRetireBatter,
      handleChangeBowler,
      handleUpdateExtraRules,
      handleStartSecondInnings,
      handleEndInnings,
      handleStartSuperOver,
      handleEditBall,
      handleCreateMatch,
      handleResetQuick,
      handleShareSummary,
      handleShareWebsite,
      handleSharePoster,
      handleLoadMatch,
      adoptRemoteMatch,
      handleDeleteMatch,
      addPlayerToPool,
      removePlayerFromPool,
      toggleSound,
      toggleVoice,
      toggleTheme,
      toggleWakeLock,
    },
  };
}
