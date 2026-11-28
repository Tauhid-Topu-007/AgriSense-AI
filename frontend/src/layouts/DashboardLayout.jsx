import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth.js';
import { api } from '../services/api.js';

const nav = [
  ['/app', 'Overview'], ['/app/farms', 'Farms'], ['/app/soil', 'Soil records'],
  ['/app/crop', 'Crop recommendation'], ['/app/yield', 'Yield prediction'], ['/app/fertilizer', 'Fertilizer guidance'],
  ['/app/batch', 'Batch predictions'], ['/app/explain', 'Explain a prediction'],
  ['/app/analytics', 'Analytics'], ['/app/history', 'Prediction history'], ['/app/profile', 'Profile'],
];

export default function DashboardLayout() {
  const { user, clear } = useAuth();
  const navigate = useNavigate();
  const items = user?.role === 'admin' ? [...nav, ['/app/admin', 'Admin']] : nav;

  const logout = async () => {
    try { await api.post('/auth/logout'); } catch { /* token may already be expired */ }
    clear();
    navigate('/login');
  };

  return (
    <div className="min-h-screen md:flex">
      <aside className="contours bg-canopy-dark text-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0">
        <div className="flex items-center justify-between px-5 py-4 md:block">
          <p className="font-display text-xl font-bold">AgriSense AI</p>
          <button onClick={logout} className="text-sm text-white/70 underline md:hidden">Sign out</button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:space-y-1 md:overflow-visible">
          {items.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/app'}
              className={({ isActive }) => `block whitespace-nowrap rounded-md px-3 py-2 text-sm ${isActive ? 'bg-sun font-semibold text-ink' : 'text-white/85 hover:bg-white/10'}`}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden px-5 py-4 text-sm md:absolute md:bottom-0 md:block">
          <p className="text-white/70">{user?.name}</p>
          <button onClick={logout} className="underline">Sign out</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-5 md:p-10"><Outlet /></main>
    </div>
  );
}
