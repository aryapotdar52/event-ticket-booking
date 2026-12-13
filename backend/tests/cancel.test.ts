import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../src/app';
import { createDb } from '../src/db';

const bearer = { type: 'bearer' } as const;
const me = jwt.sign({ id: 1, role: 'user' }, 'test-secret');
const other = jwt.sign({ id: 2, role: 'user' }, 'test-secret');
let app: ReturnType<typeof createApp>;
let db: ReturnType<typeof createDb>;

beforeEach(() => {
  db = createDb(':memory:');
  const add = db.prepare(`INSERT INTO events
    (id, code, name, venue, category, date, price, seats) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  add.run(1, 'A', 'Rock Night', 'City Hall', 'concert', '2030-01-10T18:00:00.000Z', 500, 10);
  add.run(2, 'B', 'Old Show', 'City Hall', 'concert', '2020-01-10T18:00:00.000Z', 500, 10);
  app = createApp(db, 'test-secret');
  // An old booking for a show that already happened
  db.prepare(`INSERT INTO bookings (id, userId, eventId, tickets, totalPrice, bookedAt, status)
    VALUES (50, 1, 2, 1, 500, '2019-12-01T10:00:00.000Z', 'confirmed')`).run();
});

const book = async (token = me) =>
  (await request(app).post('/api/events/1/book').auth(token, bearer).send({ tickets: 2 })).body.id;
const cancel = (id: number, token = me) =>
  request(app).post(`/api/bookings/${id}/cancel`).auth(token, bearer);
const seats = () =>
  (db.prepare('SELECT seats FROM events WHERE id = 1').get() as { seats: number }).seats;

describe('my bookings and cancel', () => {
  it('lists only my bookings', async () => {
    await book();
    await book(other);
    const res = await request(app).get('/api/bookings/me').auth(me, bearer);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].eventName).toBeTruthy();
  });
  it('cancels and gives the seats back', async () => {
    const res = await cancel(await book());
    expect(res.body.status).toBe('cancelled');
    expect(seats()).toBe(10);
  });
  it('stops another user from cancelling', async () => {
    expect((await cancel(await book(), other)).status).toBe(403);
    expect(seats()).toBe(8);
  });
  it('cannot cancel twice', async () => {
    const id = await book();
    await cancel(id);
    expect((await cancel(id)).status).toBe(400);
    expect(seats()).toBe(10);
  });
  it('cannot cancel after the event starts', async () => {
    expect((await cancel(50)).status).toBe(400);
  });
  it('says when a booking is not found', async () => {
    expect((await cancel(999)).body.error).toBe('Booking not found');
  });
  it('needs a login', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });
});