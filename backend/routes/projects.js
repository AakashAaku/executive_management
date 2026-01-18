const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/projects
// @desc    Get all projects
// @access  Private
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*, 
              u.first_name || ' ' || u.last_name as created_by_name
       FROM projects p
       LEFT JOIN users u ON p.created_by = u.id
       ORDER BY p.created_at DESC`
    );
    res.json({ projects: result.rows });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/projects
// @desc    Create new project
// @access  Private (CEO)
router.post('/', authorize('CEO'), async (req, res) => {
  try {
    const { name, description, start_date, end_date } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    const result = await pool.query(
      `INSERT INTO projects (name, description, start_date, end_date, created_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name, description || null, start_date || null, end_date || null, req.user.id]
    );

    res.status(201).json({ project: result.rows[0] });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/projects/:id
// @desc    Update project
// @access  Private (CEO)
router.put('/:id', authorize('CEO'), async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const { name, description, status, start_date, end_date } = req.body;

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
    if (status !== undefined) {
      paramCount++;
      updateFields.push(`status = $${paramCount}`);
      params.push(status);
    }
    if (start_date !== undefined) {
      paramCount++;
      updateFields.push(`start_date = $${paramCount}`);
      params.push(start_date);
    }
    if (end_date !== undefined) {
      paramCount++;
      updateFields.push(`end_date = $${paramCount}`);
      params.push(end_date);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    paramCount++;
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(projectId);

    const result = await pool.query(
      `UPDATE projects SET ${updateFields.join(', ')} WHERE id = $${paramCount}
       RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json({ project: result.rows[0] });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

