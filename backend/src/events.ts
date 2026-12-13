import { bookEvent } from './bookings';
import { Router } from 'express';
import type { Database } from 'better-sqlite3';
import { requireAdmin } from './auth';

const isText = (v: unknown) => typeof v === 'string' && v.trim() !== '';

// Returns clean event details, or null if something is wrong
function readEvent(body: any) {
  const { code, name, venue, category, date, price, seats } = body ?? {};
  const valid = [code, name, venue, category, date].every(isText)
    && !Number.isNaN(Date.parse(date))
    && typeof price === 'number' && price >= 0
    && Number.isInteger(seats) && seats >= 0;
  if (!valid) return null;
  return { code, name, venue, category, date: new Date(date).toISOString(), price, seats };
}
// Each search word and the rule it adds
const searchFilters: Record<string, string> = {
  name: "name LIKE '%' || ? || '%'",
  venue: "venue LIKE '%' || ? || '%'",
  category: 'lower(category) = lower(?)',
  from: 'substr(date, 1, 10) >= ?',
  to: 'substr(date, 1, 10) <= ?',
  minPrice: 'price >= CAST(? AS REAL)',
  maxPrice: 'price <= CAST(? AS REAL)',
};

export function eventRoutes(db: Database) {
  const router = Router();
  const find = (id: unknown) => db.prepare('SELECT * FROM events WHERE id = ?').get(id);
  const codeUsed = (code: string, exceptId: unknown = 0) =>
    db.prepare('SELECT id FROM events WHERE code = ? AND id != ?').get(code, exceptId);
    router.get('/search', (req, res) => {
    const where = ['date > ?'];
    const values = [new Date().toISOString()];
    for (const [key, rule] of Object.entries(searchFilters)) {
      const value = req.query[key];
      if (typeof value === 'string' && value !== '') {
        where.push(rule);
        values.push(value);
      }
    }
    res.json(db.prepare(`SELECT * FROM events WHERE ${where.join(' AND ')} ORDER BY date`)
      .all(...values));
  });

  router.get('/', (_req, res) => {
    res.json(db.prepare('SELECT * FROM events WHERE date > ? ORDER BY date')
      .all(new Date().toISOString()));
  });

  router.post('/', requireAdmin, (req, res) => {
    const event = readEvent(req.body);
    if (!event) return res.status(400).json({ error: 'Missing or wrong event details' });
    if (codeUsed(event.code)) return res.status(409).json({ error: 'Event code already exists' });
    const { lastInsertRowid } = db.prepare(`INSERT INTO events
      (code, name, venue, category, date, price, seats)
      VALUES (@code, @name, @venue, @category, @date, @price, @seats)`).run(event);
    res.status(201).json(find(lastInsertRowid));
  });

  router.put('/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    if (!find(id)) return res.status(404).json({ error: 'Event not found' });
    const event = readEvent(req.body);
    if (!event) return res.status(400).json({ error: 'Missing or wrong event details' });
    if (codeUsed(event.code, id)) return res.status(409).json({ error: 'Event code already exists' });
    db.prepare(`UPDATE events SET code=@code, name=@name, venue=@venue,
      category=@category, date=@date, price=@price, seats=@seats WHERE id=@id`)
      .run({ ...event, id });
    res.json(find(id));
  });

  router.delete('/:id', requireAdmin, (req, res) => {
        if (db.prepare('SELECT id FROM bookings WHERE eventId = ?').get(req.params.id)) {
      return res.status(409).json({ error: 'This event has bookings, so it cannot be deleted' });
    }
    const { changes } = db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);
    if (!changes) return res.status(404).json({ error: 'Event not found' });
    res.status(204).end();
  });

    router.post('/:id/book', bookEvent(db));

      router.post('/:id/add-seats', requireAdmin, (req, res) => {
    const { id } = req.params;
    const { seats } = req.body ?? {};
    if (!find(id)) return res.status(404).json({ error: 'Event not found' });
    if (!Number.isInteger(seats) || seats < 1) {
      return res.status(400).json({ error: 'Seats must be a whole number, 1 or more' });
    }
    db.prepare('UPDATE events SET seats = seats + ? WHERE id = ?').run(seats, id);
    res.json(find(id));
  });

  return router;
}