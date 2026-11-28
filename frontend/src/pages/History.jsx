import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, ErrorNote, PageHeader } from '../components/common/ui.jsx';
import { api, errorText } from '../services/api.js';

export const summarize = (p) =>
  p.result?.recommendedCrop || (p.result?.estimatedYield != null ? `${p.result.estimatedYield} ${p.result.unit}` : p.result?.advice?.[0] || '');

export default function History() {
  const [type, setType] = useState('');
  const [data, setData] = useState({ items: [], total: 0 });
  const [err, setErr] = useState('');
  const load = () => api.get('/predictions/history', { params: { type: type || undefined } }).then((r) => setData(r.data)).catch((e) => setErr(errorText(e)));
  useEffect(() => { load(); }, [type]);

  const remove = async (id) => {
    try { await api.delete(`/predictions/${id}`); load(); } catch (x) { setErr(errorText(x)); }
  };
  return (
    <>
      <PageHeader title="Prediction history" />
      <select className="input mb-4 max-w-xs" value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type">
        <option value="">All types</option><option value="crop">Crop</option><option value="yield">Yield</option><option value="fertilizer">Fertilizer</option>
      </select>
      <ErrorNote>{err}</ErrorNote>
      {data.items.length === 0 ? <Empty>Nothing here yet. <Link className="font-semibold text-canopy underline" to="/app/crop">Run a prediction</Link>.</Empty> : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-white">
          {data.items.map((p) => (
            <li key={p._id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span className="w-24 font-semibold capitalize">{p.predictionType}</span>
              <span className="min-w-0 flex-1 truncate">{summarize(p)}</span>
              <span className="hidden text-mute sm:block">{p.modelVersion}</span>
              <span className="text-mute">{new Date(p.createdAt).toLocaleDateString()}</span>
              <button className="text-clay underline" onClick={() => remove(p._id)}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
