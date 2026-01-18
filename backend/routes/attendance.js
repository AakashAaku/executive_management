const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   POST /api/attendance/punch-in
// @desc    Punch in for attendance
// @access  Private
router.post('/punch-in', async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];

    // Check if already punched in today
    const existingResult = await pool.query(
      'SELECT * FROM attendance WHERE user_id = $1 AND date = $2',
      [userId, today]
    );

    if (existingResult.rows.length > 0 && existingResult.rows[0].punch_out === null) {
      return res.status(400).json({ message: 'Already punched in today' });
    }

    // Create or update attendance record
    const result = await pool.query(
      `INSERT INTO attendance (user_id, punch_in, date)
       VALUES ($1, CURRENT_TIMESTAMP, $2)
       ON CONFLICT (user_id, date) 
       DO UPDATE SET punch_in = CURRENT_TIMESTAMP
       RETURNING *`,
      [userId, today]
    );

    res.json({ attendance: result.rows[0] });
  } catch (error) {
    console.error('Punch in error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/attendance/punch-out
// @desc    Punch out for attendance
// @access  Private
router.post('/punch-out', async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];

    // Get today's attendance
    const attendanceResult = await pool.query(
      'SELECT * FROM attendance WHERE user_id = $1 AND date = $2',
      [userId, today]
    );

    if (attendanceResult.rows.length === 0) {
      return res.status(400).json({ message: 'Please punch in first' });
    }

    if (attendanceResult.rows[0].punch_out !== null) {
      return res.status(400).json({ message: 'Already punched out today' });
    }

    // Calculate total hours
    const punchIn = new Date(attendanceResult.rows[0].punch_in);
    const punchOut = new Date();
    const totalHours = (punchOut - punchIn) / (1000 * 60 * 60);

    // Determine status
    let status = 'PRESENT';
    const workStartTime = new Date(punchIn);
    workStartTime.setHours(9, 0, 0, 0); // Assuming 9 AM start time

    if (punchIn > workStartTime) {
      status = 'LATE';
    }

    // Update attendance
    const result = await pool.query(
      `UPDATE attendance 
       SET punch_out = CURRENT_TIMESTAMP, 
           total_hours = $1,
           status = $2
       WHERE user_id = $3 AND date = $4
       RETURNING *`,
      [totalHours, status, userId, today]
    );

    res.json({ attendance: result.rows[0] });
  } catch (error) {
    console.error('Punch out error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/attendance
// @desc    Get attendance records
// @access  Private
router.get('/', async (req, res) => {
  try {
    let query = `
      SELECT a.*, 
             u.first_name || ' ' || u.last_name as user_name,
             u.email as user_email
      FROM attendance a
      JOIN users u ON a.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (req.user.role === 'CEO') {
      // CEO can see all attendance
      if (req.query.user_id) {
        paramCount++;
        query += ` AND a.user_id = $${paramCount}`;
        params.push(req.query.user_id);
      }
      if (req.query.team_id) {
        paramCount++;
        query += ` AND u.team_id = $${paramCount}`;
        params.push(req.query.team_id);
      }
    } else if (req.user.role === 'TEAM_LEADER') {
      // Team Leader can see their team's attendance
      paramCount++;
      query += ` AND u.team_id = $${paramCount}`;
      params.push(req.user.team_id);
    } else {
      // Team Members can only see their own attendance
      paramCount++;
      query += ` AND a.user_id = $${paramCount}`;
      params.push(req.user.id);
    }

    if (req.query.start_date) {
      paramCount++;
      query += ` AND a.date >= $${paramCount}`;
      params.push(req.query.start_date);
    }

    if (req.query.end_date) {
      paramCount++;
      query += ` AND a.date <= $${paramCount}`;
      params.push(req.query.end_date);
    }

    query += ' ORDER BY a.date DESC LIMIT 100';

    const result = await pool.query(query, params);
    res.json({ attendance: result.rows });
  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

