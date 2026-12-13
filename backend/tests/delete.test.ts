import request from 'supertest';
import jwt from 'jsonwebtoken';
import { it, expect } from 'vitest';
import { createApp } from '../src/app';
import { createDb } from '../src/db';

it('does not delete an event that has bookings', async () => {
  const db = createDb(':memory:');
  db.prepare(`INSERT INTO events (id, code, name, venue, category, date, price, seats)
    VALUES (1, 'A', 'Rock Night', 'City Hall', 'concert', '2030-01-10T18:00:00.000Z', 500, 10)`).run();
  db.prepare(`INSERT INTO bookings (userId, eventId, tickets, totalPrice, bookedAt, status)
    VALUES (2, 1, 1, 500, '2026-01-01T10:00:00.000Z', 'confirmed')`).run();
  const app = createApp(db, 'test-secret');
  const admin = jwt.sign({ id: 1, role: 'admin' }, 'test-secret');

  const res = await request(app).delete('/api/events/1').auth(admin, { type: 'bearer' });

  expect(res.status).toBe(409);
});