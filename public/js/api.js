// ─── API Service Layer ───
const API = {
  base: '/api',
  token: localStorage.getItem('busgo_token'),

  async request(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    const opts = { method, headers };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(this.base + path, opts);
    if (res.status === 401) { this.logout(); return null; }
    return res.json();
  },

  get(path) { return this.request('GET', path); },
  post(path, body) { return this.request('POST', path, body); },
  put(path, body) { return this.request('PUT', path, body); },
  del(path) { return this.request('DELETE', path); },

  setToken(t) { this.token = t; localStorage.setItem('busgo_token', t); },
  logout() { this.token = null; localStorage.removeItem('busgo_token'); localStorage.removeItem('busgo_user'); navigate('/login'); },
  isLoggedIn() { return !!this.token; },

  getUser() { try { return JSON.parse(localStorage.getItem('busgo_user')); } catch { return null; } },
  setUser(u) { localStorage.setItem('busgo_user', JSON.stringify(u)); }
};
