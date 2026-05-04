const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const id = uuidv4();
    const passwordHash = bcrypt.hashSync(password, 10);
    const referralCode = 'BG_' + name.split(' ')[0].toUpperCase() + '_' + Math.random().toString(36).substr(2, 4).toUpperCase();

    db.prepare(`
      INSERT INTO users (id, name, email, password_hash, phone, referral_code, wallet_balance, loyalty_points)
      VALUES (?, ?, ?, ?, ?, ?, 100, 0)
    `).run(id, name, email, passwordHash, phone || '', referralCode);

    // Welcome notification
    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, icon)
      VALUES (?, ?, 'Welcome to BusGo! 🎉', 'Your account is ready. Start exploring buses near you and enjoy ₹100 welcome bonus!', 'success', 'lucide:party-popper')
    `).run(uuidv4(), id);

    // Welcome wallet bonus
    db.prepare(`
      INSERT INTO wallet_transactions (id, user_id, amount, type, description)
      VALUES (?, ?, 100, 'credit', 'Welcome bonus')
    `).run(uuidv4(), id);

    const token = jwt.sign({ userId: id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({ token, user: { id, name, email, referralCode } });
  } catch (err) {
    console.error('[Auth] Register error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const validPassword = bcrypt.compareSync(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar_url: user.avatar_url,
        wallet_balance: user.wallet_balance,
        loyalty_points: user.loyalty_points,
        referral_code: user.referral_code
      }
    });
  } catch (err) {
    console.error('[Auth] Login error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  try {
    const db = getDb();
    const user = db.prepare('SELECT id, name, email, phone, avatar_url, wallet_balance, loyalty_points, referral_code, created_at FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error('[Auth] Me error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
