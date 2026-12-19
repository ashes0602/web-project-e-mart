const API_BASE = import.meta.env.VITE_API_URL || '/api';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || new URL(API_BASE, window.location.origin).origin;

export function assetUrl(path) {
  if (!path || /^(?:[a-z]+:)?\/\//i.test(path) || path.startsWith('data:')) return path;
  return new URL(path, new URL(API_BASE, window.location.origin).origin).toString();
}

export function getToken() {
  return localStorage.getItem('ms_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('ms_token', token);
  else localStorage.removeItem('ms_token');
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body:
      options.body && !isFormData && typeof options.body !== 'string'
        ? JSON.stringify(options.body)
        : options.body,
  });

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/csv')) {
    const text = await res.text();
    if (!res.ok) throw new Error('Failed to download report');
    return text;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data.details && Array.isArray(data.details)
        ? `${data.message}: ${data.details.map((d) => d.message).join(', ')}`
        : data.message || 'Request failed';
    throw new Error(msg);
  }
  return data;
}

export async function downloadCsvReport(path, filename) {
  const csv = await apiFetch(path);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
