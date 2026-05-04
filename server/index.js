require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initializeDatabase, seedDatabase } = require('./database');

const http = require('http');
const { Server } = require('socket.io');
const BusSimulator = require('./simulator');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(express.static(path.join(__dirname, '..')));

// ─── API Routes ───
app.use('/api/auth', require('./routes/auth'));
app.use('/api/buses', require('./routes/buses'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/saved-routes', require('./routes/saved'));
app.use('/api/notifications', require('./routes/notifications'));

app.get('/api/config', (req, res) => {
  res.json({
    googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || ''
  });
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// SPA Fallback
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

(async () => {
  try {
    await initializeDatabase();
    await seedDatabase();
    
    // Start Simulation
    const simulator = new BusSimulator(io);
    simulator.init();
    simulator.start();

    server.listen(PORT, () => console.log(`\n🚌 BusGo BMTC Tracker (Live) running at http://localhost:${PORT}\n`));
  } catch (err) { console.error('Failed to start:', err); process.exit(1); }
})();
