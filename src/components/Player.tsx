import { useEffect, useMemo, useRef, useState } from 'react';
import { type Circuit, buildTimeline, fmt } from '../lib/types';
import { doneBeep, restBell, say, startBell, tick, workBell } from '../lib/sound';

type Props = { circuit: Circuit; onExit: () => void };

const R = 140;
const C = 2 * Math.PI * R;

export default function Player({ circuit, onExit }: Props) {
  const segs = useMemo(() => buildTimeline(circuit), [circuit]);
  const [idx, setIdx] = useState(0);
  const [running, setRunning] = useState(true);
  const [remaining, setRemaining] = useState(segs[0]?.duration ?? 0);
  const [done, setDone] = useState(false);
  const endAt = useRef(performance.now() + (segs[0]?.duration ?? 0) * 1000);
  const lastWhole = useRef<number | null>(null);
  const idxRef = useRef(0);
  const wake = useRef<WakeLockSentinel | null>(null);

  // Sans préparation, la séance démarre directement sur un exercice
  useEffect(() => {
    if (segs[0]?.type === 'work') {
      startBell();
      say("C'est parti");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Écran maintenu allumé pendant la séance
  useEffect(() => {
    const req = async () => {
      try {
        wake.current = await navigator.wakeLock?.request('screen');
      } catch {
        /* non supporté */
      }
    };
    if (running && !done) req();
    const onVis = () => document.visibilityState === 'visible' && running && !done && req();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      wake.current?.release().catch(() => {});
      wake.current = null;
    };
  }, [running, done]);

  const goTo = (i: number, carry = 0) => {
    if (i >= segs.length) {
      setDone(true);
      setRunning(false);
      setRemaining(0);
      doneBeep();
      setTimeout(() => say('Entraînement terminé'), 700);
      return;
    }
    // Annonce vocale à chaque changement de phase
    const prevType = segs[idxRef.current]?.type;
    const t = segs[i].type;
    const firstWork = segs.findIndex((s) => s.type === 'work');
    const announce = (txt: string) => setTimeout(() => say(txt), 250); // après le « gling »
    const isStart = i === firstWork && prevType !== 'work' && idxRef.current <= firstWork;
    if (t === 'work') {
      if (isStart) startBell();
      else workBell();
      announce(isStart ? "C'est parti" : 'Exercice');
    } else if (t === 'rest' || t === 'roundRest') {
      restBell();
      if (prevType !== t) announce('Repos');
    }
    idxRef.current = i;
    setIdx(i);
    const d = segs[i].duration - carry;
    endAt.current = performance.now() + d * 1000;
    lastWhole.current = null;
    setRemaining(d);
  };

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => {
      const left = (endAt.current - performance.now()) / 1000;
      if (left <= 0) {
        // Rattrape les phases écoulées pendant que l'app était en arrière-plan
        let i = idxRef.current + 1;
        let over = -left;
        while (i < segs.length && over >= segs[i].duration) {
          over -= segs[i].duration;
          i++;
        }
        goTo(i, Math.min(over, segs[i]?.duration ?? 0));
      } else {
        const whole = Math.ceil(left);
        if (whole <= 3 && whole !== lastWhole.current) {
          // Décompte vocal 3, 2, 1 (seulement si la phase dure plus de 4 s)
          if (lastWhole.current !== null || left > 2.9) {
            tick();
            if (segs[idxRef.current].duration > 4) say(String(whole));
          }
          lastWhole.current = whole;
        }
        setRemaining(left);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const toggle = () => {
    if (done) return;
    if (running) setRunning(false);
    else {
      endAt.current = performance.now() + remaining * 1000;
      setRunning(true);
    }
  };

  const jump = (d: number) => {
    const target = idx + d;
    if (target < 0) return goTo(0);
    goTo(target);
    if (!running) endAt.current = performance.now() + (segs[target]?.duration ?? 0) * 1000;
  };

  if (!segs.length) {
    return (
      <div className="screen grid place-items-center text-center">
        <div>
          <p className="text-muted">Ajoute au moins un exercice.</p>
          <button className="btn-ghost mt-6" onClick={onExit}>Retour</button>
        </div>
      </div>
    );
  }

  const seg = segs[idx];
  const isWork = seg.type === 'work';
  const progress = done ? 1 : 1 - remaining / seg.duration;
  const elapsedTotal = segs.slice(0, idx).reduce((a, s) => a + s.duration, 0) + (seg.duration - remaining);
  const total = segs.reduce((a, s) => a + s.duration, 0);
  const workIdx = segs.slice(0, idx + 1).filter((s) => s.type === 'work').length;
  const workCount = segs.filter((s) => s.type === 'work').length;

  return (
    <div className={`screen flex flex-col ${isWork ? 'phase-work' : 'phase-rest'}`}>
      <nav className="flex items-center justify-between pt-4">
        <button className="text-muted" onClick={onExit}>Terminer</button>
        <span className="eyebrow">{circuit.name}</span>
        <span className="text-muted tabular-nums text-[13px] w-[60px] text-right">{fmt(total - elapsedTotal)}</span>
      </nav>

      {/* barre de progression globale */}
      <div className="h-[2px] bg-line rounded-full mt-4 overflow-hidden">
        <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${(elapsedTotal / total) * 100}%` }} />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center">
        {done ? (
          <div className="text-center">
            <p className="eyebrow">Séance terminée</p>
            <p className="text-[56px] font-extralight tabular-nums mt-2">{fmt(total)}</p>
            <p className="text-muted mt-2">{workCount} exercices · {circuit.rounds} tours</p>
            <button className="btn-solid mt-10" onClick={onExit}>Fermer</button>
          </div>
        ) : (
          <>
            <p className="eyebrow text-accent">
              {seg.type === 'prep' ? 'Préparation' : isWork ? `Tour ${seg.round} / ${circuit.rounds}` : 'Récupération'}
            </p>
            <h2 className="text-[30px] font-light tracking-tight mt-2 text-center px-4 leading-tight">{seg.label}</h2>

            <button onClick={toggle} className="relative mt-8" aria-label={running ? 'Pause' : 'Reprendre'}>
              <svg width="320" height="320" viewBox="0 0 320 320" className="-rotate-90">
                <circle cx="160" cy="160" r={R} fill="none" stroke="var(--line)" strokeWidth="3" />
                <circle
                  cx="160" cy="160" r={R} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round"
                  strokeDasharray={C} strokeDashoffset={C * (1 - progress)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[84px] font-extralight tabular-nums tracking-tight leading-none">{fmt(remaining)}</span>
                <span className="text-muted text-[13px] mt-3 uppercase tracking-[0.2em]">
                  {running ? (isWork ? `${workIdx} / ${workCount}` : 'repos') : 'en pause'}
                </span>
              </div>
            </button>

            {seg.next && (
              <p className="text-muted mt-8 text-[15px]">
                Ensuite <span className="text-ivory">{seg.next}</span>
              </p>
            )}
          </>
        )}
      </div>

      {!done && (
        <div className="flex items-center justify-center gap-10 pb-10">
          <button className="ctl" onClick={() => jump(-1)} aria-label="Précédent">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5.5v13a1 1 0 0 1-1.53.85l-10-6.5a1 1 0 0 1 0-1.7l10-6.5A1 1 0 0 1 20 5.5Z" /></svg>
          </button>
          <button className="h-[72px] w-[72px] rounded-full bg-ivory text-ink grid place-items-center active:scale-95 transition" onClick={toggle} aria-label={running ? 'Pause' : 'Reprendre'}>
            {running ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1.5" /><rect x="14" y="4" width="5" height="16" rx="1.5" /></svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4.5v15a1 1 0 0 0 1.53.85l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 6 4.5Z" /></svg>
            )}
          </button>
          <button className="ctl" onClick={() => jump(1)} aria-label="Suivant">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 4 5.5Z" /></svg>
          </button>
        </div>
      )}
    </div>
  );
}
