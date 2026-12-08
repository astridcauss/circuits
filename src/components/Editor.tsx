import { useState } from 'react';
import { type Circuit, fmt, totalDuration, uid } from '../lib/types';

type Props = {
  initial: Circuit;
  isNew: boolean;
  onSave: (c: Circuit) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
};

function Stepper({ value, onChange, step = 5, min = 0, max = 3600, asTime = true }: {
  value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; asTime?: boolean;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <div className="flex items-center gap-0.5 shrink-0">
      <button className="step" onClick={() => set(value - step)} aria-label="Moins">−</button>
      <span className="w-12 text-center tabular-nums text-[16px]">{asTime ? fmt(value) : value}</span>
      <button className="step" onClick={() => set(value + step)} aria-label="Plus">+</button>
    </div>
  );
}

export default function Editor({ initial, isNew, onSave, onDelete, onBack }: Props) {
  const [c, setC] = useState<Circuit>(initial);
  const patch = (p: Partial<Circuit>) => setC((x) => ({ ...x, ...p }));
  const setEx = (id: string, p: Partial<Circuit['exercises'][number]>) =>
    patch({ exercises: c.exercises.map((e) => (e.id === id ? { ...e, ...p } : e)) });
  const move = (i: number, d: number) => {
    const list = [...c.exercises];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    patch({ exercises: list });
  };

  return (
    <div className="screen pb-32">
      <nav className="flex items-center justify-between pt-4 pb-6">
        <button className="text-muted" onClick={onBack}>Annuler</button>
        <span className="eyebrow">{isNew ? 'Nouveau' : 'Modifier'}</span>
        <button className="text-ivory font-medium" onClick={() => onSave(c)}>OK</button>
      </nav>

      <input
        className="w-full bg-transparent text-[30px] font-light tracking-tight outline-none placeholder:text-faint"
        value={c.name}
        placeholder="Nom du circuit"
        onChange={(e) => patch({ name: e.target.value })}
      />
      <p className="text-muted text-[13px] mt-1 tabular-nums">Durée totale {fmt(totalDuration(c))}</p>

      <p className="eyebrow mt-8 mb-3">Exercices</p>
      <ul className="space-y-2">
        {c.exercises.map((e, i) => (
          <li key={e.id} className="card !py-3 flex items-center gap-3">
            <div className="flex flex-col -my-1">
              <button className="text-faint text-xs leading-none p-1" onClick={() => move(i, -1)} aria-label="Monter">▲</button>
              <button className="text-faint text-xs leading-none p-1" onClick={() => move(i, 1)} aria-label="Descendre">▼</button>
            </div>
            <input
              className="flex-1 min-w-0 bg-transparent outline-none text-[16px]"
              value={e.name}
              placeholder="Exercice"
              onChange={(ev) => setEx(e.id, { name: ev.target.value })}
            />
            <Stepper value={e.work} onChange={(v) => setEx(e.id, { work: v })} min={5} />
            <button
              className="text-faint pl-1"
              aria-label="Supprimer l'exercice"
              onClick={() => patch({ exercises: c.exercises.filter((x) => x.id !== e.id) })}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <button
        className="btn-ghost w-full mt-3"
        onClick={() => patch({ exercises: [...c.exercises, { id: uid(), name: '', work: 40 }] })}
      >
        + Ajouter un exercice
      </button>

      <p className="eyebrow mt-8 mb-3">Rythme</p>
      <div className="card divide-y divide-line !py-0">
        {[
          ['Tours', <Stepper key="r" value={c.rounds} onChange={(v) => patch({ rounds: v })} step={1} min={1} max={50} asTime={false} />],
          ['Repos entre exercices', <Stepper key="re" value={c.rest} onChange={(v) => patch({ rest: v })} />],
          ['Repos entre tours', <Stepper key="rr" value={c.roundRest} onChange={(v) => patch({ roundRest: v })} step={15} />],
          ['Préparation', <Stepper key="p" value={c.prep} onChange={(v) => patch({ prep: v })} />],
        ].map(([label, ctl], i) => (
          <div key={i} className="flex items-center justify-between py-3">
            <span className="text-[15px]">{label}</span>
            {ctl}
          </div>
        ))}
      </div>

      {!isNew && (
        <button className="w-full mt-10 text-[15px] text-danger" onClick={() => onDelete(c.id)}>
          Supprimer ce circuit
        </button>
      )}
    </div>
  );
}
