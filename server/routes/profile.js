const express = require('express');
const { getDb } = require('../database');
const { authMiddleware } = require('../middleware/auth');
const router = express.Router();

// GET /api/profile
router.get('/', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const user = db.prepare('SELECT id,name,email,phone,avatar_url,created_at FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const crowdReports = db.prepare('SELECT COUNT(*) as c FROM crowd_reports WHERE user_id = ?').get(req.userId).c;
    const savedRoutes = db.prepare('SELECT COUNT(*) as c FROM saved_routes WHERE user_id = ?').get(req.userId).c;
    res.json({ ...user, crowdReports, savedRoutes });
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// PUT /api/profile
router.put('/', authMiddleware, (req, res) => {
  try {
    const { name, phone } = req.body;
    const db = getDb();
    if (name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.userId);
    if (phone) db.prepare('UPDATE users SET phone = ? WHERE id = ?').run(phone, req.userId);
    const user = db.prepare('SELECT id,name,email,phone,avatar_url FROM users WHERE id = ?').get(req.userId);
    res.json(user);
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

module.exports = router;
