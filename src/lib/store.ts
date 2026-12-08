import { useEffect, useState } from 'react';
import { type Circuit, uid } from './types';

const KEY = 'circuits.v1';

const seed: Circuit[] = [
  {
    id: uid(),
    name: 'Full body 20',
    rounds: 3,
    rest: 15,
    roundRest: 60,
    prep: 10,
    exercises: [
      { id: uid(), name: 'Squats', work: 40 },
      { id: uid(), name: 'Pompes', work: 40 },
      { id: uid(), name: 'Fentes alternées', work: 40 },
      { id: uid(), name: 'Gainage', work: 45 },
      { id: uid(), name: 'Mountain climbers', work: 30 },
    ],
  },
  {
    id: uid(),
    name: 'Tabata',
    rounds: 8,
    rest: 0,
    roundRest: 10,
    prep: 10,
    exercises: [{ id: uid(), name: 'Burpees', work: 20 }],
  },
];

function load(): Circuit[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* stockage indisponible */
  }
  return seed;
}

export function useCircuits() {
  const [circuits, setCircuits] = useState<Circuit[]>(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(circuits));
    } catch {
      /* ignore */
    }
  }, [circuits]);

  const save = (c: Circuit) =>
    setCircuits((list) => (list.some((x) => x.id === c.id) ? list.map((x) => (x.id === c.id ? c : x)) : [...list, c]));
  const remove = (id: string) => setCircuits((list) => list.filter((x) => x.id !== id));
  return { circuits, save, remove };
}
