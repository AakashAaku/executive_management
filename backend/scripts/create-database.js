const { Pool } = require('pg');
require('dotenv').config();

// Connect to PostgreSQL server (not to a specific database)
const adminPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'i@m@PG',
  database: 'postgres' // Connect to default postgres database
});

async function createDatabase() {
  const dbName = process.env.DB_NAME || 'executive_management';
  
  try {
    // Check if database exists
    const checkResult = await adminPool.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName]
    );

    if (checkResult.rows.length > 0) {
      console.log(`Database "${dbName}" already exists.`);
      process.exit(0);
    }

    // Create database
    await adminPool.query(`CREATE DATABASE ${dbName}`);
    console.log(`Database "${dbName}" created successfully.`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error creating database:', error.message);
    process.exit(1);
  }
}

createDatabase();

