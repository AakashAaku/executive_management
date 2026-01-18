# Quick Start Guide

## 🚀 Setup Database and Seed Default CEO User

Run this single command to set up everything:

```bash
cd backend
npm run init-db
```

This will:
1. ✅ Create the `executive_management` database
2. ✅ Create all tables, indexes, and constraints
3. ✅ Insert default teams (Development, QA, Support, Marketing, etc.)
4. ✅ Create a default CEO user for testing

## 🔐 Default CEO Login Credentials

After running `npm run init-db`, you can login with:

- **Email:** `ceo@executivemanagement.com`
- **Password:** `admin123`

⚠️ **IMPORTANT:** Change the default password after first login!

## 📋 Available Commands

```bash
# Create database only
npm run create-db

# Setup schema + seed CEO user
npm run setup-db

# Seed CEO user only (if schema already exists)
npm run seed-ceo

# Create database + setup schema + seed CEO (all-in-one)
npm run init-db

# Start development server
npm run dev
```

## 🧪 Testing the Application

1. **Start the backend:**
   ```bash
   cd backend
   npm run dev
   ```

2. **Start the frontend (in another terminal):**
   ```bash
   cd frontend
   npm start
   ```

3. **Login:**
   - Open http://localhost:3000
   - Use the CEO credentials above
   - You'll be redirected to the CEO Dashboard

## 📝 What You Can Do as CEO

- ✅ View organization-wide dashboard
- ✅ Create and manage Team Leaders
- ✅ Create and manage Teams
- ✅ Create Projects and Roadmaps
- ✅ View all tickets across all teams
- ✅ Manage organizational vision, mission, and strategic goals
- ✅ Approve/reject leave applications
- ✅ View attendance records for all users

## 🔄 Next Steps

1. Create Team Leaders for each team
2. Create Team Members
3. Set up organizational vision and mission
4. Create projects and roadmaps
5. Sync Redmine tickets (if using Redmine)

## 🆘 Troubleshooting

### Database already exists?
The script will skip creation if the database exists. To recreate:
```bash
# Drop and recreate (WARNING: This deletes all data!)
dropdb -U postgres executive_management
npm run init-db
```

### CEO user already exists?
The script will skip CEO creation if the user exists. To recreate:
```bash
# Delete existing CEO user first (via psql or API)
# Then run:
npm run seed-ceo
```

### Connection errors?
- Check PostgreSQL is running: `pg_isready`
- Verify `.env` file has correct credentials
- Ensure database exists: `npm run create-db`

