import { useState } from 'react';
import { ErrorNote, Field, PageHeader } from '../components/common/ui.jsx';
import { api, errorText } from '../services/api.js';

const HEADERS = {
  crop: 'N,P,K,ph,temperature,humidity,rainfall',
  yield: 'crop,district,division,year,area,rainfall,temperature,humidity,prev_year_yield',
  fertilizer: 'crop,N,P,K,ph',
};

export default function Batch() {
  const [type, setType] = useState('crop');
  const [file, setFile] = useState(null);
  const [out, setOut] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const form = () => { const fd = new FormData(); fd.append('file', file); return fd; };
  const run = async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setOut(null);
    try { setOut((await api.post(`/predictions/batch?type=${type}`, form())).data); }
    catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  };
  const download = async () => {
    try {
      const r = await api.post(`/predictions/batch?type=${type}&format=csv`, form(), { responseType: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(r.data); a.download = `agrisense-${type}-results.csv`; a.click(); URL.revokeObjectURL(a.href);
    } catch (x) { setErr(errorText(x)); }
  };

  return (
    <>
      <PageHeader title="Batch predictions">Upload a CSV (up to 500 rows, 1 MB). Invalid rows are reported and skipped.</PageHeader>
      <form onSubmit={run} className="card max-w-xl space-y-4">
        <Field label="Prediction type">
          <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="crop">Crop recommendation</option><option value="yield">Yield prediction</option><option value="fertilizer">Fertilizer guidance</option>
          </select>
        </Field>
        <p className="text-sm text-mute">Expected columns: <code className="break-words">{HEADERS[type]}</code></p>
        <Field label="CSV file"><input className="input" type="file" accept=".csv" required onChange={(e) => setFile(e.target.files[0])} /></Field>
        <ErrorNote>{err}</ErrorNote>
        <div className="flex gap-3">
          <button className="btn" disabled={busy || !file}>{busy ? 'Processing…' : 'Run batch'}</button>
          <button type="button" className="btn-ghost" disabled={!file} onClick={download}>Download results as CSV</button>
        </div>
      </form>
      {out && (
        <div className="mt-8">
          <p className="mb-3 text-sm">{out.summary.ok} succeeded · {out.summary.invalid} invalid · {out.summary.failed} failed · {out.summary.total} rows</p>
          <div className="overflow-x-auto rounded-lg border border-line bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-mute"><tr><th className="px-3 py-2">Row</th><th>Status</th><th>Result</th></tr></thead>
              <tbody>{out.results.map((r) => (
                <tr key={r.row} className="border-b border-line align-top">
                  <td className="px-3 py-2">{r.row}</td><td className={r.status === 'ok' ? 'text-canopy' : 'text-clay'}>{r.status}</td>
                  <td className="py-2 pr-3">{r.result ? (r.result.recommendedCrop || (r.result.estimatedYield != null ? `${r.result.estimatedYield} ${r.result.unit}` : r.result.advice?.[0])) : r.errors?.join('; ')}</td>
                </tr>))}</tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
