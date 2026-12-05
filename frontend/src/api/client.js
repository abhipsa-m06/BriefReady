const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getStoredToken() {
  return localStorage.getItem('briefready_token') || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('briefready_token', token);
  } else {
    localStorage.removeItem('briefready_token');
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      'Unable to reach BriefReady backend API. Ensure the backend server is running on port 5000.'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message =
      data?.error ||
      (response.status >= 500 && !data
        ? 'Backend server is unreachable or returned an unexpected 500 error. Ensure the backend is running on port 5000.'
        : `Request failed with status ${response.status}`);
    const err = new Error(message);
    err.status = response.status;
    err.details = data?.details || null;
    throw err;
  }

  return data;
}
