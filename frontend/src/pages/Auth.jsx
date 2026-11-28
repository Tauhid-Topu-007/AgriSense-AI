import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Field, ErrorNote } from '../components/common/ui.jsx';
import { api, errorText } from '../services/api.js';
import { useAuth } from '../store/auth.js';

function AuthShell({ title, children, footer }) {
  return (
    <div className="contours grid min-h-screen place-items-center bg-canopy-dark p-5">
      <div className="w-full max-w-md rounded-lg bg-paper p-8">
        <Link to="/" className="font-display text-lg font-bold text-canopy">AgriSense AI</Link>
        <h1 className="mb-6 mt-2 text-2xl font-bold">{title}</h1>
        {children}
        <p className="mt-6 text-sm text-mute">{footer}</p>
      </div>
    </div>
  );
}

function useAuthForm(path) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const setSession = useAuth((s) => s.setSession);
  const navigate = useNavigate();
  const submit = async (body) => {
    setBusy(true); setError('');
    try {
      const { data } = await api.post(path, body);
      setSession(data);
      navigate('/app');
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  return { error, busy, submit };
}

export function Login() {
  const { error, busy, submit } = useAuthForm('/auth/login');
  const [f, setF] = useState({ email: '', password: '' });
  return (
    <AuthShell title="Sign in" footer={<>New here? <Link className="font-semibold text-canopy underline" to="/register">Create an account</Link></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(f); }}>
        <Field label="Email"><input className="input" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password"><input className="input" type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { error, busy, submit } = useAuthForm('/auth/register');
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'farmer' });
  return (
    <AuthShell title="Create your account" footer={<>Already registered? <Link className="font-semibold text-canopy underline" to="/login">Sign in</Link></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(f); }}>
        <Field label="Full name"><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Email"><input className="input" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password" hint="At least 8 characters"><input className="input" type="password" minLength={8} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <Field label="I am a">
          <select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
            <option value="farmer">Farmer</option><option value="researcher">Researcher</option>
          </select>
        </Field>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn w-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}
