import { useEffect, useState } from 'react';
import ShapBars from '../components/charts/ShapBars.jsx';
import { Empty, ErrorNote, Field, PageHeader } from '../components/common/ui.jsx';
import { api, errorText } from '../services/api.js';
import { summarize } from './History.jsx';

export default function Explain() {
  const [items, setItems] = useState([]);
  const [sel, setSel] = useState('');
  const [doc, setDoc] = useState(null);
  const [err, setErr] = useState('');
  const [importance, setImportance] = useState({});

  useEffect(() => {
    Promise.all([api.get('/predictions/history', { params: { limit: 50 } }), api.get('/analytics/models').catch(() => ({ data: {} }))])
      .then(([h, m]) => { setItems(h.data.items.filter((p) => p.predictionType !== 'fertilizer')); setImportance(m.data); })
      .catch((e) => setErr(errorText(e)));
  }, []);

  const pick = async (id) => {
    setSel(id); setDoc(null); setErr('');
    if (!id) return;
    try {
      let { data } = await api.get(`/predictions/${id}`);
      if (!data.explanation?.topFeatures) {
        const r = await api.post(`/predictions/${id}/explain`);
        if (r.data.available === false) { setErr(r.data.reason); return; }
        data = r.data;
      }
      setDoc(data);
    } catch (x) { setErr(errorText(x)); }
  };

  const global = (t) => importance?.[t]?.globalImportance?.slice(0, 8) || [];
  return (
    <>
      <PageHeader title="Explain a prediction">See which inputs pushed a crop or yield result up or down. This shows model behaviour, not agronomic cause and effect.</PageHeader>
      {items.length === 0 ? <Empty>Run a crop or yield prediction first.</Empty> : (
        <Field label="Prediction">
          <select className="input max-w-md" value={sel} onChange={(e) => pick(e.target.value)}>
            <option value="">Choose one…</option>
            {items.map((p) => <option key={p._id} value={p._id}>{p.predictionType} · {summarize(p)} · {new Date(p.createdAt).toLocaleDateString()}</option>)}
          </select>
        </Field>
      )}
      <div className="mt-4"><ErrorNote>{err}</ErrorNote></div>
      {doc && <div className="card mt-6"><h2 className="mb-3 text-lg font-bold">Why this result</h2><ShapBars explanation={doc.explanation} /></div>}
      {['crop', 'yield'].map((t) => global(t).length > 0 && (
        <div key={t} className="card mt-6">
          <h2 className="mb-3 text-lg font-bold">Overall important features: {t} model</h2>
          <ol className="space-y-1 text-sm">{global(t).map((g) => <li key={g.feature} className="flex justify-between"><span>{g.feature}</span><span className="text-mute">{g.meanAbsShap.toFixed(3)}</span></li>)}</ol>
        </div>
      ))}
    </>
  );
}
