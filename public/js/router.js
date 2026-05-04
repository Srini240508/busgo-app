// ─── Hash Router ───
let currentRoute = '';
const routeHandlers = {};

function registerRoute(pattern, handler) {
  routeHandlers[pattern] = handler;
}

function navigate(path) {
  window.location.hash = '#' + path;
}

function getRouteParams(pattern, hash) {
  const patternParts = pattern.split('/');
  const hashParts = hash.split('/');
  if (patternParts.length !== hashParts.length) return null;
  const params = {};
  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(':')) {
      params[patternParts[i].slice(1)] = hashParts[i];
    } else if (patternParts[i] !== hashParts[i]) {
      return null;
    }
  }
  return params;
}

function handleRoute() {
  const hash = (window.location.hash || '#/').slice(1) || '/';
  if (hash === currentRoute) return;
  currentRoute = hash;

  for (const pattern of Object.keys(routeHandlers)) {
    const params = getRouteParams(pattern, hash);
    if (params !== null) {
      routeHandlers[pattern](params);
      return;
    }
  }
  // fallback to home
  routeHandlers['/'] && routeHandlers['/']({});
}

window.addEventListener('hashchange', handleRoute);

function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

function icon(name, cls = '') {
  return `<iconify-icon icon="${name}" class="${cls}"></iconify-icon>`;
}
