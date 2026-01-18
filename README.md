# Executive Organization Management System

A comprehensive web-based executive management system that provides hierarchical access control and complete organizational visibility from CEO level down to individual team members.

## Features

### User Roles

1. **CEO (Executive Level)**
   - Create and manage Team Leader accounts
   - View all organizational data across all teams
   - Set and manage organizational vision, mission, and strategic goals
   - Create and manage project roadmaps with features, requirements, and bug lists
   - View comprehensive dashboard with organization-wide metrics
   - Receive automated email notifications for leave applications and critical updates

2. **Team Leader (Manager Level)**
   - Create and manage team member accounts within their team
   - Sync Redmine tickets for their team members
   - View sprint-based work allocation for each team member
   - Upload/create goal and task plans for their team
   - Access team-specific dashboard
   - Punch in/out functionality
   - Submit leave applications
   - View their team's Redmine tickets and status

3. **Team Member (Individual Contributor Level)**
   - Personal login access
   - Punch in/out functionality
   - View personal work assignments and tickets
   - Submit leave applications
   - View personal role, work assignments, and info
   - Track sprint assignments

## Technology Stack

### Backend
- Node.js with Express
- PostgreSQL database
- JWT authentication
- Nodemailer for email notifications
- Redmine API integration

### Frontend
- React 18
- Material-UI (MUI)
- React Router
- Chart.js for visualizations
- Axios for API calls

## Installation

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the backend directory (copy from `.env.example`):
```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=executive_management
DB_USER=postgres
DB_PASSWORD=your_password

JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRE=7d

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM=noreply@executivemanagement.com

REDMINE_URL=https://your-redmine-instance.com
REDMINE_API_KEY=your_redmine_api_key

FRONTEND_URL=http://localhost:3000
```

4. Create the database:
```bash
createdb executive_management
```

5. Run the database schema:
```bash
psql -U postgres -d executive_management -f config/database.sql
```

6. Start the backend server:
```bash
npm run dev
```

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the frontend directory (optional):
```env
REACT_APP_API_URL=http://localhost:5000/api
```

4. Start the frontend development server:
```bash
npm start
```

### Running Both Servers

From the root directory, you can run both servers concurrently:
```bash
npm run dev
```

## Database Schema

The system includes the following main tables:
- `users` - User accounts (CEO, Team Leaders, Team Members)
- `teams` - Team information
- `projects` - Project management
- `roadmaps` - Project roadmaps
- `features`, `requirements`, `bugs` - Roadmap items
- `redmine_tickets` - Synced Redmine tickets
- `sprints` - Sprint management
- `goals` - Team goals
- `tasks` - Task management
- `attendance` - Attendance records
- `leave_applications` - Leave management
- `notifications` - System notifications
- `organizational_settings` - Vision, mission, strategic goals

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Register new user (CEO/Team Leader only)
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users` - Get users (filtered by role)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user

### Teams
- `GET /api/teams` - Get all teams
- `GET /api/teams/:id` - Get team by ID
- `POST /api/teams` - Create team (CEO only)
- `PUT /api/teams/:id` - Update team (CEO only)

### Projects & Roadmaps
- `GET /api/projects` - Get all projects
- `POST /api/projects` - Create project (CEO only)
- `GET /api/roadmaps` - Get all roadmaps
- `POST /api/roadmaps` - Create roadmap (CEO only)

### Tickets
- `GET /api/tickets` - Get tickets (filtered by role)
- `POST /api/tickets/sync/:teamId` - Sync Redmine tickets
- `PUT /api/tickets/:id/assign` - Assign ticket to user

### Goals & Tasks
- `GET /api/goals` - Get goals
- `POST /api/goals` - Create goal (Team Leader/CEO)
- `POST /api/goals/:id/tasks` - Create task
- `PUT /api/goals/tasks/:id` - Update task

### Attendance
- `POST /api/attendance/punch-in` - Punch in
- `POST /api/attendance/punch-out` - Punch out
- `GET /api/attendance` - Get attendance records

### Leave
- `GET /api/leave` - Get leave applications
- `POST /api/leave` - Submit leave application
- `PUT /api/leave/:id/approve` - Approve leave
- `PUT /api/leave/:id/reject` - Reject leave

### Dashboard
- `GET /api/dashboard/ceo` - CEO dashboard data
- `GET /api/dashboard/team-leader` - Team Leader dashboard data
- `GET /api/dashboard/team-member` - Team Member dashboard data
- `PUT /api/dashboard/organizational-settings` - Update organizational settings (CEO only)

## Default Teams

The system comes with the following default teams:
- Development Team
- QA Team
- Support Team
- Marketing Team
- Online Support
- Offline Support
- Legacy VB Application Developer
- HR Team

## Security Features

- Password hashing with bcrypt
- JWT token-based authentication
- Role-based access control (RBAC)
- SQL injection prevention
- XSS protection
- CSRF tokens
- Rate limiting
- Audit logging

## Email Notifications

The system sends automated emails for:
- Leave applications (to HR and supervisors)
- Task assignments
- Deadline reminders
- Status changes

## Redmine Integration

The system can sync tickets from Redmine:
1. Configure Redmine URL and API key in `.env`
2. Team Leaders can sync tickets for their team
3. Tickets are automatically assigned to team members
4. Real-time status updates

## Development

### Project Structure
```
executive-organization-management/
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.js
│   └── package.json
└── README.md
```

## License

ISC

## Support

For issues and questions, please contact the development team.

