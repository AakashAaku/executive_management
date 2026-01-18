const fs = require('fs');
const path = require('path');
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

async function setupDatabase() {
  try {
    // Read SQL file
    const sqlPath = path.join(__dirname, '../config/database.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('Running database schema...');
    
    // Execute SQL
    await pool.query(sql);
    
    console.log('Database schema created successfully!');
    console.log('Default teams have been inserted.');
    
    // Create default CEO user
    await createDefaultCEO();
    
    console.log('\n✅ Database setup completed successfully!');
    console.log('\n📋 Default CEO Login Credentials:');
    console.log('   Email: ceo@executivemanagement.com');
    console.log('   Password: admin123');
    console.log('\n⚠️  IMPORTANT: Change the default password after first login!');
    
    process.exit(0);
  } catch (error) {
    console.error('Error setting up database:', error.message);
    console.error(error);
    process.exit(1);
  }
}

async function createDefaultCEO() {
  try {
    // Check if CEO user already exists
    const existingCEO = await pool.query(
      "SELECT id FROM users WHERE email = 'ceo@executivemanagement.com'"
    );

    if (existingCEO.rows.length > 0) {
      console.log('CEO user already exists. Skipping creation.');
      return;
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
    await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [ceoEmail, passwordHash, ceoFirstName, ceoLastName, 'CEO', true]
    );

    console.log('✅ Default CEO user created successfully!');
  } catch (error) {
    console.error('Error creating CEO user:', error.message);
    throw error;
  }
}

setupDatabase();

