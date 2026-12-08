import { type Circuit, fmt, totalDuration } from '../lib/types';

type Props = {
  circuits: Circuit[];
  onStart: (c: Circuit) => void;
  onEdit: (c: Circuit) => void;
  onNew: () => void;
};

export default function Home({ circuits, onStart, onEdit, onNew }: Props) {
  return (
    <div className="screen">
      <header className="pt-6 pb-8">
        <p className="eyebrow">Séances</p>
        <h1 className="font-light text-[34px] tracking-tight leading-tight mt-1">Mes circuits</h1>
      </header>

      <ul className="space-y-3">
        {circuits.map((c) => (
          <li key={c.id} className="card flex items-center gap-4">
            <button className="flex-1 text-left" onClick={() => onEdit(c)}>
              <p className="text-[17px] font-medium">{c.name}</p>
              <p className="text-muted text-[13px] mt-1 tabular-nums">
                {c.exercises.length} exercice{c.exercises.length > 1 ? 's' : ''} · {c.rounds} tour{c.rounds > 1 ? 's' : ''} ·{' '}
                {fmt(totalDuration(c))}
              </p>
            </button>
            <button
              aria-label={`Lancer ${c.name}`}
              onClick={() => onStart(c)}
              className="h-12 w-12 rounded-full bg-ivory text-ink grid place-items-center active:scale-95 transition"
            >
              <svg width="16" height="18" viewBox="0 0 16 18" fill="currentColor">
                <path d="M2 1.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 2 1.5Z" />
              </svg>
            </button>
          </li>
        ))}
      </ul>

      {circuits.length === 0 && <p className="text-muted text-center mt-16">Aucun circuit pour l'instant.</p>}

      <button onClick={onNew} className="btn-ghost w-full mt-6">
        + Nouveau circuit
      </button>
    </div>
  );
}
