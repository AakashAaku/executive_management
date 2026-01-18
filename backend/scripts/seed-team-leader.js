const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'executive_management',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

async function seedTeamLeader() {
  try {
    // Get first team (Development Team)
    const teamResult = await pool.query(
      "SELECT id FROM teams WHERE name = 'Development Team' LIMIT 1"
    );

    if (teamResult.rows.length === 0) {
      console.error('❌ No team found. Please ensure teams are created first.');
      process.exit(1);
    }

    const teamId = teamResult.rows[0].id;

    // Check if Team Leader user already exists
    const existingLeader = await pool.query(
      "SELECT id FROM users WHERE email = 'teamleader@executivemanagement.com'"
    );

    if (existingLeader.rows.length > 0) {
      console.log('Team Leader user already exists.');
      console.log('Email: teamleader@executivemanagement.com');
      process.exit(0);
    }

    // Default Team Leader credentials
    const leaderEmail = 'teamleader@executivemanagement.com';
    const leaderPassword = 'leader123';
    const leaderFirstName = 'Team';
    const leaderLastName = 'Leader';

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(leaderPassword, salt);

    // Insert Team Leader user
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, team_id, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, email, first_name, last_name, role, team_id`,
      [leaderEmail, passwordHash, leaderFirstName, leaderLastName, 'TEAM_LEADER', teamId, true]
    );

    // Update team to set this user as team leader
    await pool.query(
      'UPDATE teams SET team_leader_id = $1 WHERE id = $2',
      [result.rows[0].id, teamId]
    );

    console.log('✅ Team Leader user created successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('   Email: teamleader@executivemanagement.com');
    console.log('   Password: leader123');
    console.log(`   Team: Development Team (ID: ${teamId})`);
    console.log('\n⚠️  IMPORTANT: Change the default password after first login!');
    
    process.exit(0);
  } catch (error) {
    console.error('Error creating Team Leader user:', error.message);
    process.exit(1);
  }
}

seedTeamLeader();







