import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Adjuntar token JWT a cada petición
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('chocba_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Redirigir al login si expira la sesión
api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('chocba_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const formatQ = (amount: number | string): string =>
  `Q${Number(amount).toFixed(2)}`;
