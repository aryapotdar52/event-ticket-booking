import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';

// Only logged-in people can pass
export const requireLogin = (secret: string) =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '') ?? '';
      res.locals.user = jwt.verify(token, secret);
      next();
    } catch {
      res.status(401).json({ error: 'Please log in' });
    }
  };

// Only the boss can pass
export function requireAdmin(_req: Request, res: Response, next: NextFunction) {
  if (res.locals.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin only' });
  }
  next();
}