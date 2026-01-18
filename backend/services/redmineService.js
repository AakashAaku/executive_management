const axios = require('axios');
const pool = require('../config/database');

// Normalize Redmine URL (remove trailing slash)
const normalizeUrl = (url) => {
  if (!url) return null;
  return url.replace(/\/+$/, '');
};

const REDMINE_URL = normalizeUrl(process.env.REDMINE_URL) || 'http://helpdesk.hitechnepal.com.np:82/redmine';
const REDMINE_USERNAME = process.env.REDMINE_USERNAME || 'aakash';
const REDMINE_PASSWORD = process.env.REDMINE_PASSWORD || 'Dev@Hitech';
const REDMINE_API_KEY = process.env.REDMINE_API_KEY;

// Create axios instance for Redmine API with Basic Auth
const redmineClient = axios.create({
  baseURL: REDMINE_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  // Use Basic Auth if username/password provided, otherwise use API key
  auth: REDMINE_USERNAME && REDMINE_PASSWORD 
    ? { username: REDMINE_USERNAME, password: REDMINE_PASSWORD }
    : undefined,
  timeout: 30000 // 30 second timeout
});

// Add API key header if provided and no username/password
if (REDMINE_API_KEY && (!REDMINE_USERNAME || !REDMINE_PASSWORD)) {
  redmineClient.defaults.headers['X-Redmine-API-Key'] = REDMINE_API_KEY;
}

// Sync tickets from Redmine for a specific team
const syncTicketsForTeam = async (teamId, sprintId = null) => {
  try {
    if (!REDMINE_URL) {
      throw new Error('Redmine URL is missing');
    }

    // Get team members
    const teamMembersResult = await pool.query(
      'SELECT id, email FROM users WHERE team_id = $1 AND role = $2',
      [teamId, 'TEAM_MEMBER']
    );

    // Build query parameters
    const params = {
      limit: 100,
      status_id: 'open'
    };

    // If sprint ID is provided, get sprint details and filter by version/custom field
    let sprintVersionId = null;
    if (sprintId) {
      const sprintResult = await pool.query(
        'SELECT name FROM sprints WHERE id = $1',
        [sprintId]
      );
      if (sprintResult.rows.length > 0) {
        const sprintName = sprintResult.rows[0].name;
        // Try to find version in Redmine by name (Sprint 4, etc.)
        // Redmine uses "fixed_version_id" for versions/sprints
        try {
          const versionsResponse = await redmineClient.get('/versions.json');
          const versions = versionsResponse.data.versions || [];
          const matchingVersion = versions.find(v => 
            v.name && sprintName.toLowerCase().includes(v.name.toLowerCase())
          );
          if (matchingVersion) {
            sprintVersionId = matchingVersion.id;
            params.fixed_version_id = sprintVersionId;
          }
        } catch (versionError) {
          console.warn('Could not fetch versions from Redmine:', versionError.message);
        }
      }
    }

    // Fetch tickets from Redmine
    const response = await redmineClient.get('/issues.json', { params });

    const tickets = response.data.issues || [];
    let syncedCount = 0;

    for (const ticket of tickets) {
      // Map Redmine user to our user by email or custom field
      let assignedUserId = null;
      if (ticket.assigned_to) {
        const userResult = await pool.query(
          'SELECT id FROM users WHERE email = $1',
          [ticket.assigned_to.mail || ticket.assigned_to.email]
        );
        if (userResult.rows.length > 0) {
          assignedUserId = userResult.rows[0].id;
        }
      }

      // Upsert ticket
      await pool.query(
        `INSERT INTO redmine_tickets 
         (redmine_id, subject, description, status, priority, assigned_to, team_id, sprint_id, project_id, tracker, created_on, updated_on, due_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (redmine_id) 
         DO UPDATE SET 
           subject = EXCLUDED.subject,
           description = EXCLUDED.description,
           status = EXCLUDED.status,
           priority = EXCLUDED.priority,
           assigned_to = EXCLUDED.assigned_to,
           sprint_id = COALESCE(EXCLUDED.sprint_id, redmine_tickets.sprint_id),
           updated_on = EXCLUDED.updated_on,
           due_date = EXCLUDED.due_date,
           synced_at = CURRENT_TIMESTAMP`,
        [
          ticket.id,
          ticket.subject,
          ticket.description || '',
          ticket.status?.name || 'Open',
          ticket.priority?.name || 'Normal',
          assignedUserId,
          teamId,
          sprintId, // Store our sprint_id
          ticket.project?.id || null,
          ticket.tracker?.name || 'Bug',
          ticket.created_on ? new Date(ticket.created_on) : null,
          ticket.updated_on ? new Date(ticket.updated_on) : null,
          ticket.due_date ? new Date(ticket.due_date) : null
        ]
      );
      syncedCount++;
    }

    return { success: true, syncedCount, totalTickets: tickets.length, sprintId };
  } catch (error) {
    console.error('Error syncing Redmine tickets:', error);
    if (error.response) {
      console.error('Redmine API Error:', error.response.status, error.response.data);
    }
    throw error;
  }
};

// Get tickets for a user
const getTicketsForUser = async (userId) => {
  try {
    const result = await pool.query(
      `SELECT rt.*, t.name as team_name, u.first_name, u.last_name
       FROM redmine_tickets rt
       LEFT JOIN teams t ON rt.team_id = t.id
       LEFT JOIN users u ON rt.assigned_to = u.id
       WHERE rt.assigned_to = $1
       ORDER BY rt.updated_on DESC`,
      [userId]
    );
    return result.rows;
  } catch (error) {
    console.error('Error fetching tickets for user:', error);
    throw error;
  }
};

// Get tickets for a team
const getTicketsForTeam = async (teamId) => {
  try {
    const result = await pool.query(
      `SELECT rt.*, u.first_name, u.last_name, u.email
       FROM redmine_tickets rt
       LEFT JOIN users u ON rt.assigned_to = u.id
       WHERE rt.team_id = $1
       ORDER BY rt.updated_on DESC`,
      [teamId]
    );
    return result.rows;
  } catch (error) {
    console.error('Error fetching tickets for team:', error);
    throw error;
  }
};

// Assign ticket to user
const assignTicketToUser = async (ticketId, userId) => {
  try {
    const result = await pool.query(
      'UPDATE redmine_tickets SET assigned_to = $1 WHERE id = $2 RETURNING *',
      [userId, ticketId]
    );

    // Optionally update in Redmine as well
    if (result.rows.length > 0 && REDMINE_URL && REDMINE_API_KEY) {
      const ticket = result.rows[0];
      try {
        await redmineClient.put(`/issues/${ticket.redmine_id}.json`, {
          issue: {
            assigned_to_id: userId // Adjust based on your Redmine user mapping
          }
        });
      } catch (redmineError) {
        console.error('Error updating ticket in Redmine:', redmineError);
        // Continue even if Redmine update fails
      }
    }

    return result.rows[0];
  } catch (error) {
    console.error('Error assigning ticket:', error);
    throw error;
  }
};

module.exports = {
  syncTicketsForTeam,
  getTicketsForUser,
  getTicketsForTeam,
  assignTicketToUser
};

