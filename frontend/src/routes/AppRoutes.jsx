import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import { useAuth } from '../store/auth.js';
import Landing from '../pages/Landing.jsx';
import { Login, Register } from '../pages/Auth.jsx';
import Overview from '../pages/Overview.jsx';
import Farms from '../pages/Farms.jsx';
import Soil from '../pages/Soil.jsx';
import { CropPage, YieldPage, FertilizerPage } from '../pages/Predictions.jsx';
import Batch from '../pages/Batch.jsx';
import Explain from '../pages/Explain.jsx';
import Analytics from '../pages/Analytics.jsx';
import History from '../pages/History.jsx';
import { Profile, Admin } from '../pages/Account.jsx';

function Protected({ children, role }) {
  const { accessToken, user } = useAuth();
  if (!accessToken) return <Navigate to="/login" replace />;
  if (role && user?.role !== role) return <Navigate to="/app" replace />;
  return children;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/app" element={<Protected><DashboardLayout /></Protected>}>
        <Route index element={<Overview />} />
        <Route path="farms" element={<Farms />} />
        <Route path="soil" element={<Soil />} />
        <Route path="crop" element={<CropPage />} />
        <Route path="yield" element={<YieldPage />} />
        <Route path="fertilizer" element={<FertilizerPage />} />
        <Route path="batch" element={<Batch />} />
        <Route path="explain" element={<Explain />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="history" element={<History />} />
        <Route path="profile" element={<Profile />} />
        <Route path="admin" element={<Protected role="admin"><Admin /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
