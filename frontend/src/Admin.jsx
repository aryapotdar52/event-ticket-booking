import { useEffect, useState } from 'react';
import { api } from './api';

const box = 'rounded-lg border border-gray-300 bg-white p-2';
const button = 'rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white';
const categories = ['concert', 'conference', 'sports', 'theatre'];

// The date box needs local time, not UTC
const toLocal = (iso) => {
  const d = new Date(iso);
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function Admin() {
  const [events, setEvents] = useState([]);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');

  const load = () => api('/events').then(setEvents).catch((e) => setMessage(e.message));
  useEffect(() => { load(); }, []);

  // Runs an action, shows the result and reloads the list
  async function run(action, done) {
    try {
      await action();
      setMessage(done);
      load();
      return true;
    } catch (e) {
      setMessage(e.message);
      return false;
    }
  }

  async function save(e) {
    e.preventDefault();
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    const body = { ...data, price: Number(data.price), seats: Number(data.seats),
      date: new Date(data.date).toISOString() };
    const ok = await run(() => api(editing ? `/events/${editing.id}` : '/events',
      { method: editing ? 'PUT' : 'POST', body }), 'Saved ✅');
    if (ok) {
      setEditing(null);
      form.reset();
    }
  }

  function addSeats(e, id) {
    e.preventDefault();
    const seats = Number(new FormData(e.target).get('seats'));
    run(() => api(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }), 'Seats added ✅');
  }

  const field = (name, placeholder, type = 'text') => (
    <input className={box} name={name} type={type} placeholder={placeholder} required
      min={type === 'number' ? 0 : undefined}
      step={name === 'price' ? 'any' : undefined}
      defaultValue={editing ? (name === 'date' ? toLocal(editing.date) : editing[name]) : ''} />
  );

  return (
    <main className="mx-auto mt-8 max-w-5xl space-y-6">
      <form key={editing?.id ?? 'new'} onSubmit={save} className="grid gap-2 sm:grid-cols-2">
        <h2 className="text-xl font-bold sm:col-span-2">{editing ? 'Edit event' : 'Add event'}</h2>
        {field('code', 'Event code')}
        {field('name', 'Name')}
        {field('venue', 'Venue')}
        <select className={box} name="category" defaultValue={editing?.category}>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        {field('date', 'Date', 'datetime-local')}
        {field('price', 'Price', 'number')}
        {field('seats', 'Seats', 'number')}
        <button className={button}>Save</button>
        {editing && <button type="button" onClick={() => setEditing(null)}>Stop editing</button>}
      </form>
      {message && <p className="font-semibold">{message}</p>}
      {events.map((event) => (
        <div key={event.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow">
          <p className="grow"><b>{event.name}</b> ({event.code}) · {event.seats} seats</p>
          <form onSubmit={(e) => addSeats(e, event.id)} className="flex gap-2">
            <input className={`${box} w-24`} name="seats" type="number" min="1" placeholder="Seats" required />
            <button className={button}>Add seats</button>
          </form>
          <button onClick={() => setEditing(event)}>Edit</button>
          <button className="text-red-600"
            onClick={() => run(() => api(`/events/${event.id}`, { method: 'DELETE' }), 'Deleted ✅')}>
            Delete
          </button>
        </div>
      ))}
    </main>
  );
}