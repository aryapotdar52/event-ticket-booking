import { createApp } from './app';
import { createDb } from './db';

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error('JWT_SECRET is missing');

createApp(createDb('tickets.db'), secret)
  .listen(3000, () => console.log('Running on http://localhost:3000'));