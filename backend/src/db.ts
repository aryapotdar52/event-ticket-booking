import Database from 'better-sqlite3';

export function createDb(file: string) {
  const db = new Database(file);
  db.exec(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user'
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    venue TEXT NOT NULL,
    category TEXT NOT NULL,
    date TEXT NOT NULL,
    price REAL NOT NULL,
    seats INTEGER NOT NULL
  )`);
    db.exec(`CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY,
    userId INTEGER NOT NULL,
    eventId INTEGER NOT NULL,
    tickets INTEGER NOT NULL,
    totalPrice REAL NOT NULL,
    bookedAt TEXT NOT NULL,
    status TEXT NOT NULL
  )`);
  return db;
}