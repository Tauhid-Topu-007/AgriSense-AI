import { useState } from 'react';
import ShapBars from '../components/charts/ShapBars.jsx';
import { ErrorNote, Field, PageHeader } from '../components/common/ui.jsx';
import { useFarms } from '../hooks/useFarms.js';
import { api, errorText } from '../services/api.js';

const CROP_FIELDS = [
  { name: 'N', label: 'Nitrogen (N)', req: true }, { name: 'P', label: 'Phosphorus (P)', req: true }, { name: 'K', label: 'Potassium (K)', req: true },
  { name: 'ph', label: 'Soil pH', req: true, min: 0, max: 14 }, { name: 'temperature', label: 'Temperature (°C)', req: true },
  { name: 'humidity', label: 'Humidity (%)', req: true, min: 0, max: 100 }, { name: 'rainfall', label: 'Rainfall (mm)', req: true },
  { name: 'moisture', label: 'Soil moisture (%)', min: 0, max: 100 },
];
const YIELD_FIELDS = [
  { name: 'crop', label: 'Crop', req: true, text: true }, { name: 'district', label: 'District', text: true },
  { name: 'division', label: 'Division', text: true }, { name: 'season', label: 'Season', text: true },
  { name: 'year', label: 'Year', req: true, step: 1 }, { name: 'area', label: 'Cultivated area', hint: 'Same unit as the training data' },
  { name: 'rainfall', label: 'Rainfall (mm)' }, { name: 'temperature', label: 'Temperature (°C)' },
  { name: 'humidity', label: 'Humidity (%)', min: 0, max: 100 }, { name: 'prev_year_yield', label: 'Previous year yield', hint: 'Improves accuracy when known' },
];
const FERT_FIELDS = [
  { name: 'crop', label: 'Crop', req: true, text: true }, { name: 'N', label: 'Nitrogen (N)' }, { name: 'P', label: 'Phosphorus (P)' },
  { name: 'K', label: 'Potassium (K)' }, { name: 'ph', label: 'Soil pH', min: 0, max: 14 },
  { name: 'soil_texture', label: 'Soil texture', text: true }, { name: 'growth_stage', label: 'Growth stage', text: true },
];

function CropResult({ r }) {
  return (
    <div>
      <p className="text-sm text-mute">Most suitable crop</p>
      <p className="font-display text-5xl font-bold capitalize text-canopy">{r.recommendedCrop}</p>
      <p className="mt-1 text-sm text-mute">Model confidence {(r.topScore * 100).toFixed(1)}%</p>
      {r.alternatives?.length > 0 && (
        <div className="mt-5 space-y-2">
          <p className="text-sm font-semibold">Alternatives</p>
          {r.alternatives.map((a) => (
            <div key={a.crop}>
              <div className="flex justify-between text-sm"><span className="capitalize">{a.crop}</span><span>{(a.score * 100).toFixed(1)}%</span></div>
              <div className="h-2 rounded bg-canopy-soft"><div className="h-2 rounded bg-river" style={{ width: `${Math.max(a.score * 100, 1)}%` }} /></div>
            </div>
          ))}
        </div>
      )}
      <p className="mt-4 text-xs text-mute">{r.note}</p>
    </div>
  );
}

function YieldResult({ r }) {
  const i = r.uncertaintyInterval;
  return (
    <div>
      <p className="text-sm text-mute">Estimated yield for {r.crop}</p>
      <p className="font-display text-5xl font-bold text-canopy">{r.estimatedYield} <span className="text-xl font-medium text-mute">{r.unit}</span></p>
      {i && <p className="mt-1 text-sm">90% range: {i.lower} to {i.upper}</p>}
      {r.estimatedProduction != null && <p className="mt-3 text-sm">Estimated production: <b>{r.estimatedProduction}</b> <span className="text-mute">({r.productionNote})</span></p>}
    </div>
  );
}

function FertilizerResult({ r }) {
  const color = { low: 'text-clay', high: 'text-river', adequate: 'text-canopy', unknown: 'text-mute' };
  return (
    <div className="space-y-4">
      {r.warnings?.map((w) => <p key={w} className="rounded-md border border-sun/60 bg-sun/15 px-3 py-2 text-sm">{w}</p>)}
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-mute"><tr><th className="py-2 font-medium">Nutrient</th><th className="font-medium">Value</th><th className="font-medium">Status</th></tr></thead>
        <tbody>{r.findings.map((f) => (
          <tr key={f.nutrient} className="border-b border-line">
            <td className="py-2 font-semibold">{f.nutrient}</td><td>{f.value ?? '–'}</td>
            <td className={`font-semibold capitalize ${color[f.status]}`}>{f.status}{f.dose ? ` · ${JSON.stringify(f.dose)}` : ''}</td>
          </tr>))}</tbody>
      </table>
      {r.phAssessment && <p className="text-sm">{r.phAssessment}</p>}
      <ul className="list-disc space-y-1 pl-5 text-sm">{r.advice.map((a) => <li key={a}>{a}</li>)}</ul>
    </div>
  );
}

function PredictionPage({ type, title, intro, fields, Result, explainable }) {
  const { farms } = useFarms();
  const [values, setValues] = useState({});
  const [farmId, setFarmId] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [doc, setDoc] = useState(null);

  const run = async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setDoc(null);
    const features = {};
    for (const f of fields) {
      const v = values[f.name];
      if (v === undefined || v === '') continue;
      features[f.name] = f.text ? v : Number(v);
    }
    try {
      const { data } = await api.post(`/predictions/${type}`, { farmId: farmId || undefined, features });
      setDoc(data);
    } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  };

  const explain = async () => {
    setBusy(true); setErr('');
    try {
      const { data } = await api.post(`/predictions/${doc._id}/explain`);
      if (data.available === false) setErr(data.reason || 'No explanation available for this model.');
      else setDoc(data);
    } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title={title}>{intro}</PageHeader>
      <div className="grid gap-8 lg:grid-cols-2">
        <form onSubmit={run} className="card grid grid-cols-2 gap-3 self-start">
          <div className="col-span-2">
            <Field label="Farm (optional)">
              <select className="input" value={farmId} onChange={(e) => setFarmId(e.target.value)}>
                <option value="">Not linked to a farm</option>
                {farms.map((x) => <option key={x._id} value={x._id}>{x.farmName}</option>)}
              </select>
            </Field>
          </div>
          {fields.map((f) => (
            <Field key={f.name} label={f.label} hint={f.hint}>
              <input className="input" required={f.req} type={f.text ? 'text' : 'number'} step={f.step || 'any'} min={f.min} max={f.max}
                value={values[f.name] ?? ''} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />
            </Field>
          ))}
          <div className="col-span-2 space-y-3"><ErrorNote>{err}</ErrorNote><button className="btn w-full" disabled={busy}>{busy ? 'Working…' : 'Get result'}</button></div>
        </form>
        <div>
          {doc && (
            <div className="card space-y-5">
              <Result r={doc.result} />
              <p className="text-xs text-mute">Model version: {doc.modelVersion}</p>
              {explainable && !doc.explanation?.topFeatures && <button className="btn-ghost" onClick={explain} disabled={busy}>Show what drove this result</button>}
              {doc.explanation?.topFeatures && <ShapBars explanation={doc.explanation} />}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export const CropPage = () => <PredictionPage type="crop" title="Crop recommendation" fields={CROP_FIELDS} Result={CropResult} explainable
  intro="Enter your soil and weather readings. Use the same units your training data used." />;
export const YieldPage = () => <PredictionPage type="yield" title="Yield prediction" fields={YIELD_FIELDS} Result={YieldResult} explainable
  intro="Estimate yield for a crop, place and year. Optional fields improve the estimate." />;
export const FertilizerPage = () => <PredictionPage type="fertilizer" title="Fertilizer guidance" fields={FERT_FIELDS} Result={FertilizerResult}
  intro="Check which nutrients read low or high for a crop. Verify thresholds with local guidance before acting." />;
