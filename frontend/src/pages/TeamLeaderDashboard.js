import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  Button,
  Box,
  Chip
} from '@mui/material';
import { Sync, People, BugReport, Assignment, Event, AccessTime, Login, Logout } from '@mui/icons-material';
import api from '../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const TeamLeaderDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchDashboardData();
    fetchTodayAttendance();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard/team-leader');
      setDashboardData(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTodayAttendance = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await api.get(`/attendance?start_date=${today}&end_date=${today}`);
      if (response.data.attendance && response.data.attendance.length > 0) {
        // Find current user's attendance
        const userAttendance = response.data.attendance.find(a => a.user_id === user?.id);
        if (userAttendance) {
          setAttendance(userAttendance);
        }
      }
    } catch (error) {
      console.error('Error fetching attendance:', error);
    }
  };

  const handlePunchIn = async () => {
    try {
      await api.post('/attendance/punch-in');
      toast.success('Punched in successfully');
      fetchTodayAttendance();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to punch in');
    }
  };

  const handlePunchOut = async () => {
    try {
      await api.post('/attendance/punch-out');
      toast.success('Punched out successfully');
      fetchTodayAttendance();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to punch out');
    }
  };

  const handleSyncTickets = async () => {
    try {
      const teamId = user?.team_id;
      if (!teamId) {
        toast.error('No team assigned');
        return;
      }
      const response = await api.post(`/tickets/sync/${teamId}`);
      toast.success(`Synced ${response.data.syncedCount} tickets`);
      fetchDashboardData();
    } catch (error) {
      toast.error('Failed to sync tickets');
    }
  };

  if (loading) {
    return <Container><Typography>Loading...</Typography></Container>;
  }

  if (!dashboardData) {
    return <Container><Typography>No data available</Typography></Container>;
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4" component="h1">
          Team Leader Dashboard
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="contained"
            startIcon={<Sync />}
            onClick={handleSyncTickets}
          >
            Sync Redmine Tickets
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Attendance Card */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <AccessTime sx={{ fontSize: 40, color: 'primary.main' }} />
                <Box>
                  {attendance?.punch_in && (
                    <Chip 
                      label={`In: ${new Date(attendance.punch_in).toLocaleTimeString()}`} 
                      color="success" 
                      size="small"
                      sx={{ mb: 1, display: 'block' }}
                    />
                  )}
                  {attendance?.punch_out && (
                    <Chip 
                      label={`Out: ${new Date(attendance.punch_out).toLocaleTimeString()}`} 
                      color="info" 
                      size="small"
                    />
                  )}
                </Box>
              </Box>
              <Typography variant="h6" gutterBottom>Attendance</Typography>
              {attendance?.status && (
                <Chip 
                  label={attendance.status} 
                  color={attendance.status === 'PRESENT' ? 'success' : 'warning'}
                  sx={{ mb: 2 }}
                />
              )}
              {attendance?.total_hours && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Total Hours: {parseFloat(attendance.total_hours).toFixed(2)}h
                </Typography>
              )}
              <Box sx={{ display: 'flex', gap: 1 }}>
                {!attendance?.punch_in ? (
                  <Button
                    variant="contained"
                    startIcon={<Login />}
                    onClick={handlePunchIn}
                    fullWidth
                  >
                    Punch In
                  </Button>
                ) : !attendance?.punch_out ? (
                  <Button
                    variant="contained"
                    color="error"
                    startIcon={<Logout />}
                    onClick={handlePunchOut}
                    fullWidth
                  >
                    Punch Out
                  </Button>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Already completed for today
                  </Typography>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
        {/* Statistics */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <People sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.team_members.length}</Typography>
              <Typography color="text.secondary">Team Members</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <BugReport sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.tickets.length}</Typography>
              <Typography color="text.secondary">Tickets</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Assignment sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.goals.length}</Typography>
              <Typography color="text.secondary">Goals</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Event sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.pending_leave_applications.length}</Typography>
              <Typography color="text.secondary">Pending Leave</Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Team Members */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Team Members</Typography>
            {dashboardData.team_members.map((member) => (
              <Card key={member.id} sx={{ mb: 1 }}>
                <CardContent>
                  <Typography variant="subtitle1">
                    {member.first_name} {member.last_name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {member.position || 'Team Member'}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Paper>
        </Grid>

        {/* Member Workloads */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Member Workloads</Typography>
            {dashboardData.member_workloads.map((workload) => (
              <Card key={workload.id} sx={{ mb: 1 }}>
                <CardContent>
                  <Typography variant="subtitle1">{workload.member_name}</Typography>
                  <Typography variant="body2">
                    Tickets: {workload.ticket_count || 0} | Tasks: {workload.task_count || 0}
                  </Typography>
                  {workload.blocked_tasks > 0 && (
                    <Typography variant="body2" color="error">
                      Blocked Tasks: {workload.blocked_tasks}
                    </Typography>
                  )}
                </CardContent>
              </Card>
            ))}
          </Paper>
        </Grid>

        {/* Recent Tickets */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Recent Tickets</Typography>
            {dashboardData.tickets.slice(0, 10).map((ticket) => (
              <Card key={ticket.id} sx={{ mb: 1 }}>
                <CardContent>
                  <Typography variant="subtitle1">{ticket.subject}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Status: {ticket.status} | Assigned to: {ticket.assigned_to_name || 'Unassigned'}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default TeamLeaderDashboard;

