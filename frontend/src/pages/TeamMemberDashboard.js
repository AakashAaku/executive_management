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
import { BugReport, Assignment, AccessTime, Event } from '@mui/icons-material';
import api from '../services/api';
import { toast } from 'react-toastify';

const TeamMemberDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard/team-member');
      setDashboardData(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePunchIn = async () => {
    try {
      await api.post('/attendance/punch-in');
      toast.success('Punched in successfully');
      fetchDashboardData();
    } catch (error) {
      toast.error('Failed to punch in');
    }
  };

  const handlePunchOut = async () => {
    try {
      await api.post('/attendance/punch-out');
      toast.success('Punched out successfully');
      fetchDashboardData();
    } catch (error) {
      toast.error('Failed to punch out');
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
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        My Dashboard
      </Typography>

      <Grid container spacing={3}>
        {/* Statistics */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <BugReport sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.tickets.length}</Typography>
              <Typography color="text.secondary">Assigned Tickets</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Assignment sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.tasks.length}</Typography>
              <Typography color="text.secondary">Tasks</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <AccessTime sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.attendance.length}</Typography>
              <Typography color="text.secondary">Attendance Records</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Event sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.leave_applications.length}</Typography>
              <Typography color="text.secondary">Leave Applications</Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Punch In/Out */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Attendance</Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button variant="contained" color="success" onClick={handlePunchIn}>
                Punch In
              </Button>
              <Button variant="contained" color="error" onClick={handlePunchOut}>
                Punch Out
              </Button>
            </Box>
          </Paper>
        </Grid>

        {/* Assigned Tickets */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>My Tickets</Typography>
            {dashboardData.tickets.length > 0 ? (
              dashboardData.tickets.map((ticket) => (
                <Card key={ticket.id} sx={{ mb: 1 }}>
                  <CardContent>
                    <Typography variant="subtitle1">{ticket.subject}</Typography>
                    <Box sx={{ mt: 1 }}>
                      <Chip label={ticket.status} size="small" sx={{ mr: 1 }} />
                      {ticket.priority && (
                        <Chip label={ticket.priority} size="small" color="secondary" />
                      )}
                    </Box>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Typography color="text.secondary">No tickets assigned</Typography>
            )}
          </Paper>
        </Grid>

        {/* Assigned Tasks */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>My Tasks</Typography>
            {dashboardData.tasks.length > 0 ? (
              dashboardData.tasks.map((task) => (
                <Card key={task.id} sx={{ mb: 1 }}>
                  <CardContent>
                    <Typography variant="subtitle1">{task.title}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Goal: {task.goal_title}
                    </Typography>
                    <Box sx={{ mt: 1 }}>
                      <Chip label={task.status} size="small" sx={{ mr: 1 }} />
                      <Chip label={task.priority} size="small" color="secondary" />
                    </Box>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Typography color="text.secondary">No tasks assigned</Typography>
            )}
          </Paper>
        </Grid>

        {/* Sprint Assignments */}
        {dashboardData.sprint_assignments.length > 0 && (
          <Grid item xs={12}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>Active Sprint Assignments</Typography>
              {dashboardData.sprint_assignments.map((ticket) => (
                <Card key={ticket.id} sx={{ mb: 1 }}>
                  <CardContent>
                    <Typography variant="subtitle1">{ticket.subject}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Sprint: {ticket.sprint_name} ({new Date(ticket.start_date).toLocaleDateString()} - {new Date(ticket.end_date).toLocaleDateString()})
                    </Typography>
                  </CardContent>
                </Card>
              ))}
            </Paper>
          </Grid>
        )}
      </Grid>
    </Container>
  );
};

export default TeamMemberDashboard;

