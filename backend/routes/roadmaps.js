const express = require('express');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/roadmaps
// @desc    Get all roadmaps
// @access  Private
router.get('/', async (req, res) => {
  try {
    let query = `
      SELECT r.*, 
             p.name as project_name,
             u.first_name || ' ' || u.last_name as created_by_name
      FROM roadmaps r
      LEFT JOIN projects p ON r.project_id = p.id
      LEFT JOIN users u ON r.created_by = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (req.query.project_id) {
      paramCount++;
      query += ` AND r.project_id = $${paramCount}`;
      params.push(req.query.project_id);
    }

    query += ' ORDER BY r.created_at DESC';

    const result = await pool.query(query, params);
    res.json({ roadmaps: result.rows });
  } catch (error) {
    console.error('Get roadmaps error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/roadmaps/:id
// @desc    Get roadmap with features, requirements, and bugs
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const roadmapId = parseInt(req.params.id);

    // Get roadmap
    const roadmapResult = await pool.query(
      `SELECT r.*, p.name as project_name
       FROM roadmaps r
       LEFT JOIN projects p ON r.project_id = p.id
       WHERE r.id = $1`,
      [roadmapId]
    );

    if (roadmapResult.rows.length === 0) {
      return res.status(404).json({ message: 'Roadmap not found' });
    }

    // Get features
    const featuresResult = await pool.query(
      `SELECT f.*, 
              u.first_name || ' ' || u.last_name as assigned_to_name
       FROM features f
       LEFT JOIN users u ON f.assigned_to = u.id
       WHERE f.roadmap_id = $1
       ORDER BY f.priority DESC, f.created_at`,
      [roadmapId]
    );

    // Get requirements and bugs for each feature
    const features = await Promise.all(
      featuresResult.rows.map(async (feature) => {
        const [requirements, bugs] = await Promise.all([
          pool.query(
            'SELECT * FROM requirements WHERE feature_id = $1 ORDER BY priority DESC, created_at',
            [feature.id]
          ),
          pool.query(
            `SELECT b.*, 
                    u.first_name || ' ' || u.last_name as assigned_to_name,
                    reporter.first_name || ' ' || reporter.last_name as reported_by_name
             FROM bugs b
             LEFT JOIN users u ON b.assigned_to = u.id
             LEFT JOIN users reporter ON b.reported_by = reporter.id
             WHERE b.feature_id = $1
             ORDER BY b.severity DESC, b.created_at`,
            [feature.id]
          )
        ]);

        return {
          ...feature,
          requirements: requirements.rows,
          bugs: bugs.rows
        };
      })
    );

    res.json({
      roadmap: roadmapResult.rows[0],
      features
    });
  } catch (error) {
    console.error('Get roadmap error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/roadmaps
// @desc    Create new roadmap
// @access  Private (CEO)
router.post('/', authorize('CEO'), async (req, res) => {
  try {
    const { project_id, name, description, version } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Roadmap name is required' });
    }

    const result = await pool.query(
      `INSERT INTO roadmaps (project_id, name, description, version, created_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [project_id || null, name, description || null, version || null, req.user.id]
    );

    res.status(201).json({ roadmap: result.rows[0] });
  } catch (error) {
    console.error('Create roadmap error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/roadmaps/:id/features
// @desc    Add feature to roadmap
// @access  Private (CEO)
router.post('/:id/features', authorize('CEO'), async (req, res) => {
  try {
    const roadmapId = parseInt(req.params.id);
    const { name, description, priority, assigned_to, start_date, due_date } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Feature name is required' });
    }

    const result = await pool.query(
      `INSERT INTO features (roadmap_id, name, description, priority, assigned_to, start_date, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [roadmapId, name, description || null, priority || 'MEDIUM', assigned_to || null, start_date || null, due_date || null]
    );

    res.status(201).json({ feature: result.rows[0] });
  } catch (error) {
    console.error('Create feature error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/roadmaps/features/:id/requirements
// @desc    Add requirement to feature
// @access  Private (CEO)
router.post('/features/:id/requirements', authorize('CEO'), async (req, res) => {
  try {
    const featureId = parseInt(req.params.id);
    const { description, priority } = req.body;

    if (!description) {
      return res.status(400).json({ message: 'Requirement description is required' });
    }

    const result = await pool.query(
      `INSERT INTO requirements (feature_id, description, priority)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [featureId, description, priority || 'MEDIUM']
    );

    res.status(201).json({ requirement: result.rows[0] });
  } catch (error) {
    console.error('Create requirement error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/roadmaps/features/:id/bugs
// @desc    Add bug to feature
// @access  Private
router.post('/features/:id/bugs', authenticate, async (req, res) => {
  try {
    const featureId = parseInt(req.params.id);
    const { title, description, severity, assigned_to } = req.body;

    if (!title) {
      return res.status(400).json({ message: 'Bug title is required' });
    }

    const result = await pool.query(
      `INSERT INTO bugs (feature_id, title, description, severity, assigned_to, reported_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [featureId, title, description || null, severity || 'MEDIUM', assigned_to || null, req.user.id]
    );

    res.status(201).json({ bug: result.rows[0] });
  } catch (error) {
    console.error('Create bug error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

