import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../src/app';
import { createDb } from '../src/db';

const token = jwt.sign({ id: 1, role: 'user' }, 'test-secret');
let app: ReturnType<typeof createApp>;
let db: ReturnType<typeof createDb>;

beforeEach(() => {
  db = createDb(':memory:');
  const add = db.prepare(`INSERT INTO events
    (id, code, name, venue, category, date, price, seats) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  add.run(1, 'A', 'Rock Night', 'City Hall', 'concert', '2030-01-10T18:00:00.000Z', 500, 10);
  add.run(2, 'B', 'Old Show', 'City Hall', 'concert', '2020-01-10T18:00:00.000Z', 500, 10);
  app = createApp(db, 'test-secret');
});

const book = (id: number, tickets: unknown) =>
  request(app).post(`/api/events/${id}/book`)
    .auth(token, { type: 'bearer' }).send({ tickets });
const seats = (id: number) =>
  (db.prepare('SELECT seats FROM events WHERE id = ?').get(id) as { seats: number }).seats;

describe('booking', () => {
  it('books tickets and reduces seats', async () => {
    const res = await book(1, 2);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      userId: 1, eventId: 1, tickets: 2, totalPrice: 1000, status: 'confirmed',
    });
    expect(res.body.bookedAt).toBeTruthy();
    expect(seats(1)).toBe(8);
  });
  it.each([0, -1, 1.5, '2'])('rejects a ticket count of %j', async (tickets) => {
    expect((await book(1, tickets)).status).toBe(400);
    expect(seats(1)).toBe(10);
  });
  it('rejects more tickets than seats', async () => {
    expect((await book(1, 11)).status).toBe(400);
    expect(seats(1)).toBe(10);
  });
  it('rejects a past event', async () => {
    expect((await book(2, 1)).status).toBe(400);
    expect(seats(2)).toBe(10);
  });
  it('says when an event is not found', async () => {
    expect((await book(999, 1)).body.error).toBe('Event not found');
  });
  it('needs a login', async () => {
    const res = await request(app).post('/api/events/1/book').send({ tickets: 1 });
    expect(res.status).toBe(401);
  });
});