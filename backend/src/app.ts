import express from 'express';
import type { Database } from 'better-sqlite3';

export function createApp(db: Database, secret: string) {
  const app = express();
  app.use(express.json());
  return app;
}