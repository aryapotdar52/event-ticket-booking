import MyBookings from './MyBookings';
import { useState } from 'react';
import Auth from './Auth';
import Events from './Events';
import Admin from './Admin';

// The token tells us if this person is the boss
const roleOf = (token) =>
  JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role;

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [page, setPage] = useState('events');

  function changeToken(value) {
    if (value) localStorage.setItem('token', value);
    else localStorage.removeItem('token');
    setToken(value);
    setPage('events');
  }

  return (
    <div className="min-h-screen bg-indigo-50 p-4">
      <header className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-indigo-600">🎟️ My Ticket Shop</h1>
        {token && (
          <nav className="flex gap-4">
            <button onClick={() => setPage('events')}>Events</button>
                        <button onClick={() => setPage('bookings')}>My Bookings</button>
            {roleOf(token) === 'admin' && <button onClick={() => setPage('admin')}>Manage</button>}
            <button onClick={() => changeToken(null)}>Log out</button>
          </nav>
        )}
      </header>
      {!token ? <Auth onLogin={changeToken} />
        : page === 'admin' ? <Admin />
                : page === 'bookings' ? <MyBookings />
        : <Events />}
    </div>
  );
}