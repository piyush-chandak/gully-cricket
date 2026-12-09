import { MatchState } from '../types/cricket';

const ACTIVE_MATCH_KEY = 'gully_score_active_match_v1';
const MATCH_HISTORY_KEY = 'gully_score_history_v1';
const PLAYER_POOL_KEY = 'gully_score_players_v1';
const SOUND_PREF_KEY = 'gully_score_sound_v1';
const VOICE_PREF_KEY = 'gully_score_voice_v1';
const THEME_PREF_KEY = 'gully_score_theme_v1';

const DEFAULT_PLAYERS = [
  'Virat',
  'Rohit',
  'Surya',
  'Hardik',
  'Bumrah',
  'Jadeja',
  'Gill',
  'Pant',
];

export function loadActiveMatch(): MatchState | null {
  try {
    const raw = localStorage.getItem(ACTIVE_MATCH_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MatchState;
  } catch {
    return null;
  }
}

export function saveActiveMatch(match: MatchState): void {
  try {
    localStorage.setItem(ACTIVE_MATCH_KEY, JSON.stringify(match));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadMatchHistory(): MatchState[] {
  try {
    const raw = localStorage.getItem(MATCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MatchState[]) : [];
  } catch {
    return [];
  }
}

export function saveMatchToHistory(match: MatchState): MatchState[] {
  const existing = loadMatchHistory();
  const filtered = existing.filter((m) => m.id !== match.id);
  const updated = [match, ...filtered].slice(0, 30);
  try {
    localStorage.setItem(MATCH_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore quota errors gracefully
  }
  return updated;
}

export function deleteMatchFromHistory(matchId: string): MatchState[] {
  const existing = loadMatchHistory();
  const updated = existing.filter((m) => m.id !== matchId);
  try {
    localStorage.setItem(MATCH_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore quota errors gracefully
  }
  return updated;
}

export function loadPlayerPool(): string[] {
  try {
    const raw = localStorage.getItem(PLAYER_POOL_KEY);
    if (!raw) return DEFAULT_PLAYERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as string[]) : DEFAULT_PLAYERS;
  } catch {
    return DEFAULT_PLAYERS;
  }
}

export function savePlayerPool(players: string[]): void {
  try {
    localStorage.setItem(PLAYER_POOL_KEY, JSON.stringify(players));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadSoundPref(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundPref(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_PREF_KEY, String(enabled));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadVoicePref(): boolean {
  try {
    return localStorage.getItem(VOICE_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveVoicePref(enabled: boolean): void {
  try {
    localStorage.setItem(VOICE_PREF_KEY, String(enabled));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadThemePref(): 'light' | 'dark' {
  try {
    const raw = localStorage.getItem(THEME_PREF_KEY);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveThemePref(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_PREF_KEY, theme);
  } catch {
    // Ignore quota errors gracefully
  }
}
