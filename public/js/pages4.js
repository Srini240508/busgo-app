// ─── LIVE MAP (Google Maps) ───
Pages.LiveMap = {
  async render() {
    return `
      <header class="shrink-0 pt-14 px-4 pb-4 bg-white shadow-sm z-50 flex items-center gap-3">
        <h1 class="text-lg font-bold text-[#1A1A1A] flex-1">Live Map</h1>
        <button id="recenter-btn" class="w-10 h-10 flex items-center justify-center rounded-full bg-gray-50 text-[#00BFA5] shadow-sm active:scale-95 transition-transform">
          ${icon('lucide:navigation', 'text-lg')}
        </button>
      </header>
      <main class="flex-1 relative bg-gray-100" id="map-container">
        ${renderLoading()}
      </main>
      
      <!-- Bottom Sheet for Selected Stop -->
      <div id="stop-sheet" class="fixed bottom-[80px] left-0 right-0 bg-white rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.1)] transform translate-y-full transition-transform duration-300 z-50 flex flex-col max-h-[60vh]">
        <div class="flex justify-center pt-3 pb-2 shrink-0">
          <div class="w-12 h-1.5 bg-gray-200 rounded-full"></div>
        </div>
        <div class="px-6 pb-2 flex justify-between items-start shrink-0">
          <div>
            <h3 id="sheet-stop-name" class="font-bold text-gray-900 text-lg">Select a Stop</h3>
            <p id="sheet-stop-area" class="text-sm text-gray-500">Tap a marker on the map</p>
          </div>
          <button id="close-sheet-btn" class="p-2 bg-gray-50 text-gray-400 rounded-full active:scale-95">${icon('lucide:x')}</button>
        </div>
        <div id="sheet-buses" class="px-6 pb-6 overflow-y-auto flex-1 space-y-3">
          <!-- Buses injected here -->
        </div>
      </div>
      
      ${renderBottomNav('map')}
    `;
  },
  
  async afterRender() {
    const container = document.getElementById('map-container');
    const sheet = document.getElementById('stop-sheet');
    const closeBtn = document.getElementById('close-sheet-btn');
    
    closeBtn.addEventListener('click', () => {
      sheet.style.transform = 'translateY(full)';
      sheet.classList.add('translate-y-full');
    });

    try {
      // 1. Fetch Config for API Key
      const configRes = await fetch('/api/config').then(r => r.json());
      const apiKey = configRes.googleMapsApiKey;
      
      if (!apiKey || apiKey === 'YOUR_GOOGLE_MAPS_API_KEY_HERE') {
        container.innerHTML = `
          <div class="p-8 text-center flex flex-col items-center justify-center h-full">
            ${icon('lucide:map-pin-off', 'text-4xl text-rose-400 mb-4')}
            <h3 class="font-bold text-gray-800">Map Not Configured</h3>
            <p class="text-sm text-gray-500 mt-2">Please add a valid Google Maps API Key to the .env file and restart the server.</p>
          </div>`;
        return;
      }

      // 2. Load Google Maps Script
      await new Promise((resolve, reject) => {
        if (window.google && window.google.maps) return resolve();
        window.initMap = resolve;
        const script = document.createElement('script');
        script.src = \`https://maps.googleapis.com/maps/api/js?key=\${apiKey}&callback=initMap\`;
        script.async = true;
        script.defer = true;
        script.onerror = reject;
        document.head.appendChild(script);
      });

      // 3. Get User Location
      container.innerHTML = '<div id="gmap" class="w-full h-full"></div>';
      
      let userLat = 12.9716; // Default Bangalore
      let userLng = 77.5946;
      let userMarker = null;
      let map = null;

      const initGoogleMap = async () => {
        map = new google.maps.Map(document.getElementById('gmap'), {
          center: { lat: userLat, lng: userLng },
          zoom: 14,
          disableDefaultUI: true,
          styles: [
            { elementType: "geometry", stylers: [{ color: "#f5f5f5" }] },
            { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#616161" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#f5f5f5" }] },
            { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
            { featureType: "water", elementType: "geometry", stylers: [{ color: "#c9c9c9" }] }
          ]
        });

        // Add user marker
        userMarker = new google.maps.Marker({
          position: { lat: userLat, lng: userLng },
          map,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: "#00BFA5",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
          },
          title: "You are here"
        });

        // Fetch and plot nearby stops
        const stopsRes = await API.get(\`/buses/nearby-stops?lat=\${userLat}&lng=\${userLng}&radius=5\`);
        if (stopsRes && !stopsRes.error) {
          stopsRes.forEach(stop => {
            const marker = new google.maps.Marker({
              position: { lat: stop.lat, lng: stop.lng },
              map,
              icon: {
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="#1f2937" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2l.64-2.54c.24-.96.36-1.44.08-1.81A2 2 0 0 0 21 12H3a2 2 0 0 0-1.28.65c-.28.37-.16.85.08 1.81L2.46 17H4"/><path d="M2 17h20v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/><path d="M8 21v-2"/><path d="M16 21v-2"/><path d="M12 21v-2"/><path d="M4 12V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6"/><path d="M12 4v8"/></svg>'),
                scaledSize: new google.maps.Size(28, 28),
                anchor: new google.maps.Point(14, 14)
              },
              title: stop.name
            });

            marker.addListener('click', async () => {
              // Open bottom sheet
              document.getElementById('sheet-stop-name').innerText = stop.name;
              document.getElementById('sheet-stop-area').innerText = \`\${stop.area} • \${stop.distance.toFixed(1)} km away\`;
              const sheetBuses = document.getElementById('sheet-buses');
              sheetBuses.innerHTML = renderLoading();
              
              sheet.classList.remove('translate-y-full');
              
              // Fetch buses for this stop
              const busesRes = await API.get(\`/buses/nearby?stop=\${stop.name}\`);
              if (busesRes && !busesRes.error && busesRes.length > 0) {
                sheetBuses.innerHTML = busesRes.map(b => renderBusCard(b)).join('');
              } else {
                sheetBuses.innerHTML = '<p class="text-sm text-gray-500 text-center py-4">No buses found for this stop currently.</p>';
              }
            });
          });
        }
      };

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            userLat = pos.coords.latitude;
            userLng = pos.coords.longitude;
            initGoogleMap();
          },
          (err) => {
            console.warn("Geolocation denied or failed, using default (Majestic, BLR).");
            initGoogleMap();
          },
          { enableHighAccuracy: true, timeout: 5000 }
        );
      } else {
        initGoogleMap();
      }
      
      document.getElementById('recenter-btn').addEventListener('click', () => {
        if (map && userMarker) {
          map.panTo(userMarker.getPosition());
          map.setZoom(15);
        }
      });

      // --- Socket.IO Live Buses ---
      const socket = io();
      const busMarkers = {}; // id -> google.maps.Marker
      
      socket.on('bus_locations', (buses) => {
        if (!map) return;
        buses.forEach(b => {
          if (!busMarkers[b.id]) {
            // Create new bus marker
            busMarkers[b.id] = new google.maps.Marker({
              position: { lat: b.lat, lng: b.lng },
              map,
              icon: {
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#1f2937" stroke="#ffffff" stroke-width="2"/><text x="20" y="24" font-family="Arial" font-weight="bold" font-size="12" fill="white" text-anchor="middle">${b.route_number}</text></svg>`),
                scaledSize: new google.maps.Size(30, 30),
                anchor: new google.maps.Point(15, 15)
              },
              title: `Bus ${b.route_number}`,
              zIndex: 100
            });
            
            // Click to show details in sheet
            busMarkers[b.id].addListener('click', async () => {
              document.getElementById('sheet-stop-name').innerText = `Bus ${b.route_number}`;
              document.getElementById('sheet-stop-area').innerText = `Live Tracking`;
              const sheetBuses = document.getElementById('sheet-buses');
              sheetBuses.innerHTML = renderLoading();
              sheet.classList.remove('translate-y-full');
              
              const bData = await API.get(`/buses/${b.id}`);
              if(bData && !bData.error) {
                sheetBuses.innerHTML = renderBusCard(bData) + `<button onclick="navigate('/tracking/${b.id}')" class="w-full mt-2 py-3 bg-[#00BFA5] text-white rounded-xl font-bold text-sm">FOCUS TRACK</button>`;
              }
            });
          } else {
            // Smoothly move existing marker
            // In a production app, we'd use requestAnimationFrame to interpolate perfectly
            busMarkers[b.id].setPosition({ lat: b.lat, lng: b.lng });
          }
        });
      });

      // Cleanup on unmount (simulated by overwriting render)
      const oldRender = Pages.LiveMap.render;
      Pages.LiveMap.render = async function(p) {
        socket.disconnect();
        Pages.LiveMap.render = oldRender;
        return oldRender(p);
      };

    } catch (err) {
      console.error(err);
      container.innerHTML = '<div class="p-6 text-center text-rose-500">Failed to load map</div>';
    }
  }
};
