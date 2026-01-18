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

async function seedCEO() {
  try {
    // Check if CEO user already exists
    const existingCEO = await pool.query(
      "SELECT id FROM users WHERE email = 'ceo@executivemanagement.com'"
    );

    if (existingCEO.rows.length > 0) {
      console.log('CEO user already exists.');
      console.log('Email: ceo@executivemanagement.com');
      process.exit(0);
    }

    // Default CEO credentials
    const ceoEmail = 'ceo@executivemanagement.com';
    const ceoPassword = 'admin123';
    const ceoFirstName = 'CEO';
    const ceoLastName = 'Administrator';

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(ceoPassword, salt);

    // Insert CEO user
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, email, first_name, last_name, role`,
      [ceoEmail, passwordHash, ceoFirstName, ceoLastName, 'CEO', true]
    );

    console.log('✅ CEO user created successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('   Email: ceo@executivemanagement.com');
    console.log('   Password: admin123');
    console.log('\n⚠️  IMPORTANT: Change the default password after first login!');
    
    process.exit(0);
  } catch (error) {
    console.error('Error creating CEO user:', error.message);
    process.exit(1);
  }
}

seedCEO();

