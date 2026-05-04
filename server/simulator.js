const { getDb } = require('./database');

// Simple Haversine distance
function calcDist(lat1, lon1, lat2, lon2) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

class BusSimulator {
  constructor(io) {
    this.io = io;
    this.buses = {}; // id -> { data, path: [], currentIndex, currentPos: {lat, lng}, progress, speed }
    this.interval = null;
  }

  init() {
    const db = getDb();
    const allBuses = db.prepare('SELECT id, route_number, route_name FROM buses').all();

    for (const b of allBuses) {
      const stops = db.prepare(`
        SELECT s.lat, s.lng, rs.sequence 
        FROM route_stops rs 
        JOIN bus_stops s ON rs.stop_id = s.id 
        WHERE rs.bus_id = ? 
        ORDER BY rs.sequence
      `).all(b.id);

      if (stops.length > 1) {
        // Random starting segment
        const startIndex = Math.floor(Math.random() * (stops.length - 1));
        this.buses[b.id] = {
          id: b.id,
          route_number: b.route_number,
          path: stops,
          currentIndex: startIndex,
          progress: Math.random(), // 0 to 1 between current and next stop
          speed: 0.005 + (Math.random() * 0.005) // "progress" units per tick
        };
      }
    }
    
    console.log(`[Simulator] Initialized ${Object.keys(this.buses).length} simulated buses.`);
  }

  start() {
    if (this.interval) clearInterval(this.interval);
    this.interval = setInterval(() => this.tick(), 1000); // Update every 1 second
  }

  stop() {
    if (this.interval) clearInterval(this.interval);
  }

  tick() {
    const updates = [];

    for (const id in this.buses) {
      const b = this.buses[id];
      const p1 = b.path[b.currentIndex];
      const p2 = b.path[b.currentIndex + 1];

      b.progress += b.speed;

      if (b.progress >= 1.0) {
        b.currentIndex++;
        b.progress = 0;
        // If reached end of route, restart from beginning
        if (b.currentIndex >= b.path.length - 1) {
          b.currentIndex = 0;
        }
      }

      // Interpolate current position
      const p1Current = b.path[b.currentIndex];
      const p2Current = b.path[b.currentIndex + 1];
      
      const currentLat = p1Current.lat + (p2Current.lat - p1Current.lat) * b.progress;
      const currentLng = p1Current.lng + (p2Current.lng - p1Current.lng) * b.progress;

      b.currentPos = { lat: currentLat, lng: currentLng };

      updates.push({
        id: b.id,
        route_number: b.route_number,
        lat: b.currentPos.lat,
        lng: b.currentPos.lng,
        next_stop_index: b.currentIndex + 1
      });
    }

    // Broadcast to all connected clients
    this.io.emit('bus_locations', updates);
  }
}

module.exports = BusSimulator;
