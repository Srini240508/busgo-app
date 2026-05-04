// ─── BusGo BMTC Bootstrapper ───

(function () {
  function requireAuth(handler) {
    return function (params) {
      if (!API.isLoggedIn()) { navigate('/login'); return; }
      handler(params);
    };
  }

  async function renderPage(page, params = {}) {
    const app = document.getElementById('app');
    app.innerHTML = renderLoading();
    try {
      const html = await page.render(params);
      app.innerHTML = html;
      if (page.afterRender) await page.afterRender(params);
    } catch (err) {
      console.error('Page render error:', err);
      app.innerHTML = `<div class="flex-1 flex items-center justify-center text-gray-500">Something went wrong</div>`;
    }
  }

  // ─── Register BMTC Routes ───
  registerRoute('/login', () => renderPage(Pages.Login));
  registerRoute('/', requireAuth(() => renderPage(Pages.Home)));
  registerRoute('/search', requireAuth(() => renderPage(Pages.Search)));
  registerRoute('/map', requireAuth(() => renderPage(Pages.LiveMap)));
  registerRoute('/bus/:id', requireAuth((p) => renderPage(Pages.BusDetail, p)));
  registerRoute('/tracking/:id', requireAuth((p) => renderPage(Pages.Tracking, p)));
  registerRoute('/crowd-report/:id', requireAuth((p) => renderPage(Pages.CrowdReport, p)));
  registerRoute('/saved', requireAuth(() => renderPage(Pages.Saved)));
  registerRoute('/profile', requireAuth(() => renderPage(Pages.Profile)));
  registerRoute('/notifications', requireAuth(() => renderPage(Pages.Notifications)));

  // ─── Boot ───
  if (!API.isLoggedIn() && !window.location.hash.includes('login')) {
    navigate('/login');
  }
  handleRoute();
})();
