# Import Development Team Goals

This guide explains how to import the 5-month Development Team roadmap goals into the system.

## Overview

The Development Team goals include:
- **Month 1**: Foundation & Governance (Weeks 1-4)
- **Month 2**: Automation Foundation (Weeks 5-8)
- **Month 3**: Quality & Performance (Weeks 9-12)
- **Month 4**: Modernization & Refactoring (Weeks 13-16)
- **Month 5**: AI Integration & Finalization (Weeks 17-20)

Each month includes:
- Weekly breakdowns with specific tasks
- Key deliverables
- Success metrics

## Method 1: Using the Import Script (Recommended)

Run the Node.js script that imports all goals with their tasks:

```bash
cd backend
npm run import-dev-goals
```

This script will:
1. Find the Development Team
2. Create 5 monthly goals
3. Create tasks for each week's activities
4. Add deliverables and success metrics as tasks
5. Set appropriate dates for each month

**Note**: The script checks if goals already exist and won't overwrite them. To re-import, delete existing goals first.

## Method 2: Using the API Endpoint

You can also import goals through the API (CEO or Team Leader only):

### Basic Import
```bash
POST /api/goals/import-dev-team
Authorization: Bearer <token>
```

### Force Re-import
```bash
POST /api/goals/import-dev-team
Authorization: Bearer <token>
Content-Type: application/json

{
  "force": true
}
```

**Note**: The API endpoint creates basic goals. For full import with all tasks, use Method 1 (the script).

## Method 3: Using the Frontend

1. Login as CEO
2. Navigate to the Goals page
3. Click "Import Dev Team Goals" button
4. If goals already exist, you'll be prompted to confirm re-import

## What Gets Imported

### Goals Structure
- 5 monthly goals assigned to Development Team
- Each goal has:
  - Title (e.g., "Month 1: Foundation & Governance")
  - Description with deliverables and success metrics
  - Start date and end date (calculated from current month)
  - Priority: HIGH
  - Period Type: MONTHLY
  - Status: PENDING

### Tasks Structure
For each month, tasks are created for:
- Week 1-2 activities
- Week 3-4 activities (or appropriate week ranges)
- Key Deliverables (as a single task)
- Success Metrics (as a single task)

## After Import

Once imported, team members and leaders can:

1. **View Goals**: See all 5 monthly goals in the Goals page
2. **View Tasks**: Expand each goal to see all tasks
3. **Submit Daily Updates**: Team members and leaders can submit daily progress updates
4. **Track Progress**: Update task statuses as work progresses
5. **Break into Sprints**: Tasks can be assigned to sprints for better tracking

## Daily Updates Workflow

1. Team members/leaders expand a goal
2. Click on "Daily Updates" tab
3. Click "Submit Today's Update"
4. Fill in:
   - Work done today
   - Tasks completed
   - Blockers/issues
   - Next day plan
   - Hours spent
5. Submit the update

## Sprint Planning Integration

The goals and tasks can be integrated with sprint planning:

1. Create sprints for each week or bi-weekly period
2. Assign tasks from goals to sprints
3. Team members update daily progress on their assigned tasks
4. Track sprint velocity and goal completion

## Verification

After import, verify the goals were created:

```sql
-- Check goals
SELECT id, title, start_date, end_date, status 
FROM goals 
WHERE team_id = (SELECT id FROM teams WHERE name = 'Development Team')
ORDER BY start_date;

-- Check tasks count
SELECT g.title, COUNT(t.id) as task_count
FROM goals g
LEFT JOIN tasks t ON t.goal_id = g.id
WHERE g.team_id = (SELECT id FROM teams WHERE name = 'Development Team')
GROUP BY g.id, g.title
ORDER BY g.start_date;
```

## Troubleshooting

### Error: "Development Team not found"
- Make sure the Development Team exists in the database
- Run `npm run setup-db` to create default teams

### Error: "CEO user not found"
- Run `npm run seed-ceo` to create the CEO user

### Goals already exist
- The script won't overwrite existing goals
- Delete existing goals manually or use `force: true` in API

### Tasks not showing
- Make sure you expanded the goal accordion
- Check the "Tasks" tab is selected
- Verify tasks were created: `SELECT COUNT(*) FROM tasks WHERE goal_id = <goal_id>`

## Next Steps

1. **Assign Tasks**: Assign specific tasks to team members
2. **Create Sprints**: Break down monthly goals into weekly/bi-weekly sprints
3. **Daily Standups**: Use daily updates for standup meetings
4. **Track Progress**: Monitor goal completion and task status
5. **Update Status**: Update goal status as months progress (PENDING → IN_PROGRESS → COMPLETED)

## Customization

To customize the goals:
1. Edit `backend/scripts/import-dev-team-goals.js`
2. Modify the `developmentGoals` array
3. Run the import script again (with force: true to overwrite)

