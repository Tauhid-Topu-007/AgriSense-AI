export function Field({ label, hint, children }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-mute">{hint}</span>}
    </label>
  );
}

export function ErrorNote({ children }) {
  if (!children) return null;
  return <p role="alert" className="rounded-md border border-clay/40 bg-clay/10 px-3 py-2 text-sm text-clay">{children}</p>;
}

export function PageHeader({ title, children }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl font-bold">{title}</h1>
      {children && <p className="mt-1 max-w-2xl text-mute">{children}</p>}
    </div>
  );
}

export function Empty({ children }) {
  return <div className="rounded-lg border border-dashed border-line p-8 text-center text-mute">{children}</div>;
}
