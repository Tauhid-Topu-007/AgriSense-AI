import { useEffect, useState } from 'react';
import { Empty, ErrorNote, Field, PageHeader } from '../components/common/ui.jsx';
import { useFarms } from '../hooks/useFarms.js';
import { api, errorText } from '../services/api.js';

const num = (v) => (v === '' ? undefined : Number(v));

export default function Soil() {
  const { farms } = useFarms();
  const [farmId, setFarmId] = useState('');
  const [records, setRecords] = useState([]);
  const [f, setF] = useState({ nitrogen: '', phosphorus: '', potassium: '', ph: '', moisture: '', organicCarbon: '', soilTexture: '', measurementSource: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => { if (!farmId && farms[0]) setFarmId(farms[0]._id); }, [farms, farmId]);
  const load = async (id) => { if (id) setRecords((await api.get(`/soil/${id}`)).data); };
  useEffect(() => { load(farmId).catch((e) => setErr(errorText(e))); }, [farmId]);

  const save = async (e) => {
    e.preventDefault(); setErr('');
    try {
      await api.post('/soil', {
        farmId, ph: num(f.ph), moisture: num(f.moisture), organicCarbon: num(f.organicCarbon),
        soilTexture: f.soilTexture || undefined, measurementSource: f.measurementSource || undefined,
        nutrients: { nitrogen: num(f.nitrogen), phosphorus: num(f.phosphorus), potassium: num(f.potassium) },
      });
      load(farmId);
    } catch (x) { setErr(errorText(x)); }
  };

  if (!farms.length) return <><PageHeader title="Soil records" /><Empty>Add a farm first, then record its soil here.</Empty></>;
  return (
    <>
      <PageHeader title="Soil records">Keep each measurement with its source so you can compare tests over time.</PageHeader>
      <Field label="Farm">
        <select className="input max-w-xs" value={farmId} onChange={(e) => setFarmId(e.target.value)}>
          {farms.map((x) => <option key={x._id} value={x._id}>{x.farmName}</option>)}
        </select>
      </Field>
      <div className="mt-6 grid gap-8 lg:grid-cols-[360px_1fr]">
        <form onSubmit={save} className="card grid grid-cols-2 gap-3 self-start">
          <h2 className="col-span-2 text-lg font-bold">New measurement</h2>
          {[['nitrogen', 'Nitrogen (N)'], ['phosphorus', 'Phosphorus (P)'], ['potassium', 'Potassium (K)'], ['ph', 'pH'], ['moisture', 'Moisture %'], ['organicCarbon', 'Organic carbon']].map(([k, l]) => (
            <Field key={k} label={l}><input className="input" type="number" step="any" min="0" value={f[k]} onChange={set(k)} /></Field>
          ))}
          <Field label="Texture"><input className="input" value={f.soilTexture} onChange={set('soilTexture')} /></Field>
          <Field label="Source"><input className="input" placeholder="Lab, kit, SRDI…" value={f.measurementSource} onChange={set('measurementSource')} /></Field>
          <div className="col-span-2 space-y-3"><ErrorNote>{err}</ErrorNote><button className="btn w-full">Save record</button></div>
        </form>
        <div className="overflow-x-auto">
          {records.length === 0 ? <Empty>No soil records for this farm.</Empty> : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-mute"><tr>{['Date', 'N', 'P', 'K', 'pH', 'Moisture', 'Source'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r._id} className="border-b border-line">
                    <td className="px-3 py-2">{new Date(r.measurementDate).toLocaleDateString()}</td>
                    <td className="px-3 py-2">{r.nutrients?.nitrogen ?? '–'}</td><td className="px-3 py-2">{r.nutrients?.phosphorus ?? '–'}</td>
                    <td className="px-3 py-2">{r.nutrients?.potassium ?? '–'}</td><td className="px-3 py-2">{r.ph ?? '–'}</td>
                    <td className="px-3 py-2">{r.moisture ?? '–'}</td><td className="px-3 py-2">{r.measurementSource || '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
