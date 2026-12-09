export const APP_NAME = 'GULLY CRICKET';
export const APP_TITLE = 'Gully Cricket';
export const APP_TAGLINE = 'Har Ball Ka Hisaab';
export const APP_VERSION = 'v1.2.0';

export const DEFAULT_TEAM_A = 'Mohalla Strikers';
export const DEFAULT_TEAM_B = 'Gully Titans';
export const DEFAULT_OVERS_LIMIT = 6;
export const DEFAULT_WICKETS_LIMIT = 10;
export const DEFAULT_EXTRA_RUNS = 1;

export const LIMITS = {
  TEAM_NAME_MAX: 24,
  PLAYER_NAME_MAX: 20,
  USER_NAME_MAX: 20,
  OVERS_MIN: 1,
  OVERS_MAX: 99,
  WICKETS_MIN: 1,
  WICKETS_MAX: 10,
  EXTRA_RULE_MAX: 5,
  WALL_BONUS_MAX: 4,
} as const;

export const MAX_LIVE_VIEWERS = 5;

export const TOAST_MESSAGES = {
  FOUR: 'FOUR! +4 runs',
  SIX: 'SIXER! +6 runs',
  WICKET: 'Wicket recorded!',
  UNDO: 'Last action undone',
  STRIKE_SWAPPED: 'Strike swapped',
  BATTERS_UPDATED: 'Batters updated',
  OVER_COMPLETE: 'Over complete! Change bowler if needed',
  SECOND_INNINGS: '2nd Innings Chase Started!',
  INNINGS_ENDED: '1st Innings ended',
  SUPER_OVER: 'Super Over Started! (1 Over, 2 Wkts)',
  BALL_UPDATED: 'Ball updated',
  NEW_MATCH: 'New match started!',
  MATCH_RESET: 'Scorecard reset',
  MATCH_LOADED: 'Match loaded',
  MATCH_DELETED: 'Match deleted',
  PLAYER_EXISTS: 'Player already in roster',
  DARK_MODE: 'Dark mode ON',
  LIGHT_MODE: 'Light mode ON',
  SOUND_ON: 'Sound effects ON',
  SOUND_OFF: 'Sound effects OFF',
  WAKE_LOCK_ON: 'Screen will stay awake while scoring',
  WAKE_LOCK_OFF: 'Screen auto-lock restored',
  WAKE_LOCK_UNSUPPORTED: 'Screen Wake Lock not supported on this browser',
  SHARE_SCORECARD_SHARED: 'Shared scorecard!',
  SHARE_SCORECARD_COPIED: 'Match summary copied for WhatsApp!',
  SHARE_SCORECARD_FAILED: 'Could not share/copy automatically',
  SHARE_APP_SHARED: 'App link shared!',
  SHARE_APP_COPIED: 'App link copied to clipboard!',
  SHARE_APP_FAILED: 'Could not share link',
  LIVE_LINK_COPIED: 'Live join link copied!',
  LIVE_LINK_COPY_FAILED: 'Could not copy link',
  LIVE_LINK_SHARED: 'Live link shared!',
  LIVE_STARTED: 'Live broadcast started!',
  LIVE_ENDED: 'Live session ended',
  LIVE_ERROR: 'Live connection error. Try restarting broadcast.',
  LIVE_CONNECT_ERROR: 'Could not connect to room',
  LIVE_DISCONNECTED: 'Host disconnected',
  LIVE_OFFER_SENT: 'Host transfer request sent!',
  LIVE_VIEWER_OFFLINE: 'Viewer is not connected',
  LIVE_BECAME_HOST: 'You are now the Live Scorer!',
  LIVE_DECLINED_HOST: 'Declined host transfer',
  retiredIn: (name: string) => `${name} is in (Retired batter replaced)`,
  bowlerChanged: (name: string, babyOver: boolean) =>
    babyOver ? `Baby over! Bowler: ${name}` : `Bowler: ${name}`,
  wideAdded: (runs: number) => `Wide (+${runs})`,
  noBallAdded: (runs: number, freeHit: boolean) =>
    `No-Ball (+${runs})${freeHit ? ' · Free Hit!' : ''}`,
  extraAdded: (kind: string) => `${kind.toUpperCase()} added`,
  extraRulesSaved: (wide: number, nb: number) => `Saved: Wide +${wide}, No-Ball +${nb}`,
  playerAdded: (name: string) => `Added ${name} to roster`,
  viewerJoined: (name: string) => `${name} joined live`,
  hostTransferred: (name: string) => `Host transferred to ${name}`,
  hostDeclined: (name: string) => `${name} declined host transfer`,
  hostChangedReconnecting: (name: string) => `${name} is now the Host! Reconnecting...`,
  roomFull: (max: number) => `Room full (${max}/${max} viewers)`,
} as const;
