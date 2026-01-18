# Database Setup Instructions

## Quick Setup

Run these commands in order:

```bash
# 1. Navigate to backend directory
cd backend

# 2. Create the database and seed with schema + default CEO user
npm run init-db

# This will:
# - Create the database
# - Run the schema (create tables, indexes, default teams)
# - Create a default CEO user for testing
```

**Default CEO Login Credentials:**
- Email: `ceo@executivemanagement.com`
- Password: `admin123`

⚠️ **IMPORTANT:** Change the default password after first login!

### Alternative: Step by Step

```bash
# 1. Create the database
npm run create-db

# 2. Run the schema and seed CEO user
npm run setup-db

# Or if you only need to create CEO user (after schema is already set up):
npm run seed-ceo
```

## Manual Setup (Alternative)

If you prefer to set up the database manually:

### 1. Create the database using PostgreSQL command line:

```bash
# Using psql
psql -U postgres
CREATE DATABASE executive_management;
\q

# Or using createdb command
createdb -U postgres executive_management
```

### 2. Run the schema SQL file:

```bash
# Using psql
psql -U postgres -d executive_management -f config/database.sql

# Or from the backend directory
psql -U postgres -d executive_management < config/database.sql
```

## Verify Setup

After running the setup, you can verify by connecting to the database:

```bash
psql -U postgres -d executive_management

# Check if tables exist
\dt

# Check if teams were inserted
SELECT * FROM teams;

# Exit
\q
```

## Environment Variables

Make sure your `.env` file in the `backend` directory has the correct database credentials:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=executive_management
DB_USER=postgres
DB_PASSWORD=your_password
```

## Troubleshooting

### Error: "role does not exist"
- Make sure PostgreSQL is installed and running
- Check that the user specified in `DB_USER` exists
- Default PostgreSQL user is usually `postgres`

### Error: "password authentication failed"
- Verify your `DB_PASSWORD` in the `.env` file
- Make sure PostgreSQL is configured to accept password authentication

### Error: "connection refused"
- Make sure PostgreSQL service is running
- Check that `DB_HOST` and `DB_PORT` are correct
- Default PostgreSQL port is 5432

