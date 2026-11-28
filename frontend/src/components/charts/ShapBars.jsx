import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function ShapBars({ explanation }) {
  const data = (explanation?.topFeatures || []).map((f) => ({ name: f.feature, shap: Number(f.shap.toFixed(4)) })).reverse();
  if (!data.length) return null;
  return (
    <div>
      <div className="h-72">
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ left: 20, right: 20 }}>
            <XAxis type="number" tick={{ fontSize: 12 }} />
            <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12 }} />
            <Tooltip />
            <ReferenceLine x={0} stroke="#5C6F64" />
            <Bar dataKey="shap" radius={2}>
              {data.map((d, i) => <Cell key={i} fill={d.shap >= 0 ? '#14513B' : '#B5533C'} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-mute">
        Green bars push the model toward {explanation.explainedClass ? `"${explanation.explainedClass}"` : 'a higher yield'}; red bars push away.
        SHAP describes how the model used its inputs, not what causes crops to grow.
      </p>
    </div>
  );
}
