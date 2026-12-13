import type { Request, Response } from 'express';
import type { Database } from 'better-sqlite3';

export const bookEvent = (db: Database) => (req: Request, res: Response) => {
  const { tickets } = req.body ?? {};
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id) as
    { id: number; date: string; price: number; seats: number } | undefined;
  const fail = (status: number, error: string) => res.status(status).json({ error });

  if (!event) return fail(404, 'Event not found');
  if (!Number.isInteger(tickets) || tickets < 1) {
    return fail(400, 'Tickets must be a whole number, 1 or more');
  }
  if (event.date <= new Date().toISOString()) return fail(400, 'Event has already started');
  if (tickets > event.seats) return fail(400, 'Not enough seats');

  // Both changes happen together, or neither happens
  const booking = db.transaction(() => {
    db.prepare('UPDATE events SET seats = seats - ? WHERE id = ?').run(tickets, event.id);
    return db.prepare(`INSERT INTO bookings
      (userId, eventId, tickets, totalPrice, bookedAt, status)
      VALUES (?, ?, ?, ?, ?, 'confirmed') RETURNING *`)
      .get(res.locals.user.id, event.id, tickets, event.price * tickets, new Date().toISOString());
  })();

  res.status(201).json(booking);
};