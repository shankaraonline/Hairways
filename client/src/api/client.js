const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const TOKEN_KEY = 'salon_admin_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (options.auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Public / Front View
  getServerDate: () => request('/api/entries/server-date'),
  getPublicEmployees: () => request('/api/employees/public'),
  getRoles: () => request('/api/roles'),
  getTodayEntries: () => request('/api/entries/today'),
  submitFrontEntry: (payload) =>
    request('/api/entries/front', { method: 'POST', body: JSON.stringify(payload) }),

  // Auth
  login: (username, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: () => request('/api/auth/me', { auth: true }),

  // Admin: Roles
  createRole: (name) =>
    request('/api/roles', { method: 'POST', auth: true, body: JSON.stringify({ name }) }),
  deleteRole: (id) =>
    request(`/api/roles/${id}`, { method: 'DELETE', auth: true }),

  // Admin: Employees
  getEmployees: () => request('/api/employees', { auth: true }),
  createEmployee: (payload) =>
    request('/api/employees', { method: 'POST', auth: true, body: JSON.stringify(payload) }),
  updateEmployee: (id, payload) =>
    request(`/api/employees/${id}`, { method: 'PUT', auth: true, body: JSON.stringify(payload) }),
  deleteEmployee: (id) =>
    request(`/api/employees/${id}`, { method: 'DELETE', auth: true }),

  // Admin: Entries & Missed Entries
  getEntries: (from, to) =>
    request(`/api/entries?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, {
      auth: true,
    }),
  createAdminEntry: (payload) =>
    request('/api/entries/admin', { method: 'POST', auth: true, body: JSON.stringify(payload) }),
  deleteEntry: (id) =>
    request(`/api/entries/${id}`, { method: 'DELETE', auth: true }),

  // Admin: Dashboard & Payroll
  getDashboard: (from, to) =>
    request(`/api/dashboard?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, {
      auth: true,
    }),
  getPayroll: (month) =>
    request(`/api/payroll?month=${encodeURIComponent(month)}`, { auth: true }),
  saveAdvance: (month, employeeId, amount) =>
    request('/api/payroll/advance', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify({ month, employeeId, amount }),
    }),
};
