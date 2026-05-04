const Pages = {};
const AppState = {
  searchParams: { from: '', to: '' },
  currentBus: null
};

// ─── LOGIN PAGE ───
Pages.Login = {
  render() {
    return `
      <div class="flex-1 bg-white px-6 py-12 flex flex-col justify-center animate-fade-in">
        <div class="w-16 h-16 bg-[#00BFA5] rounded-2xl flex items-center justify-center mx-auto mb-6">
          ${icon('lucide:bus', 'text-4xl text-white')}
        </div>
        <h1 class="text-2xl font-bold text-center text-gray-900 mb-2">Welcome to BusGo</h1>
        <p class="text-sm text-gray-500 text-center mb-8">BMTC City Bus Tracker</p>
        
        <form id="login-form" class="space-y-4">
          <div>
            <label class="text-xs font-bold text-gray-700 uppercase tracking-wider">Email</label>
            <input type="email" id="email" class="w-full mt-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-[#00BFA5] focus:border-transparent text-sm" value="felix@busgo.com" required>
          </div>
          <div>
            <label class="text-xs font-bold text-gray-700 uppercase tracking-wider">Password</label>
            <input type="password" id="password" class="w-full mt-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-[#00BFA5] focus:border-transparent text-sm" value="password123" required>
          </div>
          <button type="submit" class="w-full py-4 bg-[#00BFA5] text-white font-bold rounded-xl shadow-lg shadow-[#00BFA5]/20 mt-4 active:scale-95 transition-transform">
            LOGIN
          </button>
        </form>
      </div>
    `;
  },
  afterRender() {
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      try {
        const res = await API.post('/auth/login', { email, password });
        if (res.error) return showToast(res.error);
        API.setToken(res.token);
        API.setUser(res.user);
        navigate('/');
      } catch (err) { showToast('Login failed'); }
    });
  }
};

// ─── HOME PAGE ───
Pages.Home = {
  async render() {
    return `
      ${renderHeader('BusGo')}
      <main class="flex-1 overflow-y-auto space-y-8 pb-32 bg-[#F8FAFB]">
        <!-- Search Section -->
        <section class="px-6 mt-4">
          <div class="bg-white p-5 rounded-[20px] shadow-sm border border-gray-100 space-y-4">
            <h2 class="text-lg font-bold text-gray-900">Find Your Bus</h2>
            <div class="space-y-3 relative">
              <div class="relative">
                <div class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 flex">${icon('lucide:map-pin')}</div>
                <input type="text" id="search-from" placeholder="From (e.g. Majestic)" class="w-full pl-10 pr-10 py-3 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-[#00BFA5] outline-none text-gray-700">
                <button id="swap-btn" class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#00BFA5] p-2 bg-white rounded-full shadow-sm z-10 hidden">${icon('lucide:arrow-down-up')}</button>
              </div>
              <div class="relative">
                <div class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 flex">${icon('lucide:navigation')}</div>
                <input type="text" id="search-to" placeholder="To (e.g. Silk Board)" class="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-[#00BFA5] outline-none text-gray-700">
              </div>
            </div>
            <button id="search-btn" class="w-full py-4 bg-[#00BFA5] text-white font-semibold rounded-xl shadow-lg shadow-[#00BFA5]/20 flex items-center justify-center gap-2 active:scale-95 transition-transform">
              ${icon('lucide:search', 'text-lg')} Search Buses
            </button>
          </div>
        </section>

        <!-- Saved Routes -->
        <section class="space-y-3" id="home-saved-routes"></section>

        <!-- Nearby Buses -->
        <section class="px-6 space-y-4" id="home-nearby-buses"></section>
      </main>
      ${renderBottomNav('home')}
    `;
  },
  async afterRender() {
    const fromInput = document.getElementById('search-from');
    const toInput = document.getElementById('search-to');
    const swapBtn = document.getElementById('swap-btn');

    // Show swap button if both filled
    const checkSwap = () => {
      if (fromInput.value && toInput.value) {
        swapBtn.classList.remove('hidden');
      } else {
        swapBtn.classList.add('hidden');
      }
    };
    fromInput.addEventListener('input', checkSwap);
    toInput.addEventListener('input', checkSwap);
    
    swapBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const temp = fromInput.value;
      fromInput.value = toInput.value;
      toInput.value = temp;
    });

    document.getElementById('search-btn').addEventListener('click', () => {
      const from = fromInput.value;
      const to = toInput.value;
      if (!from && !to) return showToast('Please enter at least one stop');
      AppState.searchParams = { from, to };
      navigate(`/search`);
    });

    try {
      // Load saved routes
      const saved = await API.get('/saved-routes');
      let savedHtml = '';
      if (saved && saved.length > 0) {
        savedHtml = `
          <div class="px-6 flex items-center justify-between">
            <h2 class="text-lg font-bold text-[#1A1A1A]">Saved Routes</h2>
            <a onclick="navigate('/saved')" class="text-sm font-medium text-[#00BFA5] cursor-pointer">View All</a>
          </div>
          <div class="flex overflow-x-auto gap-4 px-6 hide-scrollbar pb-2">
            ${saved.map(s => {
              const typeColor = s.bus_type.includes('AC') ? 'bg-blue-500' : 'bg-emerald-600';
              return `
              <div class="shrink-0 w-[240px] bg-white p-4 rounded-2xl border border-gray-100 shadow-sm cursor-pointer" onclick="navigate('/bus/${s.bus_id}')">
                <div class="flex justify-between items-start mb-3">
                  <div class="flex items-center gap-2">
                    <div class="w-10 h-10 ${typeColor} rounded-xl flex items-center justify-center flex-col">
                      <span class="text-white font-extrabold text-sm leading-none">${s.route_number}</span>
                    </div>
                    <div>
                      <h3 class="font-bold text-gray-900 text-sm truncate w-[140px]">${s.route_name}</h3>
                      <p class="text-[10px] text-gray-400">${s.bus_type}</p>
                    </div>
                  </div>
                </div>
              </div>
            `}).join('')}
          </div>
        `;
      }
      document.getElementById('home-saved-routes').innerHTML = savedHtml;

      // Load nearby buses (simulate Majestic as location for now)
      const nearbyRes = await API.get('/buses/nearby?stop=Majestic');
      let nearbyHtml = `
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold text-[#1A1A1A]">Buses Near Majestic</h2>
          <div class="flex items-center gap-1.5 px-2 py-1 bg-teal-50 rounded-full">
            <span class="w-1.5 h-1.5 bg-[#00BFA5] rounded-full animate-pulse-soft"></span>
            <span class="text-[10px] font-bold text-[#00BFA5] uppercase tracking-widest">Live</span>
          </div>
        </div>
      `;
      if (nearbyRes && nearbyRes.length > 0) {
        nearbyHtml += nearbyRes.slice(0, 3).map(r => renderBusCard(r)).join('');
      } else {
        nearbyHtml += `<div class="p-4 bg-white rounded-xl border border-gray-100 text-center text-sm text-gray-500">No buses currently nearby.</div>`;
      }
      document.getElementById('home-nearby-buses').innerHTML = nearbyHtml;

    } catch (err) { console.error(err); }
  }
};

// ─── SEARCH RESULTS ───
Pages.Search = {
  async render() {
    const { from, to } = AppState.searchParams;
    let title = 'Search Results';
    if (from && to) title = `${from} to ${to}`;
    else if (from) title = `From ${from}`;
    else if (to) title = `To ${to}`;
    
    return `
      ${renderHeader(title, true, '/')}
      <main class="flex-1 overflow-y-auto px-6 py-6 space-y-4 pb-32 bg-[#F8FAFB]" id="search-results">
        ${renderLoading()}
      </main>
      ${renderBottomNav('search')}
    `;
  },
  async afterRender() {
    const { from, to } = AppState.searchParams;
    try {
      let query = '';
      if (from) query += `from=${encodeURIComponent(from)}&`;
      if (to) query += `to=${encodeURIComponent(to)}`;
      
      const res = await API.get(`/buses/search?${query}`);
      const container = document.getElementById('search-results');
      if (res.error) { container.innerHTML = `<p class="text-center text-gray-500 mt-10">${res.error}</p>`; return; }
      if (!res.results || res.results.length === 0) {
        container.innerHTML = `<div class="text-center py-16">
          <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">${icon('lucide:map-pin-off','text-3xl text-gray-400')}</div>
          <p class="font-bold text-gray-600">No journeys found</p>
          <p class="text-xs text-gray-400 mt-1">Try searching for different stops or nearby areas</p>
        </div>`;
      } else {
        container.innerHTML = res.results.map(j => renderJourneyCard(j)).join('');
      }
    } catch (err) { showToast('Failed to load buses'); }
  }
};
