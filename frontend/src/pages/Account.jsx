import { useEffect, useState } from 'react';
import { ErrorNote, PageHeader } from '../components/common/ui.jsx';
import { api, errorText } from '../services/api.js';
import { useAuth } from '../store/auth.js';

export function Profile() {
  const user = useAuth((s) => s.user);
  return (
    <>
      <PageHeader title="Profile" />
      <dl className="card max-w-md space-y-3 text-sm">
        {[['Name', user?.name], ['Email', user?.email], ['Role', user?.role]].map(([k, v]) => (
          <div key={k} className="flex justify-between"><dt className="text-mute">{k}</dt><dd className="font-medium capitalize">{v}</dd></div>
        ))}
      </dl>
    </>
  );
}

export function Admin() {
  const [models, setModels] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/analytics/models').then((r) => setModels(r.data)).catch((e) => setErr(errorText(e))); }, []);
  return (
    <>
      <PageHeader title="Admin: models">Status of the trained models and the rule engine served by the ML service.</PageHeader>
      <ErrorNote>{err}</ErrorNote>
      <div className="grid gap-4 md:grid-cols-3">
        {models && Object.entries(models).map(([name, m]) => (
          <div key={name} className="card">
            <h2 className="text-lg font-bold capitalize">{name}</h2>
            <p className={m.available ? 'text-canopy' : 'text-clay'}>{m.available ? 'Available' : 'Not trained'}</p>
            {m.modelVersion && <p className="text-sm text-mute">{m.modelVersion} · {m.algorithm}</p>}
            {m.metrics && <pre className="mt-3 overflow-x-auto rounded bg-paper p-2 text-xs">{JSON.stringify(m.metrics, null, 1)}</pre>}
            {m.datasetNote && <p className="mt-2 text-xs text-mute">{m.datasetNote}</p>}
          </div>
        ))}
      </div>
    </>
  );
}
