let ctx: AudioContext | null = null;
let master: AudioNode | null = null;

// Sortie commune : gain élevé + compresseur/limiteur, pour un son le plus fort possible sans saturer
function out(): AudioNode {
  if (master) return master;
  const comp = ctx!.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 6;
  comp.ratio.value = 12;
  comp.attack.value = 0.002;
  comp.release.value = 0.15;
  const boost = ctx!.createGain();
  boost.gain.value = 3;
  // Limiteur doux (tanh) : son très fort sans grésillement
  const clip = ctx!.createWaveShaper();
  const curve = new Float32Array(2048);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = (0.95 * Math.tanh(1.5 * x)) / Math.tanh(1.5);
  }
  clip.curve = curve;
  clip.oversample = '4x';
  comp.connect(boost).connect(clip).connect(ctx!.destination);
  master = comp;
  return master;
}

// iOS (Safari 16.4+) : session audio « ambient » = nos sons se mélangent à la musique
// au lieu de la mettre en pause. À régler AVANT de créer le son.
function mixWithMusic() {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'ambient';
  } catch {
    /* non supporté */
  }
}

// À appeler sur un geste utilisateur (iOS exige un tap pour activer le son)
export function unlockAudio() {
  mixWithMusic();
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

// Relance le moteur audio s'il a été suspendu (app passée en arrière-plan, appel, autre app audio…)
export function ensureAudio() {
  mixWithMusic();
  try {
    if (!ctx || ctx.state === 'closed') {
      ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      master = null;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch {
    /* ignore */
  }
}

if (typeof document !== 'undefined') {
  // Au retour dans l'app, et au moindre tap (iOS exige parfois un geste pour relancer le son)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx) ensureAudio();
  });
  window.addEventListener('pageshow', () => ctx && ensureAudio());
  window.addEventListener('focus', () => ctx && ensureAudio());
  document.addEventListener('touchstart', () => ctx && ensureAudio(), { passive: true });
  document.addEventListener('pointerdown', () => ctx && ensureAudio());
}

export function beep(freq = 880, dur = 0.12, vol = 0.9) {
  if (!ctx) return;
  ensureAudio();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out());
  o.start(t);
  o.stop(t + dur + 0.02);
}

// « Gling » : petite cloche (fondamentale + partiels inharmoniques, longue décroissance)
export function bell(base = 1318, vol = 1) {
  if (!ctx) return;
  ensureAudio();
  const t = ctx.currentTime;
  [[1, 1, 1.6], [2, 0.5, 1.0], [2.76, 0.45, 0.8], [5.4, 0.15, 0.4]].forEach(([mult, amp, dur]) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = 'sine';
    o.frequency.value = base * mult;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol * amp, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out());
    o.start(t);
    o.stop(t + dur + 0.05);
  });
}

export const tick = () => beep(1760, 0.09, 0.9);
// Exercice : double gling aigu · Repos : gling grave · Départ : trois glings montants
export const workBell = () => {
  bell(1568);
  setTimeout(() => bell(1568), 160);
  navigator.vibrate?.(200);
};
export const restBell = () => {
  bell(988, 1);
  navigator.vibrate?.(200);
};
export const startBell = () => {
  bell(1175);
  setTimeout(() => bell(1397), 150);
  setTimeout(() => bell(1760), 300);
};
export const doneBeep = () => {
  bell(1175);
  setTimeout(() => bell(1397), 200);
  setTimeout(() => bell(1760), 400);
  navigator.vibrate?.([150, 80, 150]);
};

// Réglage : voix activée ? (désactivée par défaut, car sur iPhone elle coupe la musique)
const VOICE_KEY = 'voice.v1';
export function voiceEnabled() {
  try {
    return localStorage.getItem(VOICE_KEY) === 'on';
  } catch {
    return false;
  }
}
export function setVoiceEnabled(on: boolean) {
  try {
    localStorage.setItem(VOICE_KEY, on ? 'on' : 'off');
  } catch {
    /* ignore */
  }
}

// ---- Annonces vocales (synthèse vocale du téléphone, en français) ----
let voice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  const all = window.speechSynthesis?.getVoices() ?? [];
  const fr = all.filter((v) => v.lang?.toLowerCase().startsWith('fr'));
  voice = fr.find((v) => /fr[-_]FR/i.test(v.lang) && v.localService) ?? fr.find((v) => /fr[-_]FR/i.test(v.lang)) ?? fr[0] ?? null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export function say(text: string, interrupt = true) {
  if (!voiceEnabled()) return;
  mixWithMusic();
  try {
    const s = window.speechSynthesis;
    if (!s) return;
    if (interrupt) s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    if (voice) u.voice = voice;
    u.rate = 1.05;
    u.volume = 1;
    s.speak(u);
  } catch {
    /* synthèse vocale indisponible */
  }
}

// iOS n'autorise la voix qu'après un premier tap : on « amorce » avec une phrase muette
export function unlockVoice() {
  if (!voiceEnabled()) return;
  mixWithMusic();
  try {
    const s = window.speechSynthesis;
    if (!s) return;
    pickVoice();
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    s.speak(u);
  } catch {
    /* ignore */
  }
}
