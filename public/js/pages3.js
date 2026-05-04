// ─── PROFILE PAGE ───
Pages.Profile = {
  async render() {
    return `${renderHeader('Profile', true, '/')}
      <main class="flex-1 overflow-y-auto pb-32 bg-[#F8FAFB]" id="profile-content">${renderLoading()}</main>${renderBottomNav('profile')}`;
  },
  async afterRender() {
    try {
      const u = await API.get('/profile');
      if (u.error) return showToast(u.error);
      API.setUser(u);
      document.getElementById('profile-content').innerHTML = `
        <div class="bg-white px-6 pt-6 pb-8">
          <div class="flex items-center gap-4 mb-6">
            <div class="w-20 h-20 rounded-full border-4 border-[#00BFA5]/20 overflow-hidden"><img src="${u.avatar_url||'./avatar.svg'}" class="w-full h-full object-cover"></div>
            <div><h2 class="text-xl font-bold text-gray-900">${u.name}</h2><p class="text-sm text-gray-500">${u.email}</p><p class="text-xs text-gray-400">${u.phone}</p></div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div class="bg-teal-50 p-4 rounded-2xl text-center"><p class="text-2xl font-extrabold text-[#00BFA5]">${u.crowdReports || 0}</p><p class="text-[10px] font-bold text-gray-500 uppercase mt-1">Crowd Reports</p></div>
            <div class="bg-amber-50 p-4 rounded-2xl text-center"><p class="text-2xl font-extrabold text-amber-600">${u.savedRoutes || 0}</p><p class="text-[10px] font-bold text-gray-500 uppercase mt-1">Saved Routes</p></div>
          </div>
        </div>
        <div class="px-6 py-4 space-y-2">
          ${[
            {icon:'lucide:heart',label:'Saved Routes',path:'/saved',color:'text-rose-500'},
            {icon:'lucide:bell',label:'Notifications',path:'/notifications',color:'text-amber-500'},
          ].map(m=>`<a onclick="navigate('${m.path}')" class="flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors">
            <div class="w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 ${m.color}">${icon(m.icon,'text-xl')}</div>
            <span class="flex-1 font-semibold text-gray-800">${m.label}</span>
            ${icon('lucide:chevron-right','text-gray-300')}
          </a>`).join('')}
          <button onclick="API.logout()" class="w-full mt-4 py-4 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200 transition-colors">LOG OUT</button>
        </div>`;
    } catch(e) { showToast('Failed to load profile'); }
  }
};

// ─── NOTIFICATIONS ───
Pages.Notifications = {
  async render() {
    return `${renderHeader('Notifications', true, '/')}
      <main class="flex-1 overflow-y-auto px-6 py-4 pb-32 bg-[#F8FAFB] space-y-3" id="notif-list">${renderLoading()}</main>`;
  },
  async afterRender() {
    try {
      const data = await API.get('/notifications');
      const list = document.getElementById('notif-list');
      if (!data.notifications?.length) { list.innerHTML = `<div class="text-center py-16">${icon('lucide:bell-off','text-4xl text-gray-300')}<p class="font-bold text-gray-600 mt-4">No notifications</p></div>`; return; }
      const typeColors = { success:'bg-teal-50 text-[#00BFA5]', promo:'bg-purple-50 text-purple-500', info:'bg-blue-50 text-blue-500', reward:'bg-amber-50 text-amber-500', warning:'bg-rose-50 text-rose-500', rating:'bg-amber-50 text-amber-500' };
      list.innerHTML = (data.unreadCount > 0 ? `<button onclick="window._markAllRead()" class="text-sm font-medium text-[#00BFA5] ml-auto block">Mark all read</button>` : '') +
        data.notifications.map(n => {
          const tc = typeColors[n.type] || 'bg-gray-50 text-gray-500';
          return `<div class="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm ${n.is_read?'opacity-60':''} animate-slide-up">
            <div class="flex gap-3"><div class="w-10 h-10 flex items-center justify-center rounded-xl ${tc} shrink-0">${icon(n.icon||'lucide:bell','text-xl')}</div>
            <div class="flex-1"><h4 class="font-bold text-gray-900 text-sm">${n.title}</h4><p class="text-xs text-gray-500 mt-1 leading-relaxed">${n.message}</p><p class="text-[10px] text-gray-400 mt-2">${new Date(n.created_at).toLocaleDateString()}</p></div></div></div>`;
        }).join('');
      window._markAllRead = async () => { await API.put('/notifications/read-all'); showToast('All marked as read'); navigate('/notifications'); };
    } catch(e) { showToast('Failed to load notifications'); }
  }
};

// ─── SAVED ROUTES ───
Pages.Saved = {
  async render() {
    return `${renderHeader('Saved Routes', true, '/')}
      <main class="flex-1 overflow-y-auto px-6 py-4 pb-32 bg-[#F8FAFB] space-y-3" id="saved-list">${renderLoading()}</main>${renderBottomNav('saved')}`;
  },
  async afterRender() {
    try {
      const routes = await API.get('/saved-routes');
      const list = document.getElementById('saved-list');
      if (!routes?.length) { list.innerHTML = `<div class="text-center py-16">${icon('lucide:heart','text-4xl text-gray-300')}<p class="font-bold text-gray-600 mt-4">No saved routes</p><p class="text-xs text-gray-400 mt-1">Save your frequent routes for quick access</p></div>`; return; }
      list.innerHTML = routes.map(s => {
        const typeColor = s.bus_type.includes('AC') ? 'bg-blue-500' : 'bg-emerald-600';
        return `
        <div class="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm animate-slide-up cursor-pointer" onclick="navigate('/bus/${s.bus_id}')">
          <div class="flex justify-between items-start mb-3">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 ${typeColor} rounded-xl flex items-center justify-center flex-col">
                <span class="text-white font-extrabold text-sm leading-none">${s.route_number}</span>
              </div>
              <div>
                <h3 class="font-bold text-gray-900 truncate w-[160px]">${s.route_name}</h3>
                <p class="text-xs text-gray-400">${s.bus_type} • Every ${s.frequency_mins} min</p>
              </div>
            </div>
            <button onclick="event.stopPropagation(); window._delSaved('${s.id}')" class="text-rose-400 hover:text-rose-500 p-2">${icon('lucide:heart-crack','text-lg')}</button>
          </div>
          <div class="flex gap-2 mt-4">
            <button onclick="event.stopPropagation(); navigate('/bus/${s.bus_id}')" class="flex-1 py-2 bg-gray-100 text-gray-700 text-xs font-bold rounded-lg active:scale-95 transition-transform">STOPS</button>
            <button onclick="event.stopPropagation(); navigate('/tracking/${s.bus_id}')" class="flex-1 py-2 bg-[#00BFA5] text-white text-xs font-bold rounded-lg active:scale-95 transition-transform">TRACK</button>
          </div>
        </div>`
      }).join('');
      window._delSaved = async (id) => { await API.del(`/saved-routes/${id}`); showToast('Route removed'); navigate('/saved'); };
    } catch(e) { showToast('Failed to load saved routes'); }
  }
};

// ─── BUS DETAIL (STOPS) ───
Pages.BusDetail = {
  async render({ id }) {
    return `${renderHeader('Route Details', true, '/search')}
      <main class="flex-1 overflow-y-auto pb-32 bg-[#F8FAFB]" id="bus-detail">${renderLoading()}</main>`;
  },
  async afterRender({ id }) {
    try {
      const bus = await API.get(`/buses/${id}`);
      if (bus.error) return showToast(bus.error);
      
      const typeColor = bus.bus_type.includes('AC') ? 'bg-blue-500' : 'bg-emerald-600';
      
      document.getElementById('bus-detail').innerHTML = `
        <div class="bg-white p-6 border-b border-gray-100">
          <div class="flex items-center gap-4 mb-4">
            <div class="w-16 h-16 ${typeColor} rounded-2xl flex items-center justify-center flex-col shadow-md">
              <span class="text-white font-extrabold text-lg leading-none">${bus.route_number}</span>
              <span class="text-white/70 text-[9px] font-bold mt-1">${bus.bus_type.includes('Vajra')?'VAJRA':bus.bus_type.includes('AC')?'AC':'ORD'}</span>
            </div>
            <div class="flex-1">
              <h2 class="text-lg font-bold text-gray-900 leading-tight">${bus.route_name}</h2>
              <p class="text-sm text-gray-500 mt-1">${bus.bus_type} • Every ${bus.frequency_mins} min</p>
            </div>
          </div>
          
          <div class="flex items-center justify-between mt-6 pt-4 border-t border-gray-50">
            <div class="flex flex-col items-center">
              <span class="text-[10px] font-bold text-gray-400 uppercase">First Bus</span>
              <span class="font-bold text-gray-800">${bus.first_bus}</span>
            </div>
            <div class="w-px h-8 bg-gray-200"></div>
            <div class="flex flex-col items-center">
              <span class="text-[10px] font-bold text-gray-400 uppercase">Last Bus</span>
              <span class="font-bold text-gray-800">${bus.last_bus}</span>
            </div>
            <div class="w-px h-8 bg-gray-200"></div>
            <div class="flex flex-col items-center">
              <span class="text-[10px] font-bold text-gray-400 uppercase">Crowd Status</span>
              ${crowdBadge(bus.crowd?.status || 'unknown')}
            </div>
          </div>
          
          ${bus.crowd?.predicted ? `
          <div class="mt-6 p-4 bg-gradient-to-br from-[#00BFA5]/10 to-[#00BFA5]/5 rounded-2xl border border-[#00BFA5]/20 animate-fade-in">
            <div class="flex items-center justify-between mb-2">
              <div class="flex items-center gap-1.5 text-[#00BFA5]">
                ${icon('lucide:sparkles', 'text-sm')}
                <h3 class="font-bold text-sm tracking-tight">AI Crowd Forecast</h3>
              </div>
              ${crowdBadge(bus.crowd.predicted.status, true)}
            </div>
            <p class="text-xs text-gray-600 mb-3">Based on historical data and dynamic factors, we predict this bus will be <strong class="text-gray-800 uppercase text-[10px]">${bus.crowd.predicted.status}</strong> when it arrives.</p>
            <div class="flex flex-wrap gap-2">
              ${bus.crowd.predicted.factors.rushHour ? `<span class="bg-white px-2 py-1 rounded text-[9px] font-bold text-gray-600 uppercase border border-gray-100 shadow-sm flex items-center gap-1">${icon('lucide:clock','text-[10px]')} Rush Hour</span>` : ''}
              ${bus.crowd.predicted.factors.hubImpact ? `<span class="bg-white px-2 py-1 rounded text-[9px] font-bold text-gray-600 uppercase border border-gray-100 shadow-sm flex items-center gap-1">${icon('lucide:map-pin','text-[10px]')} Major Hub</span>` : ''}
              <span class="bg-white px-2 py-1 rounded text-[9px] font-bold text-gray-600 uppercase border border-gray-100 shadow-sm flex items-center gap-1">${icon('lucide:bus','text-[10px]')} ${bus.bus_type.includes('Ordinary')?'Ordinary Base':'AC Base'}</span>
            </div>
          </div>
          ` : ''}
          
          <div class="flex gap-3 mt-6">
            <button onclick="window._saveRoute('${bus.id}')" class="flex-1 py-3 bg-rose-50 text-rose-500 font-bold rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-transform">${icon('lucide:heart')} SAVE</button>
            <button onclick="navigate('/crowd-report/${bus.id}')" class="flex-1 py-3 bg-amber-50 text-amber-500 font-bold rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-transform">${icon('lucide:users')} REPORT</button>
          </div>
        </div>
        
        <div class="p-6">
          <div class="flex items-center justify-between mb-6">
            <h3 class="font-bold text-gray-900">Route Stops</h3>
            <span class="text-xs font-bold text-gray-400 bg-gray-200 px-2 py-1 rounded-full">${bus.stops?.length || 0} stops</span>
          </div>
          
          <div class="relative pl-4 space-y-6">
            <div class="absolute left-[19px] top-2 bottom-2 w-0.5 bg-gray-200 rounded-full"></div>
            ${bus.stops?.map((s, i) => `
              <div class="relative pl-6">
                <div class="absolute left-0 top-1.5 w-2 h-2 rounded-full ${i===0?'bg-[#00BFA5] w-3 h-3 -left-[2px] -top-0.5':i===bus.stops.length-1?'bg-rose-500 w-3 h-3 -left-[2px] -top-0.5':'bg-white border-2 border-gray-300'} z-10"></div>
                <div class="flex justify-between items-start">
                  <div>
                    <h4 class="${i===0||i===bus.stops.length-1?'font-bold text-gray-900':'font-medium text-gray-700'}">${s.name}</h4>
                    ${s.area && s.area !== s.name ? `<p class="text-xs text-gray-400">${s.area}</p>` : ''}
                  </div>
                  <div class="text-right">
                    ${s.est_time_mins > 0 ? `<span class="text-[10px] font-bold text-[#00BFA5] bg-teal-50 px-1.5 py-0.5 rounded-md">+${s.est_time_mins}m</span>` : ''}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        
        <div class="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[343px] z-50">
          <button onclick="navigate('/tracking/${bus.id}')" class="w-full py-4 bg-[#00BFA5] text-white font-bold rounded-xl shadow-lg shadow-[#00BFA5]/30 flex justify-center items-center gap-2 active:scale-95 transition-transform">
            ${icon('lucide:map-pin', 'text-lg')} TRACK BUS LIVE
          </button>
        </div>
      `;
      
      window._saveRoute = async (bid) => {
        const r = await API.post('/saved-routes', { busId: bid });
        if (r.error) return showToast(r.error);
        showToast('Route saved to favorites! ❤️');
      };

    } catch(e) { showToast('Failed to load bus details'); }
  }
};

// ─── TRACKING (Live) ───
Pages.Tracking = {
  render({ id }) {
    return `${renderHeader('Live Tracking', true, \`/bus/\${id}\`)}
      <main class="flex-1 overflow-hidden relative">
        <div id="tracking-map" class="w-full h-full"></div>
        <div class="absolute bottom-6 left-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl p-5 shadow-[0_10px_30px_rgba(0,0,0,0.1)] z-10 border border-gray-100">
          <div class="flex justify-between items-center">
            <div>
              <div class="flex items-center gap-2 mb-1">
                <span class="w-2 h-2 bg-[#00BFA5] rounded-full animate-pulse-soft"></span>
                <p class="text-[10px] font-bold text-[#00BFA5] uppercase tracking-widest">Live ETA</p>
              </div>
              <p id="tracking-next-stop" class="font-bold text-gray-800">Calculating...</p>
            </div>
            <div class="text-right">
              <p class="text-[10px] font-bold text-gray-400 uppercase">Distance</p>
              <p id="tracking-distance" class="font-bold text-[#00BFA5] text-lg">-- km</p>
            </div>
          </div>
          <button onclick="navigate(\`/crowd-report/\${id}\`)" class="w-full mt-4 py-3 bg-amber-50 text-amber-600 font-bold rounded-xl text-xs active:scale-95 transition-transform flex items-center justify-center gap-2 border border-amber-100">${icon('lucide:users')} REPORT CROWD</button>
        </div>
      </main>`;
  },
  async afterRender({ id }) {
    try {
      const container = document.getElementById('tracking-map');
      const configRes = await fetch('/api/config').then(r => r.json());
      const apiKey = configRes.googleMapsApiKey;
      
      if (!apiKey || apiKey === 'YOUR_GOOGLE_MAPS_API_KEY_HERE') {
        container.innerHTML = '<div class="p-8 text-center text-gray-500 flex items-center justify-center h-full">Map Not Configured</div>';
        return;
      }

      await new Promise((resolve) => {
        if (window.google && window.google.maps) return resolve();
        window.initMap = resolve;
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&callback=initMap`;
        script.async = true;
        document.head.appendChild(script);
      });

      const map = new google.maps.Map(container, {
        center: { lat: 12.9716, lng: 77.5946 },
        zoom: 15,
        disableDefaultUI: true,
        styles: [
          { elementType: "geometry", stylers: [{ color: "#f8f9fa" }] },
          { elementType: "labels.icon", stylers: [{ visibility: "off" }] }
        ]
      });

      let busMarker = null;
      let polyline = null;
      
      const bData = await API.get(`/buses/${id}`);
      if (bData && bData.stops) {
        const pathCoords = bData.stops.map(s => ({lat: s.lat, lng: s.lng}));
        polyline = new google.maps.Polyline({
          path: pathCoords, geodesic: true, strokeColor: "#00BFA5", strokeOpacity: 0.5, strokeWeight: 4, map: map
        });
        bData.stops.forEach((s, i) => {
          new google.maps.Marker({
            position: {lat: s.lat, lng: s.lng}, map,
            icon: { path: google.maps.SymbolPath.CIRCLE, scale: 3, fillColor: i===0?'#00BFA5':i===bData.stops.length-1?'#ef4444':'#ffffff', fillOpacity: 1, strokeColor: i===0||i===bData.stops.length-1?'#ffffff':'#d1d5db', strokeWeight: 2 }
          });
        });
      }

      const socket = io();
      socket.on('bus_locations', (buses) => {
        const bus = buses.find(b => b.id === id);
        if (bus) {
          const pos = { lat: bus.lat, lng: bus.lng };
          if (!busMarker) {
            busMarker = new google.maps.Marker({
              position: pos, map,
              icon: {
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#00BFA5" stroke="#ffffff" stroke-width="3"/><path d="M19 17h2l.64-2.54c.24-.96.36-1.44.08-1.81A2 2 0 0 0 21 12H3a2 2 0 0 0-1.28.65c-.28.37-.16.85.08 1.81L2.46 17H4"/><path d="M2 17h20v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/><path d="M8 21v-2"/><path d="M16 21v-2"/><path d="M12 21v-2"/><path d="M4 12V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6"/><path d="M12 4v8"/></svg>`),
                scaledSize: new google.maps.Size(40, 40),
                anchor: new google.maps.Point(20, 20)
              },
              zIndex: 999
            });
            map.panTo(pos);
          } else {
            busMarker.setPosition(pos);
            if (!map.getBounds()?.contains(pos)) map.panTo(pos);
          }
          
          if (bData && bData.stops) {
            const nextStop = bData.stops[bus.next_stop_index];
            if (nextStop) {
              document.getElementById('tracking-next-stop').innerText = nextStop.name;
              const R = 6371; 
              const dLat = (nextStop.lat - pos.lat) * Math.PI / 180;
              const dLon = (nextStop.lng - pos.lng) * Math.PI / 180;
              const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(pos.lat * Math.PI / 180) * Math.cos(nextStop.lat * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
              const dist = R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
              document.getElementById('tracking-distance').innerText = dist.toFixed(1) + ' km';
            }
          }
        }
      });
      
      const oldRender = Pages.Tracking.render;
      Pages.Tracking.render = async function(p) {
        socket.disconnect();
        Pages.Tracking.render = oldRender;
        return oldRender(p);
      };

    } catch (e) { console.error(e); }
  }
};
