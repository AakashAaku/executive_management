const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// Verify JWT token
const authenticate = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Verify user still exists and is active
    const result = await pool.query(
      'SELECT id, email, role, team_id, is_active FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0 || !result.rows[0].is_active) {
      return res.status(401).json({ message: 'User not found or inactive' });
    }

    req.user = result.rows[0];
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// Role-based authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `Access denied. Required role: ${roles.join(' or ')}` 
      });
    }

    next();
  };
};

// Check if user is CEO or Team Leader
const isManager = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  if (req.user.role !== 'CEO' && req.user.role !== 'TEAM_LEADER') {
    return res.status(403).json({ message: 'Access denied. Manager role required' });
  }

  next();
};

// Check if user can access team data (CEO can access all, Team Leader only their team)
const canAccessTeam = async (req, res, next) => {
  try {
    if (req.user.role === 'CEO') {
      return next();
    }

    if (req.user.role === 'TEAM_LEADER') {
      const teamId = req.params.teamId || req.body.team_id || req.query.team_id;
      
      if (teamId) {
        const result = await pool.query(
          'SELECT team_leader_id FROM teams WHERE id = $1',
          [teamId]
        );

        if (result.rows.length === 0) {
          return res.status(404).json({ message: 'Team not found' });
        }

        if (result.rows[0].team_leader_id !== req.user.id) {
          return res.status(403).json({ message: 'Access denied. You can only access your own team' });
        }
      }
    }

    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  authenticate,
  authorize,
  isManager,
  canAccessTeam
};

