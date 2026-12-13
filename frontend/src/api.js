// Sends a request to the backend, with the login token if we have one
export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(`/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && token) {
    localStorage.removeItem('token');
    location.reload();
  }
  if (!res.ok) throw new Error(data?.error ?? 'Cannot reach the server');
  return data;
}