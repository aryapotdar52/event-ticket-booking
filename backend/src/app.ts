import { bookingRoutes } from './bookings';
import { requireLogin } from './auth';
import { eventRoutes } from './events';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Database } from 'better-sqlite3';

export function createApp(db: Database, secret: string) {
  const app = express();
  app.use(express.json());

  // Sign up
  app.post('/api/auth/register', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || !email.includes('@') ||
        typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Valid email and 6+ character password required' });
    }
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    db.prepare('INSERT INTO users (email, password) VALUES (?, ?)')
      .run(email, bcrypt.hashSync(password, 10));
    res.status(201).json({ message: 'Registered' });
  });

  // Log in
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email)) as
      { id: number; password: string; role: string } | undefined;
    if (!user || !bcrypt.compareSync(String(password), user.password)) {
      return res.status(401).json({ error: 'Wrong email or password' });
    }
    res.json({ token: jwt.sign({ id: user.id, role: user.role }, secret, { expiresIn: '1d' }) });
  });

    app.use('/api/events', requireLogin(secret), eventRoutes(db));

      app.use('/api/bookings', requireLogin(secret), bookingRoutes(db));

  return app;
}