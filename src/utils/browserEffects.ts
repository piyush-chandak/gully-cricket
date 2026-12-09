import { CelebrationType } from '../types/cricket';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'square',
  delay = 0,
  volume = 0.08
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

export function triggerHaptic(event: CelebrationType | 'tap'): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    if (event === 'wicket') {
      navigator.vibrate([140, 60, 200]);
    } else if (event === 'six') {
      navigator.vibrate([60, 40, 90]);
    } else if (event === 'four') {
      navigator.vibrate(45);
    } else if (event === 'win' || event === 'super_over') {
      navigator.vibrate([90, 50, 90, 50, 220]);
    } else if (event === 'tie') {
      navigator.vibrate([80, 60, 80]);
    } else {
      navigator.vibrate(15);
    }
  } catch {
    // Ignore unsupported vibration errors
  }
}

export function playSoundEffect(event: CelebrationType | 'toss' | 'tap', enabled: boolean): void {
  if (!enabled) return;
  try {
    if (event === 'four') {
      playTone(523.25, 0.1, 'triangle', 0, 0.1);
      playTone(659.25, 0.14, 'triangle', 0.08, 0.1);
    } else if (event === 'six') {
      playTone(523.25, 0.09, 'square', 0, 0.07);
      playTone(659.25, 0.09, 'square', 0.08, 0.07);
      playTone(783.99, 0.12, 'square', 0.16, 0.08);
      playTone(1046.5, 0.2, 'triangle', 0.24, 0.1);
    } else if (event === 'wicket') {
      // NES Super Mario Bros death jingle: quick hit chirp + bouncy descending notes
      const notes: Array<[number, number, number]> = [
        // Initial hit slide
        [523.25, 0.03, 0.0], // C5
        [587.33, 0.03, 0.03], // D5
        [659.25, 0.04, 0.06], // E5
        // Iconic descending melody after short pause
        [493.88, 0.09, 0.22], // B4
        [698.46, 0.11, 0.33], // F5
        [698.46, 0.08, 0.52], // F5
        [659.25, 0.08, 0.62], // E5
        [587.33, 0.08, 0.72], // D5
        [523.25, 0.1, 0.82], // C5
        [329.63, 0.09, 0.94], // E4
        [261.63, 0.22, 1.04], // C4
      ];
      notes.forEach(([freq, dur, delay]) => {
        playTone(freq, dur, 'square', delay, 0.075);
      });
    } else if (event === 'win' || event === 'super_over') {
      playTone(523.25, 0.1, 'triangle', 0, 0.1);
      playTone(659.25, 0.1, 'triangle', 0.1, 0.1);
      playTone(783.99, 0.1, 'triangle', 0.2, 0.1);
      playTone(1046.5, 0.3, 'triangle', 0.3, 0.12);
    } else if (event === 'tie') {
      playTone(440, 0.12, 'triangle', 0, 0.09);
      playTone(554.37, 0.18, 'triangle', 0.12, 0.09);
    } else if (event === 'toss') {
      playTone(880, 0.06, 'sine', 0, 0.07);
      playTone(1174, 0.08, 'sine', 0.07, 0.07);
    } else {
      playTone(420, 0.04, 'sine', 0, 0.04);
    }
  } catch {
    // Ignore audio context errors
  }
}

export function playReactionSound(
  reaction: 'clap' | 'fire' | 'six' | 'wicket',
  enabled: boolean
): void {
  if (!enabled) return;
  try {
    if (reaction === 'clap') {
      playTone(920, 0.045, 'triangle', 0, 0.08);
      playTone(1180, 0.05, 'triangle', 0.07, 0.08);
      playTone(980, 0.06, 'triangle', 0.14, 0.07);
    } else if (reaction === 'fire') {
      playTone(440, 0.07, 'triangle', 0, 0.07);
      playTone(554.37, 0.07, 'triangle', 0.06, 0.08);
      playTone(659.25, 0.12, 'triangle', 0.12, 0.09);
    } else if (reaction === 'six') {
      playTone(523.25, 0.08, 'square', 0, 0.06);
      playTone(783.99, 0.08, 'square', 0.07, 0.07);
      playTone(1046.5, 0.16, 'triangle', 0.14, 0.09);
    } else if (reaction === 'wicket') {
      playTone(659.25, 0.08, 'sawtooth', 0, 0.05);
      playTone(830.61, 0.08, 'sawtooth', 0.07, 0.05);
      playTone(987.77, 0.16, 'triangle', 0.14, 0.08);
    }
  } catch {
    // Ignore audio context errors
  }
}

export async function shareMatchText(title: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return 'failed';
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakAnnouncement(text: string, enabled: boolean): void {
  if (!enabled || !isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.05;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors
  }
}

export function isWakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}
