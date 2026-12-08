import { useState } from 'react';
import Home from './components/Home';
import Editor from './components/Editor';
import Player from './components/Player';
import { useCircuits } from './lib/store';
import { type Circuit, uid } from './lib/types';
import { unlockAudio, unlockVoice } from './lib/sound';

type View = { name: 'home' } | { name: 'edit'; circuit: Circuit; isNew: boolean } | { name: 'play'; circuit: Circuit };

const blank = (): Circuit => ({
  id: uid(),
  name: '',
  rounds: 3,
  rest: 15,
  roundRest: 60,
  prep: 10,
  exercises: [{ id: uid(), name: '', work: 40 }],
});

export default function App() {
  const { circuits, save, remove } = useCircuits();
  const [view, setView] = useState<View>({ name: 'home' });
  const home = () => setView({ name: 'home' });

  if (view.name === 'edit')
    return (
      <Editor
        initial={view.circuit}
        isNew={view.isNew}
        onBack={home}
        onSave={(c) => {
          save({ ...c, name: c.name.trim() || 'Circuit sans nom', exercises: c.exercises.map((e) => ({ ...e, name: e.name.trim() || 'Exercice' })) });
          home();
        }}
        onDelete={(id) => {
          remove(id);
          home();
        }}
      />
    );

  if (view.name === 'play') return <Player circuit={view.circuit} onExit={home} />;

  return (
    <Home
      circuits={circuits}
      onNew={() => setView({ name: 'edit', circuit: blank(), isNew: true })}
      onEdit={(c) => setView({ name: 'edit', circuit: c, isNew: false })}
      onStart={(c) => {
        unlockAudio();
        unlockVoice();
        setView({ name: 'play', circuit: c });
      }}
    />
  );
}
