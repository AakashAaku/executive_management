const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'executive_management',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

async function runMigration() {
  try {
    // Read migration SQL file
    const migrationPath = path.join(__dirname, '../config/migrations/add_goal_daily_updates.sql');
    
    if (!fs.existsSync(migrationPath)) {
      console.error('❌ Migration file not found:', migrationPath);
      process.exit(1);
    }

    const sql = fs.readFileSync(migrationPath, 'utf8');

    console.log('🔄 Running migration: add_goal_daily_updates.sql...');
    console.log('   Creating goal_daily_updates table and adding period fields to goals...\n');
    
    // Execute SQL
    await pool.query(sql);
    
    console.log('✅ Migration completed successfully!');
    console.log('   - goal_daily_updates table created');
    console.log('   - start_date, end_date, period_type columns added to goals table');
    console.log('   - Indexes created\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error running migration:', error.message);
    
    // Check if table already exists
    if (error.message.includes('already exists') || error.code === '42P07') {
      console.log('ℹ️  Table or columns may already exist. This is okay.');
      process.exit(0);
    }
    
    console.error(error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();

