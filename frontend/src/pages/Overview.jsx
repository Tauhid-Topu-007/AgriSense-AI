import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, ErrorNote, PageHeader } from '../components/common/ui.jsx';
import { api, errorText } from '../services/api.js';
import { useAuth } from '../store/auth.js';

export default function Overview() {
  const user = useAuth((s) => s.user);
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/analytics/overview').then((r) => setD(r.data)).catch((e) => setErr(errorText(e))); }, []);

  const stats = d ? [
    ['Farms', d.farms], ['Soil records', d.soilRecords],
    ['Crop predictions', d.predictionsByType.crop || 0], ['Yield predictions', d.predictionsByType.yield || 0],
  ] : [];

  return (
    <>
      <PageHeader title={`Welcome, ${user?.name?.split(' ')[0] || 'there'}`}>Start by adding a farm, then record its soil and run a prediction.</PageHeader>
      <ErrorNote>{err}</ErrorNote>
      {d && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map(([l, v]) => (
              <div key={l} className="card"><p className="font-display text-4xl font-bold text-canopy">{v}</p><p className="text-sm text-mute">{l}</p></div>
            ))}
          </div>
          <h2 className="mb-3 mt-10 text-xl font-bold">Recent predictions</h2>
          {d.recent.length === 0 ? (
            <Empty>No predictions yet. <Link className="font-semibold text-canopy underline" to="/app/crop">Try a crop recommendation</Link>.</Empty>
          ) : (
            <ul className="divide-y divide-line rounded-lg border border-line bg-white">
              {d.recent.map((p) => (
                <li key={p._id} className="flex justify-between px-4 py-3 text-sm">
                  <span className="font-medium capitalize">{p.predictionType}</span>
                  <span className="text-mute">{p.result?.recommendedCrop || (p.result?.estimatedYield != null && `${p.result.estimatedYield} ${p.result.unit}`) || 'Fertilizer guidance'}</span>
                  <span className="text-mute">{new Date(p.createdAt).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
