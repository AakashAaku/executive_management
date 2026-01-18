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

async function seedTeamMember() {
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

    // Check if Team Member user already exists
    const existingMember = await pool.query(
      "SELECT id FROM users WHERE email = 'teammember@executivemanagement.com'"
    );

    if (existingMember.rows.length > 0) {
      console.log('Team Member user already exists.');
      console.log('Email: teammember@executivemanagement.com');
      process.exit(0);
    }

    // Default Team Member credentials
    const memberEmail = 'teammember@executivemanagement.com';
    const memberPassword = 'member123';
    const memberFirstName = 'Team';
    const memberLastName = 'Member';

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(memberPassword, salt);

    // Insert Team Member user
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, team_id, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, email, first_name, last_name, role, team_id`,
      [memberEmail, passwordHash, memberFirstName, memberLastName, 'TEAM_MEMBER', teamId, true]
    );

    console.log('✅ Team Member user created successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('   Email: teammember@executivemanagement.com');
    console.log('   Password: member123');
    console.log(`   Team: Development Team (ID: ${teamId})`);
    console.log('\n⚠️  IMPORTANT: Change the default password after first login!');
    
    process.exit(0);
  } catch (error) {
    console.error('Error creating Team Member user:', error.message);
    process.exit(1);
  }
}

seedTeamMember();







