import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

async function call(path, { method = 'POST', body } = {}) {
  let res;
  try {
    res = await fetch(`${env.mlUrl}/internal/v1${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Service-Token': env.mlToken },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new AppError(502, 'ML service is unreachable');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 503) throw new AppError(503, data.detail || 'Model not available');
  if (res.status === 422) throw new AppError(422, 'ML service rejected the input', data.detail);
  if (!res.ok) throw new AppError(502, 'ML service error');
  return data;
}

export const ml = {
  predict: (type, features) => call(`/predict/${type}`, { body: features }),
  explain: (type, features) => call(`/explain/${type}`, { body: features }),
  models: () => call('/models', { method: 'GET' }),
};
