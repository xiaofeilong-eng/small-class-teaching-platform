import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && !isRefreshing) {
      const currentPath = window.location.pathname;
      if (currentPath === '/login') return Promise.reject(error);

      // 尝试重新验证身份，而非立即清除
      isRefreshing = true;
      try {
        const token = localStorage.getItem('token');
        if (token) {
          const res = await axios.get('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
          localStorage.setItem('user', JSON.stringify(res.data));
          isRefreshing = false;
          // 重试原请求
          const newToken = localStorage.getItem('token');
          if (newToken) error.config.headers.Authorization = `Bearer ${newToken}`;
          return api.request(error.config);
        }
      } catch {
        // 验证也失败，确实未登录
      }
      isRefreshing = false;

      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export default api;
