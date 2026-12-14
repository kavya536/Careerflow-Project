const BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function api(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.message || 'Request failed', response.status, data.errors);
  }
  return data;
}

export const authApi = {
  register: (payload) => api('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => api('/auth/login', { method: 'POST', body: payload }),
  me: (token) => api('/auth/me', { token }),
};

export const applicationApi = {
  list: (token, query) => api(`/applications?${new URLSearchParams(query)}`, { token }),
  get: (token, id) => api(`/applications/${id}`, { token }),
  create: (token, body) => api('/applications', { method: 'POST', token, body }),
  update: (token, id, body) => api(`/applications/${id}`, { method: 'PUT', token, body }),
  updateStatus: (token, id, status) =>
    api(`/applications/${id}/status`, { method: 'PATCH', token, body: { status } }),
  remove: (token, id) => api(`/applications/${id}`, { method: 'DELETE', token }),
};

export const interviewApi = {
  list: (token, query = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const suffix = params.toString() ? `?${params}` : '';
    return api(`/interviews${suffix}`, { token });
  },
  get: (token, id) => api(`/interviews/${id}`, { token }),
  create: (token, body) => api('/interviews', { method: 'POST', token, body }),
  update: (token, id, body) => api(`/interviews/${id}`, { method: 'PUT', token, body }),
  remove: (token, id) => api(`/interviews/${id}`, { method: 'DELETE', token }),
};

export const dashboardApi = {
  get: (token) => api('/dashboard', { token }),
};
