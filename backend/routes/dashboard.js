const express = require('express');
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/dashboard/ceo
// @desc    Get CEO dashboard data
// @access  Private (CEO)
router.get('/ceo', async (req, res) => {
  try {
    if (req.user.role !== 'CEO') {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get all teams with their leaders
    const teamsResult = await pool.query(
      `SELECT t.*, 
              u.first_name || ' ' || u.last_name as team_leader_name,
              COUNT(DISTINCT tm.id) as member_count
       FROM teams t
       LEFT JOIN users u ON t.team_leader_id = u.id
       LEFT JOIN users tm ON tm.team_id = t.id AND tm.role = 'TEAM_MEMBER'
       GROUP BY t.id, u.first_name, u.last_name
       ORDER BY t.name`
    );

    // Get all projects
    const projectsResult = await pool.query(
      'SELECT * FROM projects ORDER BY created_at DESC LIMIT 10'
    );

    // Get all roadmaps
    const roadmapsResult = await pool.query(
      `SELECT r.*, p.name as project_name
       FROM roadmaps r
       LEFT JOIN projects p ON r.project_id = p.id
       ORDER BY r.created_at DESC`
    );

    // Get ticket statistics
    const ticketStatsResult = await pool.query(
      `SELECT 
         COUNT(*) as total_tickets,
         COUNT(CASE WHEN status = 'New' THEN 1 END) as new_tickets,
         COUNT(CASE WHEN status = 'In Progress' THEN 1 END) as in_progress_tickets,
         COUNT(CASE WHEN status = 'Resolved' THEN 1 END) as resolved_tickets,
         COUNT(CASE WHEN status = 'Closed' THEN 1 END) as closed_tickets
       FROM redmine_tickets`
    );

    // Get team performance metrics
    const teamPerformanceResult = await pool.query(
      `SELECT 
         t.id as team_id,
         t.name as team_name,
         COUNT(DISTINCT rt.id) as total_tickets,
         COUNT(DISTINCT CASE WHEN rt.status = 'Resolved' OR rt.status = 'Closed' THEN rt.id END) as completed_tickets,
         COUNT(DISTINCT CASE WHEN rt.status = 'In Progress' THEN rt.id END) as active_tickets
       FROM teams t
       LEFT JOIN redmine_tickets rt ON rt.team_id = t.id
       GROUP BY t.id, t.name`
    );

    // Get pending leave applications
    const leaveApplicationsResult = await pool.query(
      `SELECT la.*, 
              u.first_name || ' ' || u.last_name as applicant_name,
              t.name as team_name
       FROM leave_applications la
       JOIN users u ON la.user_id = u.id
       LEFT JOIN teams t ON u.team_id = t.id
       WHERE la.status = 'PENDING'
       ORDER BY la.created_at DESC`
    );

    // Get organizational settings
    const orgSettingsResult = await pool.query('SELECT * FROM organizational_settings ORDER BY updated_at DESC LIMIT 1');

    res.json({
      teams: teamsResult.rows,
      projects: projectsResult.rows,
      roadmaps: roadmapsResult.rows,
      ticket_stats: ticketStatsResult.rows[0] || {},
      team_performance: teamPerformanceResult.rows,
      pending_leave_applications: leaveApplicationsResult.rows,
      organizational_settings: orgSettingsResult.rows[0] || null
    });
  } catch (error) {
    console.error('Get CEO dashboard error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/dashboard/team-leader
// @desc    Get Team Leader dashboard data
// @access  Private (Team Leader)
router.get('/team-leader', async (req, res) => {
  try {
    if (req.user.role !== 'TEAM_LEADER') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const teamId = req.user.team_id;

    // Get team members
    const membersResult = await pool.query(
      `SELECT id, email, first_name, last_name, role, phone, position, is_active
       FROM users
       WHERE team_id = $1
       ORDER BY role DESC, first_name`,
      [teamId]
    );

    // Get team tickets
    const ticketsResult = await pool.query(
      `SELECT rt.*, 
              u.first_name || ' ' || u.last_name as assigned_to_name
       FROM redmine_tickets rt
       LEFT JOIN users u ON rt.assigned_to = u.id
       WHERE rt.team_id = $1
       ORDER BY rt.updated_on DESC
       LIMIT 50`,
      [teamId]
    );

    // Get team goals
    const goalsResult = await pool.query(
      `SELECT 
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
         COALESCE(task_stats.task_count, 0) as task_count,
         COALESCE(task_stats.completed_tasks, 0) as completed_tasks
       FROM goals g
       LEFT JOIN (
         SELECT 
           goal_id,
           COUNT(DISTINCT id) as task_count,
           COUNT(DISTINCT CASE WHEN status = 'COMPLETED' THEN id END) as completed_tasks
         FROM tasks
         GROUP BY goal_id
       ) task_stats ON task_stats.goal_id = g.id
       WHERE g.team_id = $1
       ORDER BY g.created_at DESC`,
      [teamId]
    );

    // Get active sprints
    const sprintsResult = await pool.query(
      `SELECT * FROM sprints 
       WHERE team_id = $1 AND status = 'ACTIVE'
       ORDER BY start_date DESC`,
      [teamId]
    );

    // Get member workloads
    const workloadsResult = await pool.query(
      `SELECT 
         u.id,
         u.first_name || ' ' || u.last_name as member_name,
         COUNT(DISTINCT rt.id) as ticket_count,
         COUNT(DISTINCT t.id) as task_count,
         COUNT(DISTINCT CASE WHEN t.status = 'BLOCKED' THEN t.id END) as blocked_tasks
       FROM users u
       LEFT JOIN redmine_tickets rt ON rt.assigned_to = u.id
       LEFT JOIN tasks t ON t.assigned_to = u.id
       WHERE u.team_id = $1 AND u.role = 'TEAM_MEMBER'
       GROUP BY u.id, u.first_name, u.last_name`,
      [teamId]
    );

    // Get pending leave applications for team
    const leaveApplicationsResult = await pool.query(
      `SELECT la.*, 
              u.first_name || ' ' || u.last_name as applicant_name
       FROM leave_applications la
       JOIN users u ON la.user_id = u.id
       WHERE u.team_id = $1 AND la.status = 'PENDING'
       ORDER BY la.created_at DESC`,
      [teamId]
    );

    res.json({
      team_members: membersResult.rows,
      tickets: ticketsResult.rows,
      goals: goalsResult.rows,
      active_sprints: sprintsResult.rows,
      member_workloads: workloadsResult.rows,
      pending_leave_applications: leaveApplicationsResult.rows
    });
  } catch (error) {
    console.error('Get Team Leader dashboard error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/dashboard/team-member
// @desc    Get Team Member dashboard data
// @access  Private (Team Member)
router.get('/team-member', async (req, res) => {
  try {
    if (req.user.role !== 'TEAM_MEMBER') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const userId = req.user.id;

    // Get assigned tickets
    const ticketsResult = await pool.query(
      `SELECT rt.*, t.name as team_name
       FROM redmine_tickets rt
       LEFT JOIN teams t ON rt.team_id = t.id
       WHERE rt.assigned_to = $1
       ORDER BY rt.updated_on DESC`,
      [userId]
    );

    // Get assigned tasks
    const tasksResult = await pool.query(
      `SELECT t.*, 
              g.title as goal_title,
              g.team_id
       FROM tasks t
       JOIN goals g ON t.goal_id = g.id
       WHERE t.assigned_to = $1
       ORDER BY t.priority DESC, t.due_date NULLS LAST`,
      [userId]
    );

    // Get active sprint assignments
    const sprintTicketsResult = await pool.query(
      `SELECT rt.*, s.name as sprint_name, s.start_date, s.end_date
       FROM redmine_tickets rt
       JOIN sprints s ON rt.sprint_id = s.id
       WHERE rt.assigned_to = $1 AND s.status = 'ACTIVE'
       ORDER BY rt.priority DESC`,
      [userId]
    );

    // Get recent attendance
    const attendanceResult = await pool.query(
      `SELECT * FROM attendance 
       WHERE user_id = $1
       ORDER BY date DESC
       LIMIT 30`,
      [userId]
    );

    // Get leave applications
    const leaveApplicationsResult = await pool.query(
      `SELECT * FROM leave_applications 
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [userId]
    );

    res.json({
      tickets: ticketsResult.rows,
      tasks: tasksResult.rows,
      sprint_assignments: sprintTicketsResult.rows,
      attendance: attendanceResult.rows,
      leave_applications: leaveApplicationsResult.rows
    });
  } catch (error) {
    console.error('Get Team Member dashboard error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/dashboard/organizational-settings
// @desc    Update organizational settings (Vision, Mission, Goals)
// @access  Private (CEO)
router.put('/organizational-settings', async (req, res) => {
  try {
    if (req.user.role !== 'CEO') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { vision, mission, strategic_goals } = req.body;

    const result = await pool.query(
      `INSERT INTO organizational_settings (vision, mission, strategic_goals, updated_by)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT DO NOTHING
       RETURNING *`,
      [vision || null, mission || null, strategic_goals || null, req.user.id]
    );

    if (result.rows.length === 0) {
      // Update existing
      const updateResult = await pool.query(
        `UPDATE organizational_settings 
         SET vision = $1, mission = $2, strategic_goals = $3, updated_by = $4, updated_at = CURRENT_TIMESTAMP
         RETURNING *`,
        [vision || null, mission || null, strategic_goals || null, req.user.id]
      );
      return res.json({ settings: updateResult.rows[0] });
    }

    res.json({ settings: result.rows[0] });
  } catch (error) {
    console.error('Update organizational settings error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

