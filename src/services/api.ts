import axios from 'axios';
import { store } from '../store/store';
import { logout } from '../store/slices/authSlice';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request Interceptor: Attach Auth Token and active Branch ID
api.interceptors.request.use(
  (config) => {
    const state = store.getState();
    const token = state.auth.token;
    const branchId = state.auth.activeBranchId;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (branchId) {
      config.headers['X-Branch-ID'] = branchId;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Intercept 401 and auto logout
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token and logout if server returns Unauthorized
      store.dispatch(logout());
    }
    return Promise.reject(error);
  }
);

export default api;
