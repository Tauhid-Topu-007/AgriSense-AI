import axios from 'axios';
import { useAuth } from '../store/auth.js';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
export const api = axios.create({ baseURL });

api.interceptors.request.use((cfg) => {
  const t = useAuth.getState().accessToken;
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

let refreshing = null;
api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const { config, response } = err;
    const { refreshToken, setSession, clear } = useAuth.getState();
    if (response?.status === 401 && refreshToken && !config._retried && !config.url.includes('/auth/')) {
      config._retried = true;
      try {
        refreshing ||= axios.post(`${baseURL}/auth/refresh`, { refreshToken }).finally(() => (refreshing = null));
        const { data } = await refreshing;
        setSession(data);
        config.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(config);
      } catch {
        clear();
      }
    }
    return Promise.reject(err);
  }
);

export const errorText = (e) => {
  const d = e?.response?.data;
  if (d?.details?.length) return `${d.error}: ${d.details.map((x) => x.message || x).join(', ')}`;
  return d?.error || e?.message || 'Something went wrong';
};
