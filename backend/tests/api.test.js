import request from 'supertest';
import app from '../src/app.js';

describe('API (no database needed)', () => {
  test('health', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
  });
  test('protected routes need a token', async () => {
    expect((await request(app).get('/api/v1/farms')).status).toBe(401);
    expect((await request(app).post('/api/v1/predictions/crop').send({})).status).toBe(401);
  });
  test('register validates input', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ email: 'bad', password: '1' });
    expect(res.status).toBe(422);
  });
  test('unknown route outside the API prefix is 404', async () => {
    expect((await request(app).get('/nope')).status).toBe(404);
  });
});
