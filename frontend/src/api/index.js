const BASE_URL = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const token = getToken();
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const res = await fetch(`${BASE_URL}${path}`, config);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'Something went wrong');
  }

  return data;
}

// Auth
export const auth = {
  signup: (data) => request('/auth/signup', { method: 'POST', body: data }),
  login: (data) => request('/auth/login', { method: 'POST', body: data }),
  me: () => request('/auth/me'),
};

// Projects
export const projects = {
  list: () => request('/projects'),
  create: (data) => request('/projects', { method: 'POST', body: data }),
  get: (id) => request(`/projects/${id}`),
  update: (id, data) => request(`/projects/${id}`, { method: 'PUT', body: data }),
  delete: (id) => request(`/projects/${id}`, { method: 'DELETE' }),
  addMember: (id, data) => request(`/projects/${id}/members`, { method: 'POST', body: data }),
  removeMember: (id, userId) => request(`/projects/${id}/members/${userId}`, { method: 'DELETE' }),
  updateMemberRole: (id, userId, role) => request(`/projects/${id}/members/${userId}/role`, { method: 'PUT', body: { role } }),
};

// Tasks
export const tasks = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/tasks${query ? `?${query}` : ''}`);
  },
  create: (data) => request('/tasks', { method: 'POST', body: data }),
  update: (id, data) => request(`/tasks/${id}`, { method: 'PUT', body: data }),
  delete: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
  dashboard: () => request('/tasks/dashboard'),
};

// Users
export const users = {
  search: (q) => request(`/users/search?q=${encodeURIComponent(q)}`),
  me: () => request('/users/me'),
  updateProfile: (data) => request('/users/me', { method: 'PUT', body: data }),
  changePassword: (data) => request('/users/me/password', { method: 'PUT', body: data }),
};

// Team
export const team = {
  list: () => request('/team'),
  updateRole: (userId, role) => request(`/team/${userId}/role`, { method: 'PUT', body: { role } }),
};
