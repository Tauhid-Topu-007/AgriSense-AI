import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Empty, ErrorNote, PageHeader } from '../components/common/ui.jsx';
import { api, errorText } from '../services/api.js';

export default function Analytics() {
  const [crops, setCrops] = useState([]);
  const [yields, setYields] = useState([]);
  const [soil, setSoil] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.all([api.get('/analytics/crops'), api.get('/analytics/yield'), api.get('/analytics/soil')])
      .then(([c, y, s]) => { setCrops(c.data); setYields(y.data); setSoil(s.data); })
      .catch((e) => setErr(errorText(e)));
  }, []);

  const byYear = Object.values(yields.reduce((acc, r) => {
    (acc[r.year] ||= { year: r.year })[r.crop] = Number(r.avgYield.toFixed(3)); return acc;
  }, {}));
  const yCrops = [...new Set(yields.map((r) => r.crop))];
  const palette = ['#14513B', '#2C7A8C', '#E8B93A', '#B5533C', '#5C6F64'];
  const nutrients = soil?.records ? [['N', soil.avgN], ['P', soil.avgP], ['K', soil.avgK]].map(([n, v]) => ({ n, v: Number((v ?? 0).toFixed(1)) })) : [];

  return (
    <>
      <PageHeader title="Analytics">Charts are built from your own predictions and soil records.</PageHeader>
      <ErrorNote>{err}</ErrorNote>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card"><h2 className="mb-3 text-lg font-bold">Recommended crops</h2>
          {crops.length ? <div className="h-64"><ResponsiveContainer><BarChart data={crops}><CartesianGrid vertical={false} stroke="#D3DDD6" /><XAxis dataKey="crop" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#14513B" radius={2} /></BarChart></ResponsiveContainer></div> : <Empty>No crop predictions yet.</Empty>}</div>
        <div className="card"><h2 className="mb-3 text-lg font-bold">Average soil nutrients</h2>
          {nutrients.length ? <div className="h-64"><ResponsiveContainer><BarChart data={nutrients}><CartesianGrid vertical={false} stroke="#D3DDD6" /><XAxis dataKey="n" /><YAxis /><Tooltip /><Bar dataKey="v" fill="#2C7A8C" radius={2} /></BarChart></ResponsiveContainer></div> : <Empty>No soil records yet.</Empty>}</div>
        <div className="card lg:col-span-2"><h2 className="mb-3 text-lg font-bold">Predicted yield by year</h2>
          {byYear.length ? <div className="h-72"><ResponsiveContainer><LineChart data={byYear}><CartesianGrid vertical={false} stroke="#D3DDD6" /><XAxis dataKey="year" /><YAxis /><Tooltip />{yCrops.map((c, i) => <Line key={c} dataKey={c} stroke={palette[i % palette.length]} strokeWidth={2} dot />)}</LineChart></ResponsiveContainer></div> : <Empty>No yield predictions yet.</Empty>}</div>
      </div>
    </>
  );
}
