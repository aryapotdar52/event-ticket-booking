import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../src/app';
import { createDb } from '../src/db';

const token = jwt.sign({ id: 1, role: 'user' }, 'test-secret');
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  const db = createDb(':memory:');
  const add = db.prepare(`INSERT INTO events
    (code, name, venue, category, date, price, seats) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  add.run('A', 'Rock Night', 'City Hall', 'concert', '2030-01-10T18:00:00.000Z', 500, 100);
  add.run('B', 'Tech Summit', 'Expo Centre', 'conference', '2030-03-05T09:00:00.000Z', 2000, 50);
  app = createApp(db, 'test-secret');
});

const codes = async (query: string) => {
  const res = await request(app).get(`/api/events/search?${query}`)
    .auth(token, { type: 'bearer' });
  expect(res.status).toBe(200);
  return res.body.map((e: { code: string }) => e.code);
};

describe('search', () => {
  it('finds by name', async () => expect(await codes('name=rock')).toEqual(['A']));
  it('finds by venue', async () => expect(await codes('venue=expo')).toEqual(['B']));
  it('finds by category', async () => expect(await codes('category=concert')).toEqual(['A']));
  it('finds by date range', async () =>
    expect(await codes('from=2030-03-01&to=2030-03-05')).toEqual(['B']));
  it('finds by price range', async () =>
    expect(await codes('minPrice=100&maxPrice=600')).toEqual(['A']));
});