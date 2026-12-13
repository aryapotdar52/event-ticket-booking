import { useEffect, useState } from 'react';
import { api } from './api';

const categories = ['concert', 'conference', 'sports', 'theatre'];
const box = 'rounded-lg border border-gray-300 bg-white p-2';
const button = 'rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white disabled:bg-gray-400';

// One show, with its Book button
function EventCard({ event, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [message, setMessage] = useState('');
  const started = new Date(event.date) <= new Date();
  const closed = event.seats === 0 ? 'Sold out' : started ? 'Started' : '';

  async function book(e) {
    e.preventDefault();
    try {
      await api(`/events/${event.id}/book`, { method: 'POST', body: { tickets: Number(tickets) } });
      setMessage('Booked! 🎉');
      onBooked();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <div className="space-y-2 rounded-2xl bg-white p-5 shadow">
      <p className="text-sm uppercase text-indigo-600">{event.category}</p>
      <h3 className="text-xl font-bold">{event.name}</h3>
      <p>📍 {event.venue}</p>
      <p>📅 {new Date(event.date).toLocaleString()}</p>
      <p>₹{event.price} · {event.seats} seats left</p>
      <form onSubmit={book} className="flex gap-2">
        <input className={`${box} w-20`} type="number" min="1" max={event.seats}
          value={tickets} onChange={(e) => setTickets(e.target.value)} disabled={!!closed} />
        <button className={button} disabled={!!closed}>{closed || 'Book'}</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}

export default function Events() {
  const [events, setEvents] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const load = () =>
    api(`/events/search?${query}`).then(setEvents).catch((err) => setError(err.message));
  useEffect(() => { load(); }, [query]);

  function search(e) {
    e.preventDefault();
    setError('');
    setQuery(new URLSearchParams(new FormData(e.target)).toString());
  }

  return (
    <main className="mx-auto mt-8 max-w-5xl space-y-6">
      <form onSubmit={search} className="grid gap-2 sm:grid-cols-4">
        <input className={box} name="name" placeholder="Name" />
        <input className={box} name="venue" placeholder="Venue" />
        <select className={box} name="category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input className={box} name="minPrice" type="number" placeholder="Min price" />
        <input className={box} name="maxPrice" type="number" placeholder="Max price" />
        <input className={box} name="from" type="date" title="From date" />
        <input className={box} name="to" type="date" title="To date" />
        <div className="flex gap-2">
          <button className={button}>Search</button>
          <button type="reset" onClick={() => setQuery('')}>Clear</button>
        </div>
      </form>
      {error && <p className="text-red-600">{error}</p>}
      {events.length === 0 && <p className="text-center">No events found</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => <EventCard key={event.id} event={event} onBooked={load} />)}
      </div>
    </main>
  );
}