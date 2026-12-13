import bcrypt from 'bcryptjs';
import { createDb } from './db';

// Usage: tsx src/make-admin.ts <email> <password>
const [email, password] = process.argv.slice(2);
if (!email?.includes('@') || !password || password.length < 6) {
  throw new Error('Give an email and a password of 6 or more characters');
}

createDb('tickets.db')
  .prepare(`INSERT INTO users (email, password, role) VALUES (?, ?, 'admin')
    ON CONFLICT(email) DO UPDATE SET password = excluded.password, role = 'admin'`)
  .run(email, bcrypt.hashSync(password, 10));

console.log(`${email} is now an admin`);