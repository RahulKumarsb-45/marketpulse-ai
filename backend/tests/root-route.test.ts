import request from 'supertest';
import { createApp } from '../src/app';

describe('Root route', () => {
  const app = createApp();

  it('GET / returns API status metadata without touching /api/* routes', async () => {
    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'MarketPulse AI API is running',
      health: '/api/health',
    });
  });

  it('GET /unknown still returns 404 NOT_FOUND', async () => {
    const res = await request(app).get('/nonexistent-endpoint');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Endpoint not found',
      },
    });
  });
});
