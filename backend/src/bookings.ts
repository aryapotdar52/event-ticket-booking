import { Router, type Request, type Response } from 'express';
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


export function bookingRoutes(db: Database) {
  const router = Router();

  router.get('/me', (_req, res) => {
    res.json(db.prepare(`SELECT b.*, e.name AS eventName, e.date AS eventDate
      FROM bookings b JOIN events e ON e.id = b.eventId
      WHERE b.userId = ? ORDER BY b.id DESC`).all(res.locals.user.id));
  });

  router.post('/:id/cancel', (req, res) => {
    const booking = db.prepare(`SELECT b.*, e.date AS eventDate
      FROM bookings b JOIN events e ON e.id = b.eventId WHERE b.id = ?`).get(req.params.id) as
      { id: number; userId: number; eventId: number; tickets: number;
        status: string; eventDate: string } | undefined;
    const fail = (status: number, error: string) => res.status(status).json({ error });

    if (!booking) return fail(404, 'Booking not found');
    if (booking.userId !== res.locals.user.id) return fail(403, 'This is not your booking');
    if (booking.status === 'cancelled') return fail(400, 'Already cancelled');
    if (booking.eventDate <= new Date().toISOString()) return fail(400, 'Event has already started');

    // Cancel and return the seats together
    db.transaction(() => {
      db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(booking.id);
      db.prepare('UPDATE events SET seats = seats + ? WHERE id = ?')
        .run(booking.tickets, booking.eventId);
    })();

    res.json(db.prepare('SELECT * FROM bookings WHERE id = ?').get(booking.id));
  });

  return router;
}