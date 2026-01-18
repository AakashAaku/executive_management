import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField
} from '@mui/material';
import {
  People,
  Groups,
  Folder,
  BugReport,
  Event,
  Add
} from '@mui/icons-material';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
} from 'chart.js';
import api from '../services/api';
import { toast } from 'react-toastify';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

const CEODashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [orgSettingsOpen, setOrgSettingsOpen] = useState(false);
  const [orgSettings, setOrgSettings] = useState({ vision: '', mission: '', strategic_goals: '' });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard/ceo');
      setDashboardData(response.data);
      if (response.data.organizational_settings) {
        setOrgSettings({
          vision: response.data.organizational_settings.vision || '',
          mission: response.data.organizational_settings.mission || '',
          strategic_goals: JSON.stringify(response.data.organizational_settings.strategic_goals || [], null, 2)
        });
      }
    } catch (error) {
      toast.error('Failed to load dashboard data');
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOrgSettings = async () => {
    try {
      const payload = {
        ...orgSettings,
        strategic_goals: orgSettings.strategic_goals ? JSON.parse(orgSettings.strategic_goals) : null
      };
      await api.put('/dashboard/organizational-settings', payload);
      toast.success('Organizational settings updated');
      setOrgSettingsOpen(false);
      fetchDashboardData();
    } catch (error) {
      toast.error('Failed to update settings');
    }
  };

  if (loading) {
    return <Container><Typography>Loading...</Typography></Container>;
  }

  if (!dashboardData) {
    return <Container><Typography>No data available</Typography></Container>;
  }

  const ticketData = {
    labels: ['New', 'In Progress', 'Resolved', 'Closed'],
    datasets: [{
      data: [
        dashboardData.ticket_stats.new_tickets || 0,
        dashboardData.ticket_stats.in_progress_tickets || 0,
        dashboardData.ticket_stats.resolved_tickets || 0,
        dashboardData.ticket_stats.closed_tickets || 0
      ],
      backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0']
    }]
  };

  const teamPerformanceData = {
    labels: dashboardData.team_performance.map(t => t.team_name),
    datasets: [{
      label: 'Total Tickets',
      data: dashboardData.team_performance.map(t => t.total_tickets || 0),
      backgroundColor: '#36A2EB'
    }, {
      label: 'Completed Tickets',
      data: dashboardData.team_performance.map(t => t.completed_tickets || 0),
      backgroundColor: '#4BC0C0'
    }]
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4" component="h1">
          CEO Dashboard
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setOrgSettingsOpen(true)}
        >
          Update Vision & Mission
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* Statistics Cards */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <People sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.teams.reduce((sum, t) => sum + (t.member_count || 0), 0)}</Typography>
              <Typography color="text.secondary">Total Team Members</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Groups sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.teams.length}</Typography>
              <Typography color="text.secondary">Teams</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Folder sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.projects.length}</Typography>
              <Typography color="text.secondary">Active Projects</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <BugReport sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4">{dashboardData.ticket_stats.total_tickets || 0}</Typography>
              <Typography color="text.secondary">Total Tickets</Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Charts */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Ticket Status Distribution</Typography>
            <Doughnut data={ticketData} />
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Team Performance</Typography>
            <Bar data={teamPerformanceData} />
          </Paper>
        </Grid>

        {/* Pending Leave Applications */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Pending Leave Applications ({dashboardData.pending_leave_applications.length})
            </Typography>
            {dashboardData.pending_leave_applications.length > 0 ? (
              <Box>
                {dashboardData.pending_leave_applications.map((leave) => (
                  <Card key={leave.id} sx={{ mb: 1 }}>
                    <CardContent>
                      <Typography variant="subtitle1">
                        {leave.applicant_name} - {leave.leave_type} ({leave.days} days)
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {new Date(leave.start_date).toLocaleDateString()} to {new Date(leave.end_date).toLocaleDateString()}
                      </Typography>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            ) : (
              <Typography color="text.secondary">No pending leave applications</Typography>
            )}
          </Paper>
        </Grid>

        {/* Teams Overview */}
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Teams Overview</Typography>
            <Grid container spacing={2}>
              {dashboardData.teams.map((team) => (
                <Grid item xs={12} sm={6} md={4} key={team.id}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6">{team.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        Leader: {team.team_leader_name || 'Not assigned'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Members: {team.member_count || 0}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      {/* Organizational Settings Dialog */}
      <Dialog open={orgSettingsOpen} onClose={() => setOrgSettingsOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Organizational Vision, Mission & Strategic Goals</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Vision"
            value={orgSettings.vision}
            onChange={(e) => setOrgSettings({ ...orgSettings, vision: e.target.value })}
            sx={{ mb: 2, mt: 1 }}
          />
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Mission"
            value={orgSettings.mission}
            onChange={(e) => setOrgSettings({ ...orgSettings, mission: e.target.value })}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            multiline
            rows={6}
            label="Strategic Goals (JSON)"
            value={orgSettings.strategic_goals}
            onChange={(e) => setOrgSettings({ ...orgSettings, strategic_goals: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOrgSettingsOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveOrgSettings} variant="contained">Save</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default CEODashboard;

