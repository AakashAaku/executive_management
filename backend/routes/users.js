const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize, canAccessTeam } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/users
// @desc    Get all users (filtered by role)
// @access  Private (CEO sees all, Team Leader sees their team)
router.get('/', async (req, res) => {
  try {
    let query = `
      SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.team_id, 
             u.phone, u.position, u.is_active, u.last_login, u.created_at,
             t.name as team_name
      FROM users u
      LEFT JOIN teams t ON u.team_id = t.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (req.user.role === 'CEO') {
      // CEO can see all users
      if (req.query.role) {
        paramCount++;
        query += ` AND u.role = $${paramCount}`;
        params.push(req.query.role);
      }
      if (req.query.team_id) {
        paramCount++;
        query += ` AND u.team_id = $${paramCount}`;
        params.push(req.query.team_id);
      }
    } else if (req.user.role === 'TEAM_LEADER') {
      // Team Leader can only see their team members
      paramCount++;
      query += ` AND u.team_id = $${paramCount}`;
      params.push(req.user.team_id);
    } else {
      // Team Members can only see themselves
      paramCount++;
      query += ` AND u.id = $${paramCount}`;
      params.push(req.user.id);
    }

    query += ' ORDER BY u.created_at DESC';

    const result = await pool.query(query, params);
    res.json({ users: result.rows });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);

    // Check access permissions
    if (req.user.role === 'TEAM_MEMBER' && req.user.id !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.user.role === 'TEAM_LEADER') {
      const userResult = await pool.query('SELECT team_id FROM users WHERE id = $1', [userId]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }
      if (userResult.rows[0].team_id !== req.user.team_id) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    const result = await pool.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.team_id, 
              u.phone, u.position, u.skills, u.is_active, u.last_login, u.created_at,
              t.name as team_name
       FROM users u
       LEFT JOIN teams t ON u.team_id = t.id
       WHERE u.id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/users/:id
// @desc    Update user
// @access  Private (CEO, Team Leader for their team, or self)
router.put('/:id', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { first_name, last_name, phone, position, skills, is_active } = req.body;

    // Check access permissions
    if (req.user.role === 'TEAM_MEMBER' && req.user.id !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.user.role === 'TEAM_LEADER') {
      const userResult = await pool.query('SELECT team_id FROM users WHERE id = $1', [userId]);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }
      if (userResult.rows[0].team_id !== req.user.team_id) {
        return res.status(403).json({ message: 'Access denied' });
      }
      // Team Leaders cannot deactivate users
      if (is_active === false) {
        return res.status(403).json({ message: 'Only CEO can deactivate users' });
      }
    }

    const updateFields = [];
    const params = [];
    let paramCount = 0;

    if (first_name !== undefined) {
      paramCount++;
      updateFields.push(`first_name = $${paramCount}`);
      params.push(first_name);
    }
    if (last_name !== undefined) {
      paramCount++;
      updateFields.push(`last_name = $${paramCount}`);
      params.push(last_name);
    }
    if (phone !== undefined) {
      paramCount++;
      updateFields.push(`phone = $${paramCount}`);
      params.push(phone);
    }
    if (position !== undefined) {
      paramCount++;
      updateFields.push(`position = $${paramCount}`);
      params.push(position);
    }
    if (skills !== undefined) {
      paramCount++;
      updateFields.push(`skills = $${paramCount}`);
      params.push(Array.isArray(skills) ? skills : [skills]);
    }
    if (is_active !== undefined && req.user.role === 'CEO') {
      paramCount++;
      updateFields.push(`is_active = $${paramCount}`);
      params.push(is_active);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    paramCount++;
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(userId);

    const result = await pool.query(
      `UPDATE users SET ${updateFields.join(', ')} WHERE id = $${paramCount}
       RETURNING id, email, first_name, last_name, role, team_id, phone, position, skills, is_active`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

