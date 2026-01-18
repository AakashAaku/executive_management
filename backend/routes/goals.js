const express = require('express');
const pool = require('../config/database');
const emailService = require('../services/emailService');
const { authenticate, isManager } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/goals
// @desc    Get goals
// @access  Private
router.get('/', async (req, res) => {
  try {
    // Build WHERE clause conditions
    const whereConditions = [];
    const params = [];
    let paramCount = 0;

    if (req.user.role === 'CEO') {
      // CEO can see all goals from all teams
      if (req.query.team_id) {
        paramCount++;
        whereConditions.push(`g.team_id = $${paramCount}`);
        params.push(req.query.team_id);
      }
    } else if (req.user.role === 'TEAM_LEADER') {
      // Team Leader can see:
      // 1. Goals created by team members in their team
      // 2. Goals created by themselves (team leaders)
      if (!req.user.team_id) {
        return res.json({ goals: [] });
      }
      paramCount++;
      // Get creator roles for filtering
      whereConditions.push(`(
        g.team_id = $${paramCount} AND (
          EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = g.created_by 
            AND (u.role = 'TEAM_MEMBER' OR (u.role = 'TEAM_LEADER' AND u.id = $${paramCount + 1}))
          )
        )
      )`);
      params.push(req.user.team_id);
      paramCount++;
      params.push(req.user.id);
    } else {
      // Team Members can see:
      // 1. Goals they created
      // 2. Goals created by team members in their team (visible to team leader)
      if (!req.user.team_id) {
        return res.json({ goals: [] });
      }
      paramCount++;
      whereConditions.push(`(
        g.team_id = $${paramCount} AND (
          g.created_by = $${paramCount + 1} OR
          EXISTS (
            SELECT 1 FROM users u 
            WHERE u.id = g.created_by 
            AND u.role = 'TEAM_MEMBER'
            AND u.team_id = $${paramCount}
          )
        )
      )`);
      params.push(req.user.team_id);
      paramCount++;
      params.push(req.user.id);
    }

    if (req.query.status) {
      paramCount++;
      whereConditions.push(`g.status = $${paramCount}`);
      params.push(req.query.status);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Use a subquery approach to avoid GROUP BY issues
    let query = `
      SELECT 
        g.id,
        g.team_id,
        g.title,
        g.description,
        g.status,
        g.priority,
        g.due_date,
        g.start_date,
        g.end_date,
        g.period_type,
        g.created_by,
        g.created_at,
        g.updated_at,
        t.name as team_name,
        u.first_name || ' ' || u.last_name as created_by_name,
        u.role as creator_role,
        u.email as creator_email,
        COALESCE(updates.daily_updates_count, 0) as daily_updates_count,
        COALESCE(updates.today_updates_count, 0) as today_updates_count
      FROM goals g
      LEFT JOIN teams t ON g.team_id = t.id
      LEFT JOIN users u ON g.created_by = u.id
      LEFT JOIN (
        SELECT 
          goal_id,
          COUNT(DISTINCT id) as daily_updates_count,
          COUNT(DISTINCT CASE WHEN update_date = CURRENT_DATE THEN id END) as today_updates_count
        FROM goal_daily_updates
        GROUP BY goal_id
      ) updates ON updates.goal_id = g.id
      ${whereClause}
      ORDER BY g.created_at DESC
    `;

    const result = await pool.query(query, params);
    res.json({ goals: result.rows });
  } catch (error) {
    console.error('Get goals error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      message: 'Failed to load goals', 
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error' 
    });
  }
});

// @route   POST /api/goals
// @desc    Create goal (Team Members, Team Leaders, CEO)
// @access  Private
router.post('/', async (req, res) => {
  try {
    const { team_id, title, description, priority, due_date, start_date, end_date, period_type } = req.body;

    if (!title || !team_id) {
      return res.status(400).json({ message: 'Title and team_id are required' });
    }

    // Check team access
    if (req.user.role === 'TEAM_LEADER' && req.user.team_id !== parseInt(team_id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Team members can only create goals for their own team
    if (req.user.role === 'TEAM_MEMBER' && req.user.team_id !== parseInt(team_id)) {
      return res.status(403).json({ message: 'Access denied. You can only create goals for your team.' });
    }

    const result = await pool.query(
      `INSERT INTO goals (team_id, title, description, priority, due_date, start_date, end_date, period_type, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        team_id, 
        title, 
        description || null, 
        priority || 'MEDIUM', 
        due_date || null,
        start_date || null,
        end_date || null,
        period_type || 'MONTHLY',
        req.user.id
      ]
    );

    res.status(201).json({ goal: result.rows[0] });
  } catch (error) {
    console.error('Create goal error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/goals/:id/tasks
// @desc    Create task for goal
// @access  Private (Team Leader, CEO)
router.post('/:id/tasks', isManager, async (req, res) => {
  try {
    const goalId = parseInt(req.params.id);
    const { title, description, priority, assigned_to, due_date, estimated_hours, feature_id } = req.body;

    if (!title) {
      return res.status(400).json({ message: 'Task title is required' });
    }

    // Verify goal access
    const goalResult = await pool.query('SELECT team_id FROM goals WHERE id = $1', [goalId]);
    if (goalResult.rows.length === 0) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    if (req.user.role === 'TEAM_LEADER' && goalResult.rows[0].team_id !== req.user.team_id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const result = await pool.query(
      `INSERT INTO tasks (goal_id, feature_id, title, description, priority, assigned_to, due_date, estimated_hours, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [goalId, feature_id || null, title, description || null, priority || 'MEDIUM', assigned_to || null, due_date || null, estimated_hours || null, req.user.id]
    );

    const task = result.rows[0];

    // Send email notification if assigned
    if (assigned_to) {
      const assigneeResult = await pool.query('SELECT email, first_name, last_name FROM users WHERE id = $1', [assigned_to]);
      if (assigneeResult.rows.length > 0) {
        await emailService.sendTaskAssignmentEmail(task, assigneeResult.rows[0]);
      }
    }

    res.status(201).json({ task });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/goals/:id/tasks
// @desc    Get tasks for goal
// @access  Private
router.get('/:id/tasks', async (req, res) => {
  try {
    const goalId = parseInt(req.params.id);

    const result = await pool.query(
      `SELECT t.*, 
              u.first_name || ' ' || u.last_name as assigned_to_name,
              u.email as assigned_to_email,
              creator.first_name || ' ' || creator.last_name as created_by_name
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to = u.id
       LEFT JOIN users creator ON t.created_by = creator.id
       WHERE t.goal_id = $1
       ORDER BY t.priority DESC, t.created_at`,
      [goalId]
    );

    res.json({ tasks: result.rows });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/goals/:id/daily-updates
// @desc    Create or update daily goal update
// @access  Private
router.post('/:id/daily-updates', async (req, res) => {
  try {
    const goalId = parseInt(req.params.id);
    const { update_date, tasks_completed, work_done, blockers, next_day_plan, hours_spent } = req.body;
    const userId = req.user.id;

    if (!work_done || !update_date) {
      return res.status(400).json({ message: 'Work done and update date are required' });
    }

    // Verify goal access
    const goalResult = await pool.query(
      'SELECT team_id FROM goals WHERE id = $1',
      [goalId]
    );
    if (goalResult.rows.length === 0) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    const goal = goalResult.rows[0];

    // Check if user is part of the team
    const userResult = await pool.query(
      'SELECT team_id FROM users WHERE id = $1',
      [userId]
    );
    if (userResult.rows.length === 0 || userResult.rows[0].team_id !== goal.team_id) {
      return res.status(403).json({ message: 'Access denied. You must be part of the goal team.' });
    }

    const result = await pool.query(
      `INSERT INTO goal_daily_updates 
       (goal_id, user_id, update_date, tasks_completed, work_done, blockers, next_day_plan, hours_spent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (goal_id, user_id, update_date)
       DO UPDATE SET 
         tasks_completed = EXCLUDED.tasks_completed,
         work_done = EXCLUDED.work_done,
         blockers = EXCLUDED.blockers,
         next_day_plan = EXCLUDED.next_day_plan,
         hours_spent = EXCLUDED.hours_spent,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [
        goalId,
        userId,
        update_date,
        tasks_completed || [],
        work_done,
        blockers || null,
        next_day_plan || null,
        hours_spent || null
      ]
    );

    res.status(201).json({ daily_update: result.rows[0] });
  } catch (error) {
    console.error('Create daily update error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/goals/:id/daily-updates
// @desc    Get daily updates for a goal
// @access  Private
router.get('/:id/daily-updates', async (req, res) => {
  try {
    const goalId = parseInt(req.params.id);
    const { start_date, end_date, user_id } = req.query;

    // Verify goal access
    const goalResult = await pool.query(
      'SELECT team_id FROM goals WHERE id = $1',
      [goalId]
    );
    if (goalResult.rows.length === 0) {
      return res.status(404).json({ message: 'Goal not found' });
    }

    const goal = goalResult.rows[0];

    // Check access based on role
    if (req.user.role === 'TEAM_MEMBER') {
      const userResult = await pool.query(
        'SELECT team_id FROM users WHERE id = $1',
        [req.user.id]
      );
      if (userResult.rows.length === 0 || userResult.rows[0].team_id !== goal.team_id) {
        return res.status(403).json({ message: 'Access denied' });
      }
    } else if (req.user.role === 'TEAM_LEADER' && req.user.team_id !== goal.team_id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    let query = `
      SELECT gdu.*,
             u.first_name || ' ' || u.last_name as user_name,
             u.email as user_email
      FROM goal_daily_updates gdu
      JOIN users u ON gdu.user_id = u.id
      WHERE gdu.goal_id = $1
    `;
    const params = [goalId];
    let paramCount = 1;

    if (user_id) {
      paramCount++;
      query += ` AND gdu.user_id = $${paramCount}`;
      params.push(user_id);
    } else if (req.user.role === 'TEAM_MEMBER') {
      // Team members can only see their own updates
      paramCount++;
      query += ` AND gdu.user_id = $${paramCount}`;
      params.push(req.user.id);
    }

    if (start_date) {
      paramCount++;
      query += ` AND gdu.update_date >= $${paramCount}`;
      params.push(start_date);
    }

    if (end_date) {
      paramCount++;
      query += ` AND gdu.update_date <= $${paramCount}`;
      params.push(end_date);
    }

    query += ' ORDER BY gdu.update_date DESC, gdu.created_at DESC';

    const result = await pool.query(query, params);
    res.json({ daily_updates: result.rows });
  } catch (error) {
    console.error('Get daily updates error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/goals/:id/daily-updates/today
// @desc    Get today's daily update for current user
// @access  Private
router.get('/:id/daily-updates/today', async (req, res) => {
  try {
    const goalId = parseInt(req.params.id);
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];

    const result = await pool.query(
      `SELECT gdu.*,
              u.first_name || ' ' || u.last_name as user_name
       FROM goal_daily_updates gdu
       JOIN users u ON gdu.user_id = u.id
       WHERE gdu.goal_id = $1 AND gdu.user_id = $2 AND gdu.update_date = $3`,
      [goalId, userId, today]
    );

    if (result.rows.length === 0) {
      return res.json({ daily_update: null });
    }

    res.json({ daily_update: result.rows[0] });
  } catch (error) {
    console.error('Get today daily update error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/goals/tasks/:id
// @desc    Update task
// @access  Private
router.put('/tasks/:id', async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const { status, actual_hours, description } = req.body;

    // Check access
    const taskResult = await pool.query(
      'SELECT t.*, g.team_id FROM tasks t JOIN goals g ON t.goal_id = g.id WHERE t.id = $1',
      [taskId]
    );

    if (taskResult.rows.length === 0) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const task = taskResult.rows[0];

    // Only assigned user or manager can update
    if (req.user.role === 'TEAM_MEMBER' && task.assigned_to !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.user.role === 'TEAM_LEADER' && task.team_id !== req.user.team_id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const updateFields = [];
    const params = [];
    let paramCount = 0;

    if (status !== undefined) {
      paramCount++;
      updateFields.push(`status = $${paramCount}`);
      params.push(status);
    }
    if (actual_hours !== undefined) {
      paramCount++;
      updateFields.push(`actual_hours = $${paramCount}`);
      params.push(actual_hours);
    }
    if (description !== undefined) {
      paramCount++;
      updateFields.push(`description = $${paramCount}`);
      params.push(description);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    paramCount++;
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(taskId);

    const result = await pool.query(
      `UPDATE tasks SET ${updateFields.join(', ')} WHERE id = $${paramCount}
       RETURNING *`,
      params
    );

    res.json({ task: result.rows[0] });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/goals/import-dev-team
// @desc    Import Development Team Goals (5-month roadmap)
// @access  Private (CEO, Team Leader)
router.post('/import-dev-team', isManager, async (req, res) => {
  try {
    // Get Development Team
    const teamResult = await pool.query(
      "SELECT id FROM teams WHERE name = 'Development Team' LIMIT 1"
    );
    if (teamResult.rows.length === 0) {
      return res.status(404).json({ message: 'Development Team not found' });
    }
    const teamId = teamResult.rows[0].id;

    // Check if goals already exist
    const existingGoals = await pool.query(
      'SELECT id, title FROM goals WHERE team_id = $1 AND title LIKE $2',
      [teamId, 'Month %: %']
    );

    if (existingGoals.rows.length > 0 && !req.body.force) {
      return res.status(400).json({ 
        message: 'Development Team goals already exist. Use force=true to re-import.',
        existing_goals: existingGoals.rows
      });
    }

    // Delete existing goals if force is true
    if (req.body.force && existingGoals.rows.length > 0) {
      await pool.query('DELETE FROM goals WHERE team_id = $1 AND title LIKE $2', [teamId, 'Month %: %']);
    }

    // Import goals (simplified version - full import should use the script)
    const goalsData = [
      {
        month: 1,
        title: 'Month 1: Foundation & Governance',
        description: 'Weeks 1-4: Assessment, Setup, Script Management & Process',
        start_date: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        end_date: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0]
      },
      {
        month: 2,
        title: 'Month 2: Automation Foundation',
        description: 'Weeks 5-8: CI/CD Pipeline and Initial ERP/CRM Improvements',
        start_date: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString().split('T')[0],
        end_date: new Date(new Date().getFullYear(), new Date().getMonth() + 2, 0).toISOString().split('T')[0]
      },
      {
        month: 3,
        title: 'Month 3: Quality & Performance',
        description: 'Weeks 9-12: Comprehensive Testing and Performance Optimization Phase 1',
        start_date: new Date(new Date().getFullYear(), new Date().getMonth() + 2, 1).toISOString().split('T')[0],
        end_date: new Date(new Date().getFullYear(), new Date().getMonth() + 3, 0).toISOString().split('T')[0]
      },
      {
        month: 4,
        title: 'Month 4: Modernization & Refactoring',
        description: 'Weeks 13-16: Architecture Refactoring and ERP/CRM Redesign Phase 2',
        start_date: new Date(new Date().getFullYear(), new Date().getMonth() + 3, 1).toISOString().split('T')[0],
        end_date: new Date(new Date().getFullYear(), new Date().getMonth() + 4, 0).toISOString().split('T')[0]
      },
      {
        month: 5,
        title: 'Month 5: AI Integration & Finalization',
        description: 'Weeks 17-20: AI Feature Deployment and Final Optimization & Handover',
        start_date: new Date(new Date().getFullYear(), new Date().getMonth() + 4, 1).toISOString().split('T')[0],
        end_date: new Date(new Date().getFullYear(), new Date().getMonth() + 5, 0).toISOString().split('T')[0]
      }
    ];

    const createdGoals = [];

    for (const goalData of goalsData) {
      const result = await pool.query(
        `INSERT INTO goals (
          team_id, title, description, priority, period_type,
          start_date, end_date, due_date, status, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
          teamId,
          goalData.title,
          goalData.description,
          'HIGH',
          'MONTHLY',
          goalData.start_date,
          goalData.end_date,
          goalData.end_date,
          'PENDING',
          req.user.id
        ]
      );
      createdGoals.push(result.rows[0]);
    }

    res.status(201).json({ 
      message: 'Development Team goals imported successfully. Run npm run import-dev-goals for full import with tasks.',
      goals: createdGoals
    });
  } catch (error) {
    console.error('Import dev team goals error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

