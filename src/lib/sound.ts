let ctx: AudioContext | null = null;

// À appeler sur un geste utilisateur (iOS exige un tap pour activer le son)
export function unlockAudio() {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.01);
  } catch {
    /* pas de son disponible */
  }
}

export function beep(freq = 880, dur = 0.12, vol = 0.25) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const tick = () => beep(660, 0.08, 0.18);
export const goBeep = () => {
  beep(1040, 0.35, 0.3);
  navigator.vibrate?.(200);
};
export const doneBeep = () => {
  beep(880, 0.15);
  setTimeout(() => beep(1100, 0.15), 180);
  setTimeout(() => beep(1320, 0.4), 360);
  navigator.vibrate?.([150, 80, 150]);
};
