import { useEffect, useState } from 'react';
import { api } from './api';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');

  const load = () => api('/bookings/me').then(setBookings).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function cancel(id) {
    setError('');
    try {
      await api(`/bookings/${id}/cancel`, { method: 'POST' });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <main className="mx-auto mt-8 max-w-3xl space-y-4">
      <h2 className="text-xl font-bold">My Bookings</h2>
      {error && <p className="text-red-600">{error}</p>}
      {bookings.length === 0 && <p>No bookings yet</p>}
      {bookings.map((b) => (
        <div key={b.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow">
          <div className="grow">
            <p className="font-bold">{b.eventName}</p>
            <p>Event: {new Date(b.eventDate).toLocaleString()}</p>
            <p>{b.tickets} tickets · ₹{b.totalPrice} · {b.status}</p>
            <p className="text-sm text-gray-500">Booked on {new Date(b.bookedAt).toLocaleString()}</p>
          </div>
          {b.status === 'confirmed' && new Date(b.eventDate) > new Date() && (
            <button className="rounded-lg bg-red-600 px-4 py-2 text-white" onClick={() => cancel(b.id)}>
              Cancel
            </button>
          )}
        </div>
      ))}
    </main>
  );
}