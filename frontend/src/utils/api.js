// In Electron, we need to use the full URL
const isElectron = window.location.protocol === 'file:';
const API_BASE = isElectron ? 'http://localhost:3001/api' : '/api';

export async function fetchApi(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Shops
  getShops: () => fetchApi('/shops'),
  createShop: (name) => fetchApi('/shops', { method: 'POST', body: JSON.stringify({ name }) }),
  deleteShop: (id) => fetchApi(`/shops/${id}`, { method: 'DELETE' }),

  // Positions
  getPositions: () => fetchApi('/positions'),
  createPosition: (name) => fetchApi('/positions', { method: 'POST', body: JSON.stringify({ name }) }),

  // Employees
  getEmployees: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return fetchApi(`/employees${query ? `?${query}` : ''}`);
  },
  getEmployee: (id) => fetchApi(`/employees/${id}`),
  createEmployee: (data) => fetchApi('/employees', { method: 'POST', body: JSON.stringify(data) }),
  updateEmployee: (id, data) => fetchApi(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEmployee: (id) => fetchApi(`/employees/${id}`, { method: 'DELETE' }),

  // Monthly Salary
  getSalary: (year, month) => fetchApi(`/salary/${year}/${month}`),
  saveSalary: (year, month, records) => fetchApi(`/salary/${year}/${month}`, { method: 'POST', body: JSON.stringify({ records }) }),
  initMonth: (year, month, source) => fetchApi(`/salary/${year}/${month}/init`, { method: 'POST', body: JSON.stringify({ source }) }),

  // Export
  getExportUrl: (year, month) => `${API_BASE}/export/${year}/${month}`,

  // Settings
  getSettings: () => fetchApi('/settings'),
  updateSettings: (settings) => fetchApi('/settings', { method: 'PUT', body: JSON.stringify(settings) }),

  // Dashboard
  getDashboard: (year, month) => fetchApi(`/dashboard/${year}/${month}`),

  // Import
  importEmployees: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${API_BASE}/import/employees`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Import failed' }));
      throw new Error(error.error);
    }
    return response.json();
  },
};
