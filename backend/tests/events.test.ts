import request from 'supertest';
import bcrypt from 'bcryptjs';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../src/app';
import { createDb } from '../src/db';

const event = {
  code: 'EV1', name: 'Rock Night', venue: 'City Hall', category: 'concert',
  date: '2030-01-01T18:00:00.000Z', price: 500, seats: 100,
};

let app: ReturnType<typeof createApp>;
let admin: string;
let user: string;

const bearer = { type: 'bearer' } as const;
const add = (body: object, token = admin) =>
  request(app).post('/api/events').auth(token, bearer).send(body);
const list = () => request(app).get('/api/events').auth(user, bearer);
const login = async (email: string) =>
  (await request(app).post('/api/auth/login').send({ email, password: 'secret123' })).body.token;

beforeEach(async () => {
  const db = createDb(':memory:');
  app = createApp(db, 'test-secret');
  const insert = db.prepare('INSERT INTO users (email, password, role) VALUES (?, ?, ?)');
  insert.run('admin@test.com', bcrypt.hashSync('secret123', 10), 'admin');
  insert.run('user@test.com', bcrypt.hashSync('secret123', 10), 'user');
  admin = await login('admin@test.com');
  user = await login('user@test.com');
});

describe('events', () => {
  it('needs a login', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
  });
  it('stops a normal user from adding', async () => {
    expect((await add(event, user)).status).toBe(403);
  });
  it('lets the admin add', async () => {
    const res = await add(event);
    expect(res.status).toBe(201);
    expect(res.body.id).toBeTruthy();
  });
  it('rejects a repeated event code', async () => {
    await add(event);
    expect((await add(event)).status).toBe(409);
  });
  it('rejects missing details', async () => {
    expect((await add({ name: 'Only a name' })).status).toBe(400);
  });
  it('lists only upcoming events', async () => {
    await add(event);
    await add({ ...event, code: 'OLD', date: '2020-01-01T18:00:00.000Z' });
    const res = await list();
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
  it('lets the admin update', async () => {
    const { id } = (await add(event)).body;
    const res = await request(app).put(`/api/events/${id}`).auth(admin, bearer)
      .send({ ...event, name: 'Jazz Night' });
    expect(res.body.name).toBe('Jazz Night');
  });
  it('rejects an update to a used code', async () => {
    await add(event);
    const { id } = (await add({ ...event, code: 'EV2' })).body;
    const res = await request(app).put(`/api/events/${id}`).auth(admin, bearer).send(event);
    expect(res.status).toBe(409);
  });
  it('lets the admin delete', async () => {
    const { id } = (await add(event)).body;
    const res = await request(app).delete(`/api/events/${id}`).auth(admin, bearer);
    expect(res.status).toBe(204);
    expect((await list()).body).toHaveLength(0);
  });
  it('says when an event is not found', async () => {
    const res = await request(app).delete('/api/events/999').auth(admin, bearer);
    expect(res.body.error).toBe('Event not found');
  });
});