// ─── BMTC Shared UI Components ───

function renderHeader(title, showBack = false, backPath = '/') {
  const user = API.getUser();
  if (showBack) {
    return `<header class="shrink-0 pt-14 px-4 pb-4 bg-white shadow-sm z-50">
      <div class="flex items-center gap-3">
        <a onclick="navigate('${backPath}')" class="w-10 h-10 flex items-center justify-center rounded-full bg-gray-50 text-gray-700 cursor-pointer hover:bg-gray-100 transition-colors">${icon('lucide:arrow-left','text-xl')}</a>
        <h1 class="text-lg font-bold text-[#1A1A1A] tracking-tight flex-1">${title}</h1>
      </div>
    </header>`;
  }
  return `<header class="shrink-0 pt-14 px-6 pb-4 bg-white flex items-center justify-between">
    <div class="flex items-center gap-2">
      <div class="w-8 h-8 bg-[#00BFA5] rounded-lg flex items-center justify-center">${icon('lucide:bus','text-white text-xl')}</div>
      <h1 class="text-xl font-bold text-[#1A1A1A] tracking-tight">BusGo</h1>
      <span class="text-[9px] font-bold text-white bg-[#00BFA5] px-1.5 py-0.5 rounded-md uppercase">BMTC</span>
    </div>
    <div class="flex items-center gap-4">
      <button onclick="navigate('/notifications')" class="relative w-10 h-10 flex items-center justify-center rounded-full bg-gray-50">
        ${icon('lucide:bell','text-xl text-gray-600')}
        <span id="notif-badge" class="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-rose-500 border-2 border-white rounded-full hidden"></span>
      </button>
      <a onclick="navigate('/profile')" class="w-10 h-10 rounded-full border-2 border-[#00BFA5]/20 overflow-hidden cursor-pointer">
        <img alt="Profile" class="w-full h-full object-cover" src="${user?.avatar_url || './avatar.svg'}">
      </a>
    </div>
  </header>`;
}

function renderBottomNav(active = 'home') {
  const items = [
    { id:'home', icon:'lucide:home', label:'Home', path:'/' },
    { id:'map', icon:'lucide:map', label:'Live Map', path:'/map' },
    { id:'saved', icon:'lucide:heart', label:'Saved', path:'/saved' },
    { id:'profile', icon:'lucide:user', label:'Profile', path:'/profile' },
  ];
  return `<footer class="shrink-0 bg-white border-t border-gray-100 pb-[34px] px-6 z-40">
    <nav class="flex justify-between items-center py-3">
      ${items.map(it => {
        const isA = it.id === active;
        return `<a onclick="navigate('${it.path}')" class="flex flex-col items-center gap-1 cursor-pointer">
          <div class="w-10 h-10 flex items-center justify-center rounded-xl ${isA?'bg-teal-50 text-[#00BFA5]':'text-gray-400'}">${icon(it.icon,'text-xl')}</div>
          <span class="text-[10px] ${isA?'font-bold text-[#00BFA5]':'font-medium text-gray-400'}">${it.label}</span>
        </a>`;
      }).join('')}
    </nav>
  </footer>`;
}

function renderLoading() {
  return `<div class="flex-1 flex items-center justify-center"><div class="spinner"></div></div>`;
}

function crowdBadge(status, isPredicted = false) {
  const m = { empty:'bg-teal-50 text-[#00BFA5]', moderate:'bg-amber-50 text-amber-600', crowded:'bg-rose-50 text-rose-500', unknown:'bg-gray-50 text-gray-400' };
  const cls = m[status] || m.unknown;
  const icons = { empty:'lucide:users', moderate:'lucide:users', crowded:'lucide:alert-triangle', unknown:'lucide:help-circle' };
  return `<span class="inline-flex items-center gap-1 px-2 py-1 ${cls} text-[10px] font-bold rounded-full uppercase tracking-wider shadow-[0_2px_10px_rgba(0,0,0,0.03)] border border-white/50">
    ${isPredicted ? icon('lucide:sparkles', 'text-[10px]') : icon(icons[status]||icons.unknown,'text-[10px]')}
    ${status}
  </span>`;
}

function renderBusCard(b) {
  const typeColor = b.bus_type.includes('AC') ? 'bg-blue-500' : 'bg-emerald-600';
  return `<div class="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm animate-slide-up cursor-pointer hover:border-[#00BFA5]/30 transition-colors" onclick="navigate('/bus/${b.id}')">
    <div class="flex justify-between items-start mb-3">
      <div class="flex gap-3">
        <div class="w-12 h-12 ${typeColor} rounded-xl flex items-center justify-center flex-col shadow-sm">
          <span class="text-white font-extrabold text-sm leading-none">${b.route_number}</span>
          <span class="text-white/70 text-[8px] font-bold mt-0.5">${b.bus_type.includes('Vajra')?'VAJRA':b.bus_type.includes('AC')?'AC':'ORD'}</span>
        </div>
        <div>
          <h3 class="font-bold text-gray-900 leading-tight">${b.route_name || b.to_stop}</h3>
          <p class="text-xs text-gray-500 mt-1">Every ${b.frequency_mins} mins</p>
        </div>
      </div>
      <div class="flex flex-col items-end gap-1.5">
        ${b.crowd?.predicted ? crowdBadge(b.crowd.predicted.status, true) : crowdBadge(b.crowd?.status || 'unknown')}
        ${b.crowd?.predicted ? `<span class="text-[8px] font-bold text-[#00BFA5] uppercase tracking-wider bg-teal-50 px-1.5 py-0.5 rounded shadow-sm">AI FORECAST</span>` : ''}
      </div>
    </div>
    
    <div class="flex items-center gap-2 mt-4 pt-4 border-t border-gray-50">
      <div class="flex-1">
        <p class="text-[10px] font-bold text-gray-400 uppercase">From</p>
        <p class="font-semibold text-gray-800 text-sm truncate w-[120px]">${b.from_stop}</p>
      </div>
      <div class="text-[#00BFA5] px-2">${icon('lucide:arrow-right', 'text-sm')}</div>
      <div class="flex-1 text-right">
        <p class="text-[10px] font-bold text-gray-400 uppercase">To</p>
        <p class="font-semibold text-gray-800 text-sm truncate w-[120px] ml-auto">${b.to_stop}</p>
      </div>
    </div>
  </div>`;
}

function renderJourneyCard(j) {
  if (j.type === 'direct') {
    return renderBusCard(j.legs[0]);
  }
  
  // Transfer Journey
  const b1 = j.legs[0];
  const b2 = j.legs[1];
  
  const typeColor1 = b1.bus_type.includes('AC') ? 'bg-blue-500' : 'bg-emerald-600';
  const typeColor2 = b2.bus_type.includes('AC') ? 'bg-blue-500' : 'bg-emerald-600';
  
  return `<div class="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm animate-slide-up relative overflow-hidden">
    <!-- Transfer Badge -->
    <div class="absolute top-0 right-0 bg-amber-100 text-amber-700 text-[9px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider flex items-center gap-1">
      ${icon('lucide:git-merge', 'text-xs')} 1 Transfer
    </div>

    <!-- Total Time Header -->
    <div class="flex justify-between items-center mb-4 pt-1">
      <p class="text-xs font-bold text-gray-500 uppercase tracking-widest">Est. Travel Time</p>
      <p class="text-lg font-bold text-[#00BFA5]">${j.total_time} mins</p>
    </div>

    <!-- Timeline -->
    <div class="relative pl-6 space-y-4">
      <div class="absolute left-2.5 top-2 bottom-2 w-0.5 bg-gray-100 rounded-full"></div>
      
      <!-- Leg 1 -->
      <div class="relative cursor-pointer hover:bg-gray-50 p-2 -ml-2 rounded-xl transition-colors" onclick="navigate('/bus/${b1.id}')">
        <div class="absolute -left-[14px] top-2 w-3 h-3 rounded-full bg-[#00BFA5] z-10 border-2 border-white"></div>
        <div class="flex justify-between items-start">
          <div>
            <p class="font-bold text-gray-900">${b1.from_stop}</p>
            <div class="flex items-center gap-2 mt-1">
              <span class="inline-flex items-center justify-center px-2 py-0.5 ${typeColor1} text-white text-[10px] font-bold rounded">${b1.route_number}</span>
              <span class="text-xs text-gray-500">to ${j.transfer_stop}</span>
            </div>
          </div>
          <div class="text-right">
            <span class="text-[10px] font-bold text-gray-400 uppercase">Travel</span>
            <p class="text-sm font-bold text-gray-700">${b1.travel_time}m</p>
          </div>
        </div>
      </div>

      <!-- Transfer Point -->
      <div class="relative py-1">
        <div class="absolute -left-[18px] top-2.5 w-5 h-5 rounded-full bg-white border-2 border-amber-300 z-10 flex items-center justify-center text-amber-500">
          ${icon('lucide:footprints', 'text-[10px]')}
        </div>
        <p class="text-xs font-bold text-amber-600 uppercase tracking-wider ml-2">Transfer at ${j.transfer_stop}</p>
        <p class="text-[10px] text-gray-400 ml-2 mt-0.5">Approx 10 min connection</p>
      </div>

      <!-- Leg 2 -->
      <div class="relative cursor-pointer hover:bg-gray-50 p-2 -ml-2 rounded-xl transition-colors" onclick="navigate('/bus/${b2.id}')">
        <div class="absolute -left-[14px] top-2 w-3 h-3 rounded-full bg-rose-500 z-10 border-2 border-white"></div>
        <div class="flex justify-between items-start">
          <div>
            <p class="font-bold text-gray-900">${b2.to_stop}</p>
            <div class="flex items-center gap-2 mt-1">
              <span class="inline-flex items-center justify-center px-2 py-0.5 ${typeColor2} text-white text-[10px] font-bold rounded">${b2.route_number}</span>
              <span class="text-xs text-gray-500">to destination</span>
            </div>
          </div>
          <div class="text-right">
            <span class="text-[10px] font-bold text-gray-400 uppercase">Travel</span>
            <p class="text-sm font-bold text-gray-700">${b2.travel_time}m</p>
          </div>
        </div>
      </div>
      
    </div>
  </div>`;
}
