import request from 'supertest';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../src/app';
import { createDb } from '../src/db';

const user = { email: 'a@test.com', password: 'secret123' };
let app: ReturnType<typeof createApp>;
beforeEach(() => { app = createApp(createDb(':memory:'), 'test-secret'); });

describe('auth', () => {
  it('registers a user', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(201);
  });
  it('rejects a duplicate email', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(409);
  });
  it('gives a token on login', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/login').send(user);
    expect(res.body.token).toBeTruthy();
  });
  it('rejects a wrong password', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/login').send({ ...user, password: 'wrong123' });
    expect(res.status).toBe(401);
  });
});