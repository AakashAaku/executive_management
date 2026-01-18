-- Migration: Add time period fields to goals and create goal_daily_updates table

-- Add start_date and end_date to goals table
ALTER TABLE goals 
ADD COLUMN IF NOT EXISTS start_date DATE,
ADD COLUMN IF NOT EXISTS end_date DATE,
ADD COLUMN IF NOT EXISTS period_type VARCHAR(50) DEFAULT 'MONTHLY' CHECK (period_type IN ('DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY', 'CUSTOM'));

-- Goal daily updates table for tracking daily progress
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

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_goal_daily_updates_goal ON goal_daily_updates(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_daily_updates_user ON goal_daily_updates(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_daily_updates_date ON goal_daily_updates(update_date);
CREATE INDEX IF NOT EXISTS idx_goals_period ON goals(start_date, end_date);

