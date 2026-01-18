/**
 * Script to import Development Team Goals
 * This script imports the 5-month development roadmap as goals
 */

const { Pool } = require('pg');
const path = require('path');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'executive_management',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

// Ensure required columns exist on goals (for older databases without migration)
async function ensureGoalColumns() {
  await pool.query(`
    ALTER TABLE goals
      ADD COLUMN IF NOT EXISTS start_date DATE,
      ADD COLUMN IF NOT EXISTS end_date DATE,
      ADD COLUMN IF NOT EXISTS period_type VARCHAR(50) DEFAULT 'MONTHLY'
        CHECK (period_type IN ('DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY', 'CUSTOM'));
  `);
}

const developmentGoals = [
  {
    month: 1,
    title: 'Month 1: Foundation & Governance',
    period_type: 'MONTHLY',
    description: 'Weeks 1-4: Assessment, Setup, Script Management & Process',
    weeks: [
      {
        week: '1-2',
        title: 'Week 1-2: Assessment & Setup',
        tasks: [
          'Finalize technology stack decisions',
          'Set up development environments',
          'Implement Git branching strategy',
          'Set up ticketing system (Jira/Redmine)',
          'Define coding standards document',
          'Establish team roles and responsibilities'
        ]
      },
      {
        week: '3-4',
        title: 'Week 3-4: Script Management & Process',
        tasks: [
          'Deploy Script Execution Management System',
          'Implement script versioning workflow',
          'Create approval process for database changes',
          'Set up QA/QC checklists and processes',
          'Establish sprint planning cadence',
          'Begin daily standups'
        ]
      }
    ],
    deliverables: [
      'Script Management System operational',
      'Version control standardized',
      'Team structure defined',
      'First sprint planned'
    ],
    success_metrics: [
      '100% of scripts now versioned and tracked',
      'Zero direct client calls to developers',
      'Team aligned on new processes'
    ]
  },
  {
    month: 2,
    title: 'Month 2: Automation Foundation',
    period_type: 'MONTHLY',
    description: 'Weeks 5-8: CI/CD Pipeline and Initial ERP/CRM Improvements',
    weeks: [
      {
        week: '5-6',
        title: 'Week 5-6: CI/CD Pipeline',
        tasks: [
          'Set up build automation (MSBuild)',
          'Integrate automated testing',
          'Configure SonarQube for code quality',
          'Set up automated QA environment deployment',
          'Create deployment scripts for production'
        ]
      },
      {
        week: '7-8',
        title: 'Week 7-8: Initial ERP/CRM Improvements',
        tasks: [
          'Design component library (buttons, forms, layouts)',
          'Redesign 2-3 highest-traffic modules',
          'Implement responsive layouts',
          'Performance audit and quick wins',
          'Set up API automation framework'
        ]
      }
    ],
    deliverables: [
      'Working CI/CD pipeline to QA',
      'First modernized ERP modules released',
      'API testing automation in place'
    ],
    success_metrics: [
      'Zero manual deployments to QA',
      '30% improvement in page load times for redesigned modules',
      'Automated API health monitoring active'
    ]
  },
  {
    month: 3,
    title: 'Month 3: Quality & Performance',
    period_type: 'MONTHLY',
    description: 'Weeks 9-12: Comprehensive Testing and Performance Optimization Phase 1',
    weeks: [
      {
        week: '9-10',
        title: 'Week 9-10: Comprehensive Testing',
        tasks: [
          'Build regression test suite (top 50 user journeys)',
          'Implement automated test execution',
          'Set up test reporting dashboard',
          'Establish QA sign-off gates',
          'Create test data management strategy'
        ]
      },
      {
        week: '11-12',
        title: 'Week 11-12: Performance Optimization Phase 1',
        tasks: [
          'Database index optimization (top 20 slow queries)',
          'Implement Redis caching for frequent queries',
          'Convert synchronous APIs to async',
          'Frontend optimization (lazy loading, minification)',
          'Set up performance monitoring'
        ]
      }
    ],
    deliverables: [
      'Automated regression suite covering core workflows',
      '50% improvement in API response times',
      'Performance monitoring dashboard'
    ],
    success_metrics: [
      'QA cycle time reduced by 40%',
      'API response times < 500ms (target 300ms by Month 5)',
      'Page load times < 3 seconds (target 2 seconds by Month 5)'
    ]
  },
  {
    month: 4,
    title: 'Month 4: Modernization & Refactoring',
    period_type: 'MONTHLY',
    description: 'Weeks 13-16: Architecture Refactoring and ERP/CRM Redesign Phase 2',
    weeks: [
      {
        week: '13-14',
        title: 'Week 13-14: Architecture Refactoring',
        tasks: [
          'Implement service and repository layers in 3-4 key modules',
          'Extract SQL from controllers to repositories',
          'Create DTOs for API requests/responses',
          'Apply SOLID principles to refactored modules',
          'Code review and documentation'
        ]
      },
      {
        week: '15-16',
        title: 'Week 15-16: ERP/CRM Redesign Phase 2',
        tasks: [
          'Redesign additional 4-5 modules',
          'Implement role-based dashboards',
          'Mobile responsive design',
          'User feedback incorporation',
          'Training materials creation'
        ]
      }
    ],
    deliverables: [
      '30% of codebase refactored to modern architecture',
      '50% of ERP/CRM modules redesigned',
      'Mobile-responsive interface'
    ],
    success_metrics: [
      'Code maintainability index improved by 40%',
      'Support tickets for redesigned modules down 50%',
      'User satisfaction scores increase'
    ]
  },
  {
    month: 5,
    title: 'Month 5: AI Integration & Finalization',
    period_type: 'MONTHLY',
    description: 'Weeks 17-20: AI Feature Deployment and Final Optimization & Handover',
    weeks: [
      {
        week: '17-18',
        title: 'Week 17-18: AI Feature Deployment',
        tasks: [
          'Deploy AI lead scoring in CRM',
          'Implement AI WhatsApp auto-replies',
          'Launch AI input assistant in ERP',
          'Deploy OCR document automation',
          'Set up AI workflow builder'
        ]
      },
      {
        week: '19-20',
        title: 'Week 19-20: Final Optimization & Handover',
        tasks: [
          'Complete remaining performance optimizations',
          'Finish ERP/CRM modernization',
          'Comprehensive system testing',
          'Documentation finalization',
          'Team training sessions',
          'Go-live preparation and communication'
        ]
      }
    ],
    deliverables: [
      'AI features operational in CRM and ERP',
      'Complete system modernization',
      'Full documentation and training',
      'Production-ready transformed platform'
    ],
    success_metrics: [
      'Lead response time: hours → seconds',
      'Manual data entry reduced by 70%',
      'Overall system performance meets all targets',
      'Team fully trained and autonomous'
    ]
  }
];

async function getDevelopmentTeamId() {
  const result = await pool.query(
    "SELECT id FROM teams WHERE name = 'Development Team' LIMIT 1"
  );
  if (result.rows.length === 0) {
    throw new Error('Development Team not found. Please create it first.');
  }
  return result.rows[0].id;
}

async function getOrCreateCEO() {
  const result = await pool.query(
    "SELECT id FROM users WHERE role = 'CEO' LIMIT 1"
  );
  if (result.rows.length === 0) {
    throw new Error('CEO user not found. Please run seed-ceo script first.');
  }
  return result.rows[0].id;
}

async function calculateDates(monthNumber) {
  const today = new Date();
  // Calculate start date: first day of the month (monthNumber months from now)
  const startDate = new Date(today.getFullYear(), today.getMonth() + (monthNumber - 1), 1);
  // Calculate end date: last day of that month
  const endDate = new Date(today.getFullYear(), today.getMonth() + monthNumber, 0);
  
  return {
    start_date: startDate.toISOString().split('T')[0],
    end_date: endDate.toISOString().split('T')[0],
    due_date: endDate.toISOString().split('T')[0]
  };
}

async function importGoals() {
  try {
    console.log('Starting Development Team Goals Import...\n');

    // Ensure schema has required columns (in case migration not run)
    await ensureGoalColumns();

    const teamId = await getDevelopmentTeamId();
    const createdBy = await getOrCreateCEO();

    console.log(`Found Development Team (ID: ${teamId})`);
    console.log(`Using CEO (ID: ${createdBy}) as creator\n`);

    // Check if goals already exist
    const existingGoals = await pool.query(
      'SELECT title FROM goals WHERE team_id = $1 AND title LIKE $2',
      [teamId, 'Month %: %']
    );

    if (existingGoals.rows.length > 0) {
      console.log('⚠️  Development Team goals already exist:');
      existingGoals.rows.forEach(g => console.log(`   - ${g.title}`));
      console.log('\nTo re-import, delete existing goals first.\n');
      process.exit(0);
    }

    for (const goalData of developmentGoals) {
      const dates = await calculateDates(goalData.month);
      
      // Create main goal
      const goalResult = await pool.query(
        `INSERT INTO goals (
          team_id, title, description, priority, period_type,
          start_date, end_date, due_date, status, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
          teamId,
          goalData.title,
          `${goalData.description}\n\nKey Deliverables:\n${goalData.deliverables.map(d => `• ${d}`).join('\n')}\n\nSuccess Metrics:\n${goalData.success_metrics.map(m => `• ${m}`).join('\n')}`,
          'HIGH',
          goalData.period_type,
          dates.start_date,
          dates.end_date,
          dates.due_date,
          'PENDING',
          createdBy
        ]
      );

      const goalId = goalResult.rows[0].id;
      console.log(`✅ Created: ${goalData.title} (ID: ${goalId})`);

      // Create tasks for each week
      for (const week of goalData.weeks) {
        for (const taskTitle of week.tasks) {
          await pool.query(
            `INSERT INTO tasks (
              goal_id, title, description, status, priority, created_by
            ) VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              goalId,
              taskTitle,
              `Part of ${week.title} - ${goalData.title}`,
              'TODO',
              'MEDIUM',
              createdBy
            ]
          );
        }
        console.log(`   ✓ Added ${week.tasks.length} tasks for ${week.title}`);
      }

      // Add deliverables and success metrics as tasks
      const deliverablesTask = await pool.query(
        `INSERT INTO tasks (
          goal_id, title, description, status, priority, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [
          goalId,
          'Key Deliverables',
          goalData.deliverables.map(d => `• ${d}`).join('\n'),
          'TODO',
          'HIGH',
          createdBy
        ]
      );

      const metricsTask = await pool.query(
        `INSERT INTO tasks (
          goal_id, title, description, status, priority, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [
          goalId,
          'Success Metrics',
          goalData.success_metrics.map(m => `• ${m}`).join('\n'),
          'TODO',
          'HIGH',
          createdBy
        ]
      );

      console.log(`   ✓ Added deliverables and success metrics\n`);
    }

    console.log('✅ Successfully imported all Development Team Goals!');
    console.log(`\nTotal: ${developmentGoals.length} monthly goals created`);
    console.log('Each goal includes tasks broken down by weeks.\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error importing goals:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run the import
importGoals();

