const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/teams
// @desc    Get all teams with summary stats (goals, tasks, sprints counts)
// @access  Private
router.get('/', async (req, res) => {
  try {
    let whereClause = '';
    const params = [];
    let paramCount = 0;

    // Filter by team_id for Team Leaders and Members
    if (req.user.role === 'TEAM_LEADER' || req.user.role === 'TEAM_MEMBER') {
      if (!req.user.team_id) {
        return res.json({ teams: [] });
      }
      paramCount++;
      whereClause = `WHERE t.id = $${paramCount}`;
      params.push(req.user.team_id);
    }

    const query = `
      SELECT t.*, 
             u.first_name || ' ' || u.last_name as team_leader_name,
             u.email as team_leader_email,
             COUNT(DISTINCT tm.id) as member_count,
             COUNT(DISTINCT g.id) as goals_count,
             COUNT(DISTINCT CASE WHEN g.status = 'IN_PROGRESS' THEN g.id END) as active_goals_count,
             COUNT(DISTINCT task.id) as tasks_count,
             COUNT(DISTINCT CASE WHEN task.status = 'COMPLETED' THEN task.id END) as completed_tasks_count,
             COUNT(DISTINCT s.id) as sprints_count
      FROM teams t
      LEFT JOIN users u ON t.team_leader_id = u.id
      LEFT JOIN users tm ON tm.team_id = t.id AND tm.role = 'TEAM_MEMBER'
      LEFT JOIN goals g ON g.team_id = t.id
      LEFT JOIN tasks task ON task.goal_id = g.id
      LEFT JOIN sprints s ON s.team_id = t.id
      ${whereClause}
      GROUP BY t.id, u.first_name, u.last_name, u.email
      ORDER BY t.name
    `;

    const result = await pool.query(query, params);
    res.json({ teams: result.rows });
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/teams/:id
// @desc    Get team by ID with goals, tasks, and sprints
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const teamId = parseInt(req.params.id);

    // Check access for Team Leaders
    if (req.user.role === 'TEAM_LEADER' && req.user.team_id !== teamId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const teamResult = await pool.query(
      `SELECT t.*, 
              u.id as team_leader_id, u.first_name || ' ' || u.last_name as team_leader_name,
              u.email as team_leader_email
       FROM teams t
       LEFT JOIN users u ON t.team_leader_id = u.id
       WHERE t.id = $1`,
      [teamId]
    );

    if (teamResult.rows.length === 0) {
      return res.status(404).json({ message: 'Team not found' });
    }

    // Get team members
    const membersResult = await pool.query(
      `SELECT id, email, first_name, last_name, role, phone, position, is_active
       FROM users
       WHERE team_id = $1
       ORDER BY role DESC, first_name`,
      [teamId]
    );

    // Get team goals with task counts and creator role
    // Visibility logic:
    // - CEO sees all goals
    // - Team Leader sees: goals created by team members + goals created by themselves
    // - Team Member sees: goals they created + goals created by team members
    let goalsWhereClause = 'g.team_id = $1';
    const goalsParams = [teamId];

    if (req.user.role === 'TEAM_LEADER') {
      // Team Leader sees goals created by team members or by themselves
      goalsWhereClause += ` AND (
        EXISTS (
          SELECT 1 FROM users u 
          WHERE u.id = g.created_by 
          AND (u.role = 'TEAM_MEMBER' OR (u.role = 'TEAM_LEADER' AND u.id = $2))
        )
      )`;
      goalsParams.push(req.user.id);
    } else if (req.user.role === 'TEAM_MEMBER') {
      // Team Member sees goals they created or goals created by team members
      goalsWhereClause += ` AND (
        g.created_by = $2 OR
        EXISTS (
          SELECT 1 FROM users u 
          WHERE u.id = g.created_by 
          AND u.role = 'TEAM_MEMBER'
          AND u.team_id = $1
        )
      )`;
      goalsParams.push(req.user.id);
    }
    // CEO sees all goals (no additional filter)

    const goalsResult = await pool.query(
      `SELECT g.*,
              creator.first_name || ' ' || creator.last_name as created_by_name,
              creator.role as creator_role,
              creator.email as creator_email,
              COUNT(DISTINCT t.id) as task_count,
              COUNT(DISTINCT CASE WHEN t.status = 'COMPLETED' THEN t.id END) as completed_tasks
       FROM goals g
       LEFT JOIN tasks t ON t.goal_id = g.id
       LEFT JOIN users creator ON g.created_by = creator.id
       WHERE ${goalsWhereClause}
       GROUP BY g.id, creator.first_name, creator.last_name, creator.role, creator.email
       ORDER BY creator.role DESC, g.created_at DESC`,
      goalsParams
    );

    // Get all tasks for this team's goals
    const tasksResult = await pool.query(
      `SELECT t.*,
              g.title as goal_title,
              g.team_id,
              assignee.first_name || ' ' || assignee.last_name as assigned_to_name,
              creator.first_name || ' ' || creator.last_name as created_by_name
       FROM tasks t
       JOIN goals g ON t.goal_id = g.id
       LEFT JOIN users assignee ON t.assigned_to = assignee.id
       LEFT JOIN users creator ON t.created_by = creator.id
       WHERE g.team_id = $1
       ORDER BY t.priority DESC, t.created_at DESC`,
      [teamId]
    );

    // Get sprints for this team
    const sprintsResult = await pool.query(
      `SELECT s.*,
              creator.first_name || ' ' || creator.last_name as created_by_name
       FROM sprints s
       LEFT JOIN users creator ON s.created_by = creator.id
       WHERE s.team_id = $1
       ORDER BY s.start_date DESC`,
      [teamId]
    );

    res.json({
      team: teamResult.rows[0],
      members: membersResult.rows,
      goals: goalsResult.rows,
      tasks: tasksResult.rows,
      sprints: sprintsResult.rows
    });
  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/teams
// @desc    Create new team (CEO only)
// @access  Private (CEO)
router.post('/', authorize('CEO'), async (req, res) => {
  try {
    const { name, description, team_leader_id } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Team name is required' });
    }

    const result = await pool.query(
      `INSERT INTO teams (name, description, team_leader_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name, description || null, team_leader_id || null]
    );

    res.status(201).json({ team: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(400).json({ message: 'Team name already exists' });
    }
    console.error('Create team error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/teams/:id
// @desc    Update team
// @access  Private (CEO)
router.put('/:id', authorize('CEO'), async (req, res) => {
  try {
    const teamId = parseInt(req.params.id);
    const { name, description, team_leader_id } = req.body;

    const updateFields = [];
    const params = [];
    let paramCount = 0;

    if (name !== undefined) {
      paramCount++;
      updateFields.push(`name = $${paramCount}`);
      params.push(name);
    }
    if (description !== undefined) {
      paramCount++;
      updateFields.push(`description = $${paramCount}`);
      params.push(description);
    }
    if (team_leader_id !== undefined) {
      paramCount++;
      updateFields.push(`team_leader_id = $${paramCount}`);
      params.push(team_leader_id);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    paramCount++;
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(teamId);

    const result = await pool.query(
      `UPDATE teams SET ${updateFields.join(', ')} WHERE id = $${paramCount}
       RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Team not found' });
    }

    res.json({ team: result.rows[0] });
  } catch (error) {
    console.error('Update team error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

