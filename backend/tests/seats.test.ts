import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, it, expect, beforeEach } from 'vitest';
import { createApp } from '../src/app';
import { createDb } from '../src/db';

const admin = jwt.sign({ id: 1, role: 'admin' }, 'test-secret');
const user = jwt.sign({ id: 2, role: 'user' }, 'test-secret');
let app: ReturnType<typeof createApp>;
let db: ReturnType<typeof createDb>;

beforeEach(() => {
  db = createDb(':memory:');
  db.prepare(`INSERT INTO events (id, code, name, venue, category, date, price, seats)
    VALUES (1, 'A', 'Rock Night', 'City Hall', 'concert', '2030-01-10T18:00:00.000Z', 500, 10)`).run();
  app = createApp(db, 'test-secret');
});

const addSeats = (seats: unknown, token = admin, id = 1) =>
  request(app).post(`/api/events/${id}/add-seats`)
    .auth(token, { type: 'bearer' }).send({ seats });
const seatsLeft = () =>
  (db.prepare('SELECT seats FROM events WHERE id = 1').get() as { seats: number }).seats;

describe('add seats', () => {
  it('lets the admin add seats', async () => {
    const res = await addSeats(50);
    expect(res.status).toBe(200);
    expect(res.body.seats).toBe(60);
  });
  it('stops a normal user', async () => {
    expect((await addSeats(50, user)).status).toBe(403);
    expect(seatsLeft()).toBe(10);
  });
  it.each([0, -1, 1.5, '5'])('rejects a seat count of %j', async (seats) => {
    expect((await addSeats(seats)).status).toBe(400);
    expect(seatsLeft()).toBe(10);
  });
  it('says when an event is not found', async () => {
    expect((await addSeats(5, admin, 999)).body.error).toBe('Event not found');
  });
});