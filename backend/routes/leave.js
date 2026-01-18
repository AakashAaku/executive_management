const express = require('express');
const pool = require('../config/database');
const emailService = require('../services/emailService');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   POST /api/leave
// @desc    Submit leave application
// @access  Private
router.post('/', async (req, res) => {
  try {
    const { leave_type, start_date, end_date, reason } = req.body;

    if (!leave_type || !start_date || !end_date) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Calculate days
    const start = new Date(start_date);
    const end = new Date(end_date);
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

    // Create leave application
    const result = await pool.query(
      `INSERT INTO leave_applications (user_id, leave_type, start_date, end_date, days, reason)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [req.user.id, leave_type, start_date, end_date, days, reason || null]
    );

    const leaveApp = result.rows[0];

    // Get applicant info
    const applicantResult = await pool.query(
      'SELECT first_name, last_name, email, role, team_id FROM users WHERE id = $1',
      [req.user.id]
    );
    const applicant = applicantResult.rows[0];

    // Get approvers (HR and supervisor)
    const approvers = [];

    // Always notify HR
    const hrResult = await pool.query(
      "SELECT id, email, first_name, last_name FROM users WHERE role = 'TEAM_LEADER' AND team_id IN (SELECT id FROM teams WHERE name = 'HR Team')"
    );
    approvers.push(...hrResult.rows);

    // Notify CEO if Team Leader, or Team Leader if Team Member
    if (applicant.role === 'TEAM_LEADER') {
      const ceoResult = await pool.query(
        "SELECT id, email, first_name, last_name FROM users WHERE role = 'CEO'"
      );
      approvers.push(...ceoResult.rows);
    } else if (applicant.role === 'TEAM_MEMBER' && applicant.team_id) {
      const teamLeaderResult = await pool.query(
        'SELECT u.id, u.email, u.first_name, u.last_name FROM users u JOIN teams t ON t.team_leader_id = u.id WHERE t.id = $1',
        [applicant.team_id]
      );
      approvers.push(...teamLeaderResult.rows);
    }

    // Send email notifications
    if (approvers.length > 0) {
      await emailService.sendLeaveApplicationEmail(leaveApp, applicant, approvers);
    }

    res.status(201).json({ leave_application: leaveApp });
  } catch (error) {
    console.error('Create leave application error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/leave
// @desc    Get leave applications
// @access  Private
router.get('/', async (req, res) => {
  try {
    let query = `
      SELECT la.*, 
             u.first_name || ' ' || u.last_name as applicant_name,
             u.email as applicant_email,
             u.role as applicant_role,
             approver.first_name || ' ' || approver.last_name as approved_by_name
      FROM leave_applications la
      JOIN users u ON la.user_id = u.id
      LEFT JOIN users approver ON la.approved_by = approver.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (req.user.role === 'CEO') {
      // CEO can see all leave applications
      if (req.query.user_id) {
        paramCount++;
        query += ` AND la.user_id = $${paramCount}`;
        params.push(req.query.user_id);
      }
    } else if (req.user.role === 'TEAM_LEADER') {
      // Team Leader can see their team's leave applications
      paramCount++;
      query += ` AND u.team_id = $${paramCount}`;
      params.push(req.user.team_id);
    } else {
      // Team Members can only see their own leave applications
      paramCount++;
      query += ` AND la.user_id = $${paramCount}`;
      params.push(req.user.id);
    }

    if (req.query.status) {
      paramCount++;
      query += ` AND la.status = $${paramCount}`;
      params.push(req.query.status);
    }

    query += ' ORDER BY la.created_at DESC';

    const result = await pool.query(query, params);
    res.json({ leave_applications: result.rows });
  } catch (error) {
    console.error('Get leave applications error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/leave/:id/approve
// @desc    Approve leave application
// @access  Private (CEO, Team Leader, HR)
router.put('/:id/approve', async (req, res) => {
  try {
    const leaveId = parseInt(req.params.id);

    // Get leave application
    const leaveResult = await pool.query(
      `SELECT la.*, u.role as applicant_role, u.team_id as applicant_team_id
       FROM leave_applications la
       JOIN users u ON la.user_id = u.id
       WHERE la.id = $1`,
      [leaveId]
    );

    if (leaveResult.rows.length === 0) {
      return res.status(404).json({ message: 'Leave application not found' });
    }

    const leaveApp = leaveResult.rows[0];

    // Check permissions
    if (req.user.role === 'TEAM_MEMBER') {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.user.role === 'TEAM_LEADER') {
      if (leaveApp.applicant_role === 'TEAM_LEADER' || leaveApp.applicant_team_id !== req.user.team_id) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    // Update leave application
    const result = await pool.query(
      `UPDATE leave_applications 
       SET status = 'APPROVED', 
           approved_by = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [req.user.id, leaveId]
    );

    res.json({ leave_application: result.rows[0] });
  } catch (error) {
    console.error('Approve leave error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/leave/:id/reject
// @desc    Reject leave application
// @access  Private (CEO, Team Leader, HR)
router.put('/:id/reject', async (req, res) => {
  try {
    const leaveId = parseInt(req.params.id);
    const { rejection_reason } = req.body;

    // Get leave application
    const leaveResult = await pool.query(
      `SELECT la.*, u.role as applicant_role, u.team_id as applicant_team_id
       FROM leave_applications la
       JOIN users u ON la.user_id = u.id
       WHERE la.id = $1`,
      [leaveId]
    );

    if (leaveResult.rows.length === 0) {
      return res.status(404).json({ message: 'Leave application not found' });
    }

    const leaveApp = leaveResult.rows[0];

    // Check permissions
    if (req.user.role === 'TEAM_MEMBER') {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.user.role === 'TEAM_LEADER') {
      if (leaveApp.applicant_role === 'TEAM_LEADER' || leaveApp.applicant_team_id !== req.user.team_id) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    // Update leave application
    const result = await pool.query(
      `UPDATE leave_applications 
       SET status = 'REJECTED', 
           approved_by = $1,
           rejection_reason = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [req.user.id, rejection_reason || null, leaveId]
    );

    res.json({ leave_application: result.rows[0] });
  } catch (error) {
    console.error('Reject leave error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

