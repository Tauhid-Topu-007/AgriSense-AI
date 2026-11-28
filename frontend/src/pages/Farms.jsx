import { useState } from 'react';
import { Empty, ErrorNote, Field, PageHeader } from '../components/common/ui.jsx';
import { useFarms } from '../hooks/useFarms.js';
import { api, errorText } from '../services/api.js';

const blank = { farmName: '', division: '', district: '', upazila: '', latitude: '', longitude: '', landArea: '', landUnit: 'hectare', soilType: '', irrigationType: '' };
const num = (v) => (v === '' ? undefined : Number(v));

export default function Farms() {
  const { farms, loading, reload } = useFarms();
  const [f, setF] = useState(blank);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const create = async (e) => {
    e.preventDefault(); setErr('');
    try {
      await api.post('/farms', {
        farmName: f.farmName,
        location: { division: f.division || undefined, district: f.district || undefined, upazila: f.upazila || undefined, latitude: num(f.latitude), longitude: num(f.longitude) },
        landArea: num(f.landArea), landUnit: f.landUnit, soilType: f.soilType || undefined, irrigationType: f.irrigationType || undefined,
      });
      setF(blank); reload();
    } catch (x) { setErr(errorText(x)); }
  };
  const remove = async (id) => {
    if (!window.confirm('Delete this farm and its soil records?')) return;
    try { await api.delete(`/farms/${id}`); reload(); } catch (x) { setErr(errorText(x)); }
  };

  return (
    <>
      <PageHeader title="Farms">Each farm keeps its own soil records and prediction history.</PageHeader>
      <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
        <form onSubmit={create} className="card space-y-3 self-start">
          <h2 className="text-lg font-bold">Add a farm</h2>
          <Field label="Farm name"><input className="input" required value={f.farmName} onChange={set('farmName')} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Division"><input className="input" value={f.division} onChange={set('division')} /></Field>
            <Field label="District"><input className="input" value={f.district} onChange={set('district')} /></Field>
            <Field label="Upazila"><input className="input" value={f.upazila} onChange={set('upazila')} /></Field>
            <Field label="Soil type"><input className="input" value={f.soilType} onChange={set('soilType')} /></Field>
            <Field label="Latitude"><input className="input" type="number" step="any" min="-90" max="90" value={f.latitude} onChange={set('latitude')} /></Field>
            <Field label="Longitude"><input className="input" type="number" step="any" min="-180" max="180" value={f.longitude} onChange={set('longitude')} /></Field>
            <Field label="Land area"><input className="input" type="number" step="any" min="0" value={f.landArea} onChange={set('landArea')} /></Field>
            <Field label="Unit"><select className="input" value={f.landUnit} onChange={set('landUnit')}><option>hectare</option><option>acre</option><option>bigha</option><option>decimal</option></select></Field>
          </div>
          <Field label="Irrigation"><input className="input" value={f.irrigationType} onChange={set('irrigationType')} /></Field>
          <ErrorNote>{err}</ErrorNote>
          <button className="btn w-full">Save farm</button>
        </form>
        <div>
          {loading ? <p className="text-mute">Loading…</p> : farms.length === 0 ? <Empty>No farms yet. Add your first one.</Empty> : (
            <ul className="space-y-3">
              {farms.map((x) => (
                <li key={x._id} className="card flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-bold">{x.farmName}</p>
                    <p className="text-sm text-mute">{[x.location?.upazila, x.location?.district, x.location?.division].filter(Boolean).join(', ') || 'Location not set'}</p>
                    <p className="mt-1 text-sm">{x.landArea ? `${x.landArea} ${x.landUnit}` : 'Area not set'}{x.soilType ? ` · ${x.soilType}` : ''}</p>
                  </div>
                  <button className="btn-ghost" onClick={() => remove(x._id)}>Delete</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
