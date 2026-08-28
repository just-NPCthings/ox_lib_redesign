// Lightweight, dependency-free notification chimes.
//
// Sounds are synthesized on the fly with the Web Audio API instead of
// shipping audio files — there's nothing to bundle, host, or fail to load,
// and it plays the same whether this runs in the NUI browser or a plain
// browser tab. A single AudioContext is reused across calls since browsers
// cap how many can exist at once, and playback failures (e.g. autoplay
// restrictions before any user gesture) are swallowed silently since a
// missed chime should never break the notification itself.

type ChimeNote = { freq: number; start: number; duration: number; type?: OscillatorType; gain?: number };

let sharedContext: AudioContext | null = null;

const getContext = (): AudioContext | null => {
  const AudioCtor = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sharedContext) sharedContext = new AudioCtor();
  return sharedContext;
};

const playNotes = (notes: ChimeNote[]) => {
  try {
    const ctx = getContext();
    if (!ctx) return;

    const run = () => {
      const now = ctx.currentTime;
      for (const note of notes) {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = note.type ?? 'sine';
        osc.frequency.value = note.freq;

        const startAt = now + note.start;
        const endAt = startAt + note.duration;
        const peak = note.gain ?? 0.16;

        // Short attack/release envelope so notes click in/out cleanly.
        gainNode.gain.setValueAtTime(0, startAt);
        gainNode.gain.linearRampToValueAtTime(peak, startAt + 0.012);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, endAt);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(endAt + 0.02);
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(run).catch(() => {});
    } else {
      run();
    }
  } catch {
    // Never let a sound failure surface to the user.
  }
};

const CHIMES: Record<'success' | 'error' | 'warning' | 'info', ChimeNote[]> = {
  // Bright two-note ascending chime.
  success: [
    { freq: 987.77, start: 0, duration: 0.11, gain: 0.14 },
    { freq: 1318.51, start: 0.09, duration: 0.16, gain: 0.16 },
  ],
  // Low descending buzz — deliberately duller/lower than the others.
  error: [
    { freq: 415.3, start: 0, duration: 0.13, type: 'triangle', gain: 0.18 },
    { freq: 293.66, start: 0.11, duration: 0.2, type: 'triangle', gain: 0.16 },
  ],
  // Neutral double-blip.
  warning: [
    { freq: 740, start: 0, duration: 0.08, type: 'square', gain: 0.09 },
    { freq: 740, start: 0.12, duration: 0.08, type: 'square', gain: 0.09 },
  ],
  // Single soft ping.
  info: [{ freq: 880, start: 0, duration: 0.14, gain: 0.13 }],
};

export const playNotificationSound = (type?: string) => {
  const chime = CHIMES[(type as keyof typeof CHIMES) in CHIMES ? (type as keyof typeof CHIMES) : 'info'];
  playNotes(chime);
};
