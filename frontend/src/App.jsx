import Events from './Events';
import { useState } from 'react';
import Auth from './Auth';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));

  function changeToken(value) {
    if (value) localStorage.setItem('token', value);
    else localStorage.removeItem('token');
    setToken(value);
  }

  return (
    <div className="min-h-screen bg-indigo-50 p-4">
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <h1 className="text-2xl font-bold text-indigo-600">🎟️ My Ticket Shop</h1>
        {token && <button onClick={() => changeToken(null)}>Log out</button>}
      </header>
      {token
                ? <Events />
        : <Auth onLogin={changeToken} />}
    </div>
  );
}