import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!error.response) {
      error.message =
        'Cannot reach the API server. Start the backend from the project root with: npm run dev';
    } else if (error.response.status >= 500 && error.config?.url?.includes('/auth/')) {
      error.message =
        error.response.data?.message ||
        'Server error. Ensure the backend is running (npm run dev from FEMS root).';
    }

    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
          localStorage.setItem('accessToken', data.data.accessToken);
          original.headers.Authorization = `Bearer ${data.data.accessToken}`;
          return api(original);
        } catch {
          localStorage.clear();
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
  me: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  verifyResetOtp: (data) => api.post('/auth/verify-reset-otp', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

export const userApi = {
  list: (params) => api.get('/users', { params }),
  get: (id) => api.get(`/users/${id}`),
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.put('/users/change-password', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  createInspector: (data) => api.post('/users/inspectors', data),
  createAdmin: (data) => api.post('/users/admins', data),
};

export const extinguisherApi = {
  list: (params) => api.get('/extinguishers', { params }),
  get: (id) => api.get(`/extinguishers/${id}`),
  meta: () => api.get('/extinguishers/meta'),
  create: (data) => api.post('/extinguishers', data),
  update: (id, data) => api.put(`/extinguishers/${id}`, data),
  delete: (id) => api.delete(`/extinguishers/${id}`),
  reportIssue: (id, data) => api.post(`/extinguishers/${id}/report-issue`, data),
};

export const inspectionApi = {
  list: (params) => api.get('/inspections', { params }),
  get: (id) => api.get(`/inspections/${id}`),
  create: (data) => api.post('/inspections', data),
  update: (id, data) => api.put(`/inspections/${id}`, data),
};

export const maintenanceApi = {
  list: (params) => api.get('/maintenance', { params }),
  create: (data) => api.post('/maintenance', data),
};

export const notificationApi = {
  list: (params) => api.get('/notifications', { params }),
  unreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

export const reportApi = {
  inventory: (period) => api.get('/reports/inventory', { params: { period } }),
  inspections: (params) => api.get('/reports/inspections', { params }),
  expired: () => api.get('/reports/expired'),
  maintenance: (params) => api.get('/reports/maintenance', { params }),
  exportReport: (format, report) =>
    api.get(`/reports/export/${format}/${report}`, { responseType: 'blob' }),
};

export const logApi = {
  auditLogs: (params) => api.get('/reports/audit-logs', { params }),
  emailLogs: (params) => api.get('/notifications/email-logs', { params }),
};
