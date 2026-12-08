export type Exercise = { id: string; name: string; work: number };

export type Circuit = {
  id: string;
  name: string;
  exercises: Exercise[];
  rest: number; // repos entre exercices (s)
  rounds: number;
  roundRest: number; // repos entre tours (s)
  prep: number; // préparation avant départ (s)
};

export type SegmentType = 'prep' | 'work' | 'rest' | 'roundRest';

export type Segment = {
  type: SegmentType;
  label: string;
  duration: number;
  round: number;
  next?: string;
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export const fmt = (s: number) => {
  const t = Math.max(0, Math.ceil(s));
  const m = Math.floor(t / 60);
  const r = t % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
};

export function buildTimeline(c: Circuit): Segment[] {
  const segs: Segment[] = [];
  const ex = c.exercises.filter((e) => e.work > 0);
  if (!ex.length) return segs;
  if (c.prep > 0) segs.push({ type: 'prep', label: 'Prêt', duration: c.prep, round: 1, next: ex[0].name });
  for (let r = 1; r <= c.rounds; r++) {
    ex.forEach((e, i) => {
      segs.push({ type: 'work', label: e.name, duration: e.work, round: r });
      const last = i === ex.length - 1;
      if (!last && c.rest > 0) segs.push({ type: 'rest', label: 'Repos', duration: c.rest, round: r, next: ex[i + 1].name });
      if (last && r < c.rounds && c.roundRest > 0)
        segs.push({ type: 'roundRest', label: 'Repos entre tours', duration: c.roundRest, round: r, next: ex[0].name });
    });
  }
  // renseigne « ensuite » pour les segments d'effort
  segs.forEach((s, i) => {
    if (!s.next) s.next = segs[i + 1]?.label;
  });
  return segs;
}

export const totalDuration = (c: Circuit) => buildTimeline(c).reduce((a, s) => a + s.duration, 0);
