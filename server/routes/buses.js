const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database');
const { authMiddleware, optionalAuth } = require('../middleware/auth');
const router = express.Router();

const predictCrowd = (baseStatus, busType, stopName, travelTime) => {
  let score = 0;
  if (baseStatus === 'empty') score += 10;
  else if (baseStatus === 'moderate') score += 40;
  else if (baseStatus === 'crowded') score += 80;
  else score += 30;

  if (busType.includes('Ordinary')) score += 15;
  if (busType.includes('Vajra')) score -= 10;

  const hour = new Date().getHours();
  let rushHour = false;
  if ((hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20)) {
    score += 25; rushHour = true;
  }

  const hubs = ['Majestic', 'Silk Board', 'Koramangala', 'ITPL', 'Electronic City', 'MG Road'];
  let hubImpact = false;
  if (hubs.some(h => (stopName||'').includes(h))) {
    score += 20; hubImpact = true;
  }

  if (travelTime > 30) score = (score * 0.6) + (50 * 0.4);
  score = Math.max(0, Math.min(100, score));

  let status = 'unknown';
  if (score < 35) status = 'empty';
  else if (score < 75) status = 'moderate';
  else status = 'crowded';

  return { status, score: Math.round(score), factors: { rushHour, hubImpact, travelTime } };
};

// GET /api/buses/search?from=X&to=Y — find buses connecting two stops
router.get('/search', optionalAuth, (req, res) => {
  try {
    const { from, to, type } = req.query;
    console.log('[DEBUG /search]', { from, to, type });
    const db = getDb();
    let results = [];

    if (from && to) {
      // 1. Direct Journeys
      const directBuses = db.prepare(`
        SELECT DISTINCT b.*, rs1.sequence as from_seq, rs2.sequence as to_seq,
          rs1.est_time_mins as from_time, rs2.est_time_mins as to_time,
          s1.name as from_stop, s2.name as to_stop
        FROM buses b
        JOIN route_stops rs1 ON rs1.bus_id = b.id
        JOIN route_stops rs2 ON rs2.bus_id = b.id
        JOIN bus_stops s1 ON rs1.stop_id = s1.id
        JOIN bus_stops s2 ON rs2.stop_id = s2.id
        WHERE LOWER(s1.name) LIKE LOWER(?) AND LOWER(s2.name) LIKE LOWER(?)
        AND rs1.sequence < rs2.sequence
      `).all(`%${from}%`, `%${to}%`);

      const enrichBus = (b, fromName, toName, tTime) => {
        const latest = db.prepare('SELECT status FROM crowd_reports WHERE bus_id = ? ORDER BY created_at DESC LIMIT 1').get(b.id);
        const liveStatus = latest?.status || 'unknown';
        const prediction = predictCrowd(liveStatus, b.bus_type, fromName, tTime);
        return {
          id: b.id, route_number: b.route_number, route_name: b.route_name,
          bus_type: b.bus_type, frequency_mins: b.frequency_mins,
          crowd: { status: liveStatus, predicted: prediction },
          from_stop: fromName, to_stop: toName, travel_time: tTime
        };
      };

      for (const dbus of directBuses) {
        if (type && type !== 'all' && !dbus.bus_type.toLowerCase().includes(type.toLowerCase())) continue;
        results.push({
          id: `dir-${dbus.id}`,
          type: 'direct',
          total_time: dbus.to_time - dbus.from_time,
          legs: [ enrichBus(dbus, dbus.from_stop, dbus.to_stop, dbus.to_time - dbus.from_time) ]
        });
      }

      // 2. Transfer Journeys (1-hop)
      if (results.length < 5) {
        const transfers = db.prepare(`
          SELECT
            b1.id as b1_id, b1.route_number as b1_route, b1.route_name as b1_name, b1.bus_type as b1_type, b1.frequency_mins as b1_freq,
            b2.id as b2_id, b2.route_number as b2_route, b2.route_name as b2_name, b2.bus_type as b2_type, b2.frequency_mins as b2_freq,
            s_transfer.name as transfer_stop, s_start.name as start_stop, s_end.name as end_stop,
            (rs1_trans.est_time_mins - rs1_start.est_time_mins) as b1_time,
            (rs2_end.est_time_mins - rs2_trans.est_time_mins) as b2_time
          FROM bus_stops s_start
          JOIN route_stops rs1_start ON s_start.id = rs1_start.stop_id
          JOIN buses b1 ON rs1_start.bus_id = b1.id
          JOIN route_stops rs1_trans ON b1.id = rs1_trans.bus_id
          JOIN bus_stops s_transfer ON rs1_trans.stop_id = s_transfer.id
          JOIN route_stops rs2_trans ON s_transfer.id = rs2_trans.stop_id
          JOIN buses b2 ON rs2_trans.bus_id = b2.id
          JOIN route_stops rs2_end ON b2.id = rs2_end.bus_id
          JOIN bus_stops s_end ON rs2_end.stop_id = s_end.id
          WHERE LOWER(s_start.name) LIKE LOWER(?) AND LOWER(s_end.name) LIKE LOWER(?)
            AND rs1_start.sequence < rs1_trans.sequence
            AND rs2_trans.sequence < rs2_end.sequence
            AND b1.id != b2.id
          GROUP BY b1.id, b2.id, s_transfer.id
          ORDER BY (b1_time + b2_time) ASC
          LIMIT 10
        `).all(`%${from}%`, `%${to}%`);

        for (const t of transfers) {
          if (type && type !== 'all' && (!t.b1_type.toLowerCase().includes(type.toLowerCase()) || !t.b2_type.toLowerCase().includes(type.toLowerCase()))) continue;
          
          const bus1 = enrichBus({ id: t.b1_id, route_number: t.b1_route, route_name: t.b1_name, bus_type: t.b1_type, frequency_mins: t.b1_freq }, t.start_stop, t.transfer_stop, t.b1_time);
          const bus2 = enrichBus({ id: t.b2_id, route_number: t.b2_route, route_name: t.b2_name, bus_type: t.b2_type, frequency_mins: t.b2_freq }, t.transfer_stop, t.end_stop, t.b2_time);
          
          // Add roughly 10 mins penalty for transfer waiting
          results.push({
            id: `trans-${t.b1_id}-${t.b2_id}`,
            type: 'transfer',
            transfer_stop: t.transfer_stop,
            total_time: t.b1_time + t.b2_time + 10,
            legs: [ bus1, bus2 ]
          });
        }
      }
      
      // Sort by fastest
      results.sort((a, b) => a.total_time - b.total_time);

    } else {
      // Return flat list of direct buses (legacy support)
      const allB = db.prepare('SELECT * FROM buses').all();
      results = allB.map(b => {
        const latest = db.prepare('SELECT status FROM crowd_reports WHERE bus_id = ? ORDER BY created_at DESC LIMIT 1').get(b.id);
        const liveStatus = latest?.status || 'unknown';
        const prediction = predictCrowd(liveStatus, b.bus_type, 'Any', 0);
        return {
          id: `dir-${b.id}`, type: 'direct', total_time: 0,
          legs: [{ id: b.id, route_number: b.route_number, route_name: b.route_name, bus_type: b.bus_type, frequency_mins: b.frequency_mins, crowd: { status: liveStatus, predicted: prediction }, from_stop: 'Any', to_stop: 'Any', travel_time: 0 }]
        };
      });
    }

    res.json({ count: results.length, results: results });
  } catch (err) {
    console.error('[Buses] Search error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/buses/stops — list all stops (for autocomplete)
router.get('/stops', (req, res) => {
  try {
    const { q } = req.query;
    const db = getDb();
    let stops;
    if (q) {
      stops = db.prepare('SELECT * FROM bus_stops WHERE LOWER(name) LIKE LOWER(?) ORDER BY name LIMIT 15').all(`%${q}%`);
    } else {
      stops = db.prepare('SELECT * FROM bus_stops ORDER BY name').all();
    }
    res.json(stops);
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// GET /api/buses/nearby?stop=X — buses near a stop
router.get('/nearby', (req, res) => {
  try {
    const { stop } = req.query;
    const db = getDb();
    const buses = db.prepare(`
      SELECT DISTINCT b.*, s.name as stop_name
      FROM buses b
      JOIN route_stops rs ON rs.bus_id = b.id
      JOIN bus_stops s ON rs.stop_id = s.id
      WHERE LOWER(s.name) LIKE LOWER(?)
    `).all(`%${stop || 'Majestic'}%`);

    const enriched = buses.map(b => {
      const latest = db.prepare('SELECT status FROM crowd_reports WHERE bus_id = ? ORDER BY created_at DESC LIMIT 1').get(b.id);
      return { ...b, crowd_status: latest?.status || 'unknown' };
    });
    res.json(enriched);
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// GET /api/buses/nearby-stops?lat=X&lng=Y&radius=Z — stops near coordinates
router.get('/nearby-stops', (req, res) => {
  try {
    const { lat, lng, radius } = req.query;
    if (!lat || !lng) return res.status(400).json({ error: 'lat and lng required' });
    const rad = parseFloat(radius) || 3.0; // default 3km

    const db = getDb();
    const stops = db.prepare('SELECT * FROM bus_stops').all();

    // Haversine formula
    const R = 6371; // Earth's radius in km
    const dLat = (lat2, lat1) => (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2, lng1) => (lng2 - lng1) * Math.PI / 180;
    
    const nearby = stops.map(s => {
      const dlat = dLat(s.lat, parseFloat(lat));
      const dlng = dLng(s.lng, parseFloat(lng));
      const a = Math.sin(dlat/2)*Math.sin(dlat/2) +
                Math.cos(parseFloat(lat)*Math.PI/180) * Math.cos(s.lat*Math.PI/180) * 
                Math.sin(dlng/2)*Math.sin(dlng/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const dist = R * c;
      return { ...s, distance: dist };
    }).filter(s => s.distance <= rad).sort((a,b) => a.distance - b.distance);

    res.json(nearby);
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// GET /api/buses/:busId — bus detail with stops
router.get('/:busId', (req, res) => {
  try {
    const db = getDb();
    const bus = db.prepare('SELECT * FROM buses WHERE id = ?').get(req.params.busId);
    if (!bus) return res.status(404).json({ error: 'Bus not found' });

    const stops = db.prepare(`
      SELECT rs.sequence, rs.distance_km, rs.est_time_mins, s.id as stop_id, s.name, s.area, s.lat, s.lng
      FROM route_stops rs JOIN bus_stops s ON rs.stop_id = s.id
      WHERE rs.bus_id = ? ORDER BY rs.sequence
    `).all(bus.id);

    const reports = db.prepare('SELECT cr.*, s.name as stop_name FROM crowd_reports cr LEFT JOIN bus_stops s ON cr.stop_id = s.id WHERE cr.bus_id = ? ORDER BY cr.created_at DESC LIMIT 10').all(bus.id);
    const liveStatus = reports[0]?.status || 'unknown';
    const prediction = predictCrowd(liveStatus, bus.bus_type, bus.route_name, 0);

    res.json({ ...bus, stops, crowd: { status: liveStatus, predicted: prediction, reports } });
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// POST /api/buses/crowd-report — submit crowd status
router.post('/crowd-report', authMiddleware, (req, res) => {
  try {
    const { busId, status, stopId } = req.body;
    if (!busId || !status) return res.status(400).json({ error: 'busId and status required' });
    const db = getDb();
    const id = uuidv4();
    db.prepare('INSERT INTO crowd_reports (id,user_id,bus_id,status,stop_id) VALUES (?,?,?,?,?)').run(id, req.userId, busId, status, stopId || null);
    res.json({ success: true, id });
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

module.exports = router;
