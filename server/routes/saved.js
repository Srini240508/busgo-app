const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database');
const { authMiddleware } = require('../middleware/auth');
const router = express.Router();

// GET /api/saved-routes
router.get('/', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const saved = db.prepare(`
      SELECT sr.id, sr.created_at, b.id as bus_id, b.route_number, b.route_name, b.bus_type, b.frequency_mins
      FROM saved_routes sr JOIN buses b ON sr.bus_id = b.id
      WHERE sr.user_id = ? ORDER BY sr.created_at DESC
    `).all(req.userId);
    res.json(saved);
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// POST /api/saved-routes
router.post('/', authMiddleware, (req, res) => {
  try {
    const { busId } = req.body;
    const db = getDb();
    const exists = db.prepare('SELECT id FROM saved_routes WHERE user_id = ? AND bus_id = ?').get(req.userId, busId);
    if (exists) return res.json({ success: true, id: exists.id });
    const id = uuidv4();
    db.prepare('INSERT INTO saved_routes (id,user_id,bus_id) VALUES (?,?,?)').run(id, req.userId, busId);
    res.json({ success: true, id });
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

// DELETE /api/saved-routes/:id
router.delete('/:id', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM saved_routes WHERE id = ? AND user_id = ?').run(req.params.id, req.userId);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'Server error' }); }
});

module.exports = router;
