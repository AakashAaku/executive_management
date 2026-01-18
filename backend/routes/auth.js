const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/auth/register
// @desc    Register a new user (CEO or Team Leader only)
// @access  Private (CEO, Team Leader)
router.post('/register', authenticate, async (req, res) => {
  try {
    // Only CEO and Team Leaders can create users
    if (req.user.role !== 'CEO' && req.user.role !== 'TEAM_LEADER') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { email, password, first_name, last_name, role, team_id, phone, position } = req.body;

    // Validation
    if (!email || !password || !first_name || !last_name || !role) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Role validation
    if (req.user.role === 'TEAM_LEADER' && role !== 'TEAM_MEMBER') {
      return res.status(403).json({ message: 'Team Leaders can only create Team Members' });
    }

    // Team validation for Team Leaders
    if (req.user.role === 'TEAM_LEADER') {
      const teamCheck = await pool.query(
        'SELECT team_leader_id FROM teams WHERE id = $1',
        [team_id]
      );

      if (teamCheck.rows.length === 0 || teamCheck.rows[0].team_leader_id !== req.user.id) {
        return res.status(403).json({ message: 'You can only add members to your own team' });
      }
    }

    // Check if user already exists
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, team_id, phone, position, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, email, first_name, last_name, role, team_id, phone, position, created_at`,
      [email, passwordHash, first_name, last_name, role, team_id || null, phone || null, position || null, req.user.id]
    );

    // If Team Leader, update team's team_leader_id
    if (role === 'TEAM_LEADER' && team_id) {
      await pool.query(
        'UPDATE teams SET team_leader_id = $1 WHERE id = $2',
        [result.rows[0].id, team_id]
      );
    }

    res.status(201).json({
      message: 'User created successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Find user
    const result = await pool.query(
      `SELECT u.*, t.name as team_name 
       FROM users u 
       LEFT JOIN teams t ON u.team_id = t.id 
       WHERE u.email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Check if user is active
    if (!user.is_active) {
      return res.status(403).json({ message: 'Account is deactivated' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Update last login
    await pool.query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    // Remove password from response
    delete user.password_hash;

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        team_id: user.team_id,
        team_name: user.team_name,
        phone: user.phone,
        position: user.position
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.*, t.name as team_name 
       FROM users u 
       LEFT JOIN teams t ON u.team_id = t.id 
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = result.rows[0];
    delete user.password_hash;

    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

