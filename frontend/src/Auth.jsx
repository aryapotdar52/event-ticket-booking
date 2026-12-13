import { useState } from 'react';
import { api } from './api';

export default function Auth({ onLogin }) {
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    const body = Object.fromEntries(new FormData(e.target));
    try {
      if (isNew) await api('/auth/register', { method: 'POST', body });
      const { token } = await api('/auth/login', { method: 'POST', body });
      onLogin(token);
    } catch (err) {
      setError(err.message);
    }
  }

  const input = 'w-full rounded-lg border border-gray-300 p-3';

  return (
    <form onSubmit={submit} className="mx-auto mt-16 max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow-lg">
      <h2 className="text-2xl font-bold">{isNew ? 'Create account' : 'Log in'}</h2>
      <input className={input} name="email" type="email" placeholder="Email" required />
      <input className={input} name="password" type="password" placeholder="Password" minLength={6} required />
      {error && <p className="text-red-600">{error}</p>}
      <button className="w-full rounded-lg bg-indigo-600 p-3 font-semibold text-white">
        {isNew ? 'Sign up' : 'Log in'}
      </button>
      <button type="button" className="w-full text-indigo-600" onClick={() => setIsNew(!isNew)}>
        {isNew ? 'I already have an account' : 'Create a new account'}
      </button>
    </form>
  );
}