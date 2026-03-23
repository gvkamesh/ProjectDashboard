import { auth } from '../firebase';

// When running locally, API is on the same server.
// When deployed to Firebase Hosting, point to the backend server.
const isFirebaseHosting = window.location.hostname.endsWith('.web.app') || window.location.hostname.endsWith('.firebaseapp.com');
export const API_BASE = isFirebaseHosting
  ? 'https://poor-rabbits-send.loca.lt/api'
  : '/api';

async function getAuthHeaders() {
  const user = auth.currentUser;
  if (!user) return {};
  const token = await user.getIdToken();
  return { 'Authorization': `Bearer ${token}` };
}

async function request(url, options = {}) {
  const authHeaders = await getAuthHeaders();

  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(data.error || `Request failed: ${res.status}`);
  }

  return res.json();
}

export const api = {
  // Projects
  getProjects: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/projects${qs ? `?${qs}` : ''}`);
  },
  getProject: (id) => request(`/projects/${id}`),
  createProject: (data) => request('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id, data) => request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  // Stats
  getKPIs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/projects/stats/kpis${qs ? `?${qs}` : ''}`);
  },
  getAggregation: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/projects/stats/aggregation${qs ? `?${qs}` : ''}`);
  },
};
