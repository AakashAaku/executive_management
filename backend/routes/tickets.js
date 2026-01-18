const express = require('express');
const pool = require('../config/database');
const redmineService = require('../services/redmineService');
const { authenticate, canAccessTeam } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   POST /api/tickets/sync/:teamId
// @desc    Sync Redmine tickets for a team (optionally for a sprint)
// @access  Private (Team Leader, CEO)
router.post('/sync/:teamId', canAccessTeam, async (req, res) => {
  try {
    const teamId = parseInt(req.params.teamId);
    const { sprint_id } = req.body; // Optional sprint_id

    const result = await redmineService.syncTicketsForTeam(teamId, sprint_id || null);
    res.json(result);
  } catch (error) {
    console.error('Sync tickets error:', error);
    res.status(500).json({ message: 'Error syncing tickets', error: error.message });
  }
});

// @route   POST /api/tickets/sync-recent-sprint/:teamId
// @desc    Sync Redmine tickets for the most recent sprint
// @access  Private (Team Leader, CEO)
router.post('/sync-recent-sprint/:teamId', canAccessTeam, async (req, res) => {
  try {
    const teamId = parseInt(req.params.teamId);

    // Get the most recent sprint for this team
    const sprintResult = await pool.query(
      `SELECT id, name FROM sprints 
       WHERE team_id = $1 
       ORDER BY start_date DESC, created_at DESC 
       LIMIT 1`,
      [teamId]
    );

    if (sprintResult.rows.length === 0) {
      return res.status(404).json({ 
        message: 'No sprints found for this team',
        syncedCount: 0 
      });
    }

    const sprint = sprintResult.rows[0];
    const result = await redmineService.syncTicketsForTeam(teamId, sprint.id);
    
    res.json({
      ...result,
      sprint_name: sprint.name
    });
  } catch (error) {
    console.error('Sync recent sprint tickets error:', error);
    res.status(500).json({ message: 'Error syncing tickets', error: error.message });
  }
});

// @route   GET /api/tickets
// @desc    Get tickets (filtered by user role)
// @access  Private
router.get('/', async (req, res) => {
  try {
    let query = `
      SELECT rt.*, 
             u.first_name || ' ' || u.last_name as assigned_to_name,
             u.email as assigned_to_email,
             t.name as team_name
      FROM redmine_tickets rt
      LEFT JOIN users u ON rt.assigned_to = u.id
      LEFT JOIN teams t ON rt.team_id = t.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (req.user.role === 'CEO') {
      // CEO can see all tickets
      if (req.query.team_id) {
        paramCount++;
        query += ` AND rt.team_id = $${paramCount}`;
        params.push(req.query.team_id);
      }
    } else if (req.user.role === 'TEAM_LEADER') {
      // Team Leader can only see their team's tickets
      paramCount++;
      query += ` AND rt.team_id = $${paramCount}`;
      params.push(req.user.team_id);
    } else {
      // Team Members can only see their own tickets
      paramCount++;
      query += ` AND rt.assigned_to = $${paramCount}`;
      params.push(req.user.id);
    }

    if (req.query.status) {
      paramCount++;
      query += ` AND rt.status = $${paramCount}`;
      params.push(req.query.status);
    }

    if (req.query.sprint_id) {
      paramCount++;
      query += ` AND rt.sprint_id = $${paramCount}`;
      params.push(req.query.sprint_id);
    }

    query += ' ORDER BY rt.updated_on DESC LIMIT 100';

    const result = await pool.query(query, params);
    res.json({ tickets: result.rows });
  } catch (error) {
    console.error('Get tickets error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/tickets/:id
// @desc    Get ticket by ID
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const ticketId = parseInt(req.params.id);

    const result = await pool.query(
      `SELECT rt.*, 
              u.first_name || ' ' || u.last_name as assigned_to_name,
              u.email as assigned_to_email,
              t.name as team_name
       FROM redmine_tickets rt
       LEFT JOIN users u ON rt.assigned_to = u.id
       LEFT JOIN teams t ON rt.team_id = t.id
       WHERE rt.id = $1`,
      [ticketId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    const ticket = result.rows[0];

    // Check access permissions
    if (req.user.role === 'TEAM_MEMBER' && ticket.assigned_to !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.user.role === 'TEAM_LEADER' && ticket.team_id !== req.user.team_id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ ticket });
  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/tickets/sprints
// @desc    Get sprints for current user's team
// @access  Private
router.get('/sprints', async (req, res) => {
  try {
    let query = 'SELECT id, name, start_date, end_date, status FROM sprints WHERE 1=1';
    const params = [];
    let paramCount = 0;

    if (req.user.role === 'TEAM_LEADER' || req.user.role === 'TEAM_MEMBER') {
      if (!req.user.team_id) {
        return res.json({ sprints: [] });
      }
      paramCount++;
      query += ` AND team_id = $${paramCount}`;
      params.push(req.user.team_id);
    }

    query += ' ORDER BY start_date DESC';

    const result = await pool.query(query, params);
    res.json({ sprints: result.rows });
  } catch (error) {
    console.error('Get sprints error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/tickets/:id/assign
// @desc    Assign ticket to user
// @access  Private (Team Leader, CEO)
router.put('/:id/assign', async (req, res) => {
  try {
    const ticketId = parseInt(req.params.id);
    const { user_id, sprint_id } = req.body;

    if (!user_id) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    // Check if user has permission
    if (req.user.role === 'TEAM_MEMBER') {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get ticket to check team
    const ticketResult = await pool.query('SELECT team_id FROM redmine_tickets WHERE id = $1', [ticketId]);
    if (ticketResult.rows.length === 0) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (req.user.role === 'TEAM_LEADER' && ticketResult.rows[0].team_id !== req.user.team_id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update ticket
    const updateFields = ['assigned_to = $1'];
    const params = [user_id];
    let paramCount = 1;

    if (sprint_id !== undefined) {
      paramCount++;
      updateFields.push(`sprint_id = $${paramCount}`);
      params.push(sprint_id);
    }

    paramCount++;
    params.push(ticketId);

    const result = await pool.query(
      `UPDATE redmine_tickets SET ${updateFields.join(', ')} WHERE id = $${paramCount}
       RETURNING *`,
      params
    );

    // Update in Redmine
    await redmineService.assignTicketToUser(ticketId, user_id);

    res.json({ ticket: result.rows[0] });
  } catch (error) {
    console.error('Assign ticket error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

