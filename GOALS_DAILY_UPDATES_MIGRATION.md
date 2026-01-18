# Goals Daily Updates Migration Guide

This guide explains how to add the new Goals Daily Updates feature to your existing database.

## What's New

1. **Time Period Fields for Goals**: Goals now support `start_date`, `end_date`, and `period_type` fields
2. **Daily Updates Table**: New `goal_daily_updates` table for tracking daily progress on goals
3. **Daily Update API Endpoints**: New endpoints for submitting and viewing daily updates

## Migration Steps

### Option 1: Run Migration SQL File (Recommended)

If you have an existing database, run the migration SQL file:

```bash
# From the backend directory
psql -U postgres -d executive_management -f config/migrations/add_goal_daily_updates.sql
```

### Option 2: Manual Migration

If you prefer to run the SQL manually, connect to your database and run:

```sql
-- Add time period fields to goals table
ALTER TABLE goals 
ADD COLUMN IF NOT EXISTS start_date DATE,
ADD COLUMN IF NOT EXISTS end_date DATE,
ADD COLUMN IF NOT EXISTS period_type VARCHAR(50) DEFAULT 'MONTHLY' CHECK (period_type IN ('DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY', 'CUSTOM'));

-- Create goal_daily_updates table
CREATE TABLE IF NOT EXISTS goal_daily_updates (
    id SERIAL PRIMARY KEY,
    goal_id INTEGER REFERENCES goals(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    update_date DATE NOT NULL,
    tasks_completed TEXT[],
    work_done TEXT NOT NULL,
    blockers TEXT,
    next_day_plan TEXT,
    hours_spent DECIMAL(10, 2),
    status VARCHAR(50) DEFAULT 'SUBMITTED' CHECK (status IN ('DRAFT', 'SUBMITTED', 'REVIEWED')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(goal_id, user_id, update_date)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_goal_daily_updates_goal ON goal_daily_updates(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_daily_updates_user ON goal_daily_updates(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_daily_updates_date ON goal_daily_updates(update_date);
CREATE INDEX IF NOT EXISTS idx_goals_period ON goals(start_date, end_date);
```

## New Features

### For All Users (Team Leaders & Team Members)

1. **Daily Updates**: Submit daily progress updates on goals
   - Work done today
   - Tasks completed
   - Blockers/issues
   - Next day plan
   - Hours spent

2. **View Updates**: See all daily updates for goals in your team

### For Team Leaders

1. **Punch In/Out**: Team leaders can now punch in and out (they're employees too!)
2. **Goal Management**: Create goals with time periods (daily, weekly, monthly, etc.)
3. **View Team Updates**: See all team members' daily updates

## API Endpoints

### Daily Updates

- `POST /api/goals/:id/daily-updates` - Submit or update daily update
- `GET /api/goals/:id/daily-updates` - Get all daily updates for a goal
- `GET /api/goals/:id/daily-updates/today` - Get today's update for current user

### Updated Goals Endpoints

- `POST /api/goals` - Now accepts `start_date`, `end_date`, and `period_type`
- `GET /api/goals` - Now includes daily update counts

## Frontend Changes

The Goals page has been enhanced with:

1. **Time Period Fields**: When creating goals, you can set start date, end date, and period type
2. **Daily Updates Tab**: View and submit daily updates for each goal
3. **Tasks Tab**: View tasks associated with goals
4. **Update Counter**: See how many daily updates have been submitted

## Team Leader Dashboard

Team leaders now have:

1. **Attendance Card**: Punch in/out functionality
2. **Attendance Status**: See today's punch in/out times and status

## Verification

After running the migration, verify it worked:

```sql
-- Check if columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'goals' 
AND column_name IN ('start_date', 'end_date', 'period_type');

-- Check if table was created
SELECT * FROM information_schema.tables WHERE table_name = 'goal_daily_updates';

-- Check indexes
SELECT indexname FROM pg_indexes WHERE tablename = 'goal_daily_updates';
```

## Notes

- The migration uses `IF NOT EXISTS` clauses, so it's safe to run multiple times
- Existing goals will have `NULL` values for the new time period fields
- The `period_type` defaults to 'MONTHLY' for existing goals
- All users (team leaders and members) can submit daily updates for goals in their team

