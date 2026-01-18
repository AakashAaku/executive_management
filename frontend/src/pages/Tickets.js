import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Box
} from '@mui/material';
import { Sync } from '@mui/icons-material';
import api from '../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const Tickets = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isCEO, isTeamLeader, user } = useAuth();

  useEffect(() => {
    fetchTickets();
    // Auto-sync recent sprint tickets on page load
    autoSyncRecentSprint();
  }, []);

  const fetchTickets = async () => {
    try {
      const response = await api.get('/tickets');
      setTickets(response.data.tickets);
    } catch (error) {
      toast.error('Failed to load tickets');
    } finally {
      setLoading(false);
    }
  };

  const autoSyncRecentSprint = async () => {
    try {
      // Only auto-sync for Team Leaders and CEO
      if (!isCEO && !isTeamLeader) {
        return;
      }

      const teamId = user?.team_id;
      if (!teamId) {
        return;
      }

      // Sync tickets from the most recent sprint
      const response = await api.post(`/tickets/sync-recent-sprint/${teamId}`);
      if (response.data.syncedCount > 0) {
        toast.success(`Auto-synced ${response.data.syncedCount} tickets from ${response.data.sprint_name || 'recent sprint'}`);
        fetchTickets();
      }
    } catch (error) {
      // Silently fail for auto-sync - don't show error toast
      console.log('Auto-sync failed (this is okay):', error.message);
    }
  };

  const handleSync = async () => {
    try {
      const teamId = user?.team_id;
      if (!teamId) {
        toast.error('No team assigned');
        return;
      }
      const response = await api.post(`/tickets/sync/${teamId}`);
      toast.success(`Synced ${response.data.syncedCount} tickets`);
      fetchTickets();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to sync tickets');
    }
  };

  const handleSyncSprint4 = async () => {
    try {
      const teamId = user?.team_id;
      if (!teamId) {
        toast.error('No team assigned');
        return;
      }

      // Find Sprint 4
      const sprintsResponse = await api.get('/tickets/sprints');
      const sprints = sprintsResponse.data.sprints || [];
      const sprint4 = sprints.find(s => 
        s.name && (s.name.toLowerCase().includes('sprint 4') || s.name.toLowerCase().includes('sprint4'))
      );

      if (!sprint4) {
        toast.error('Sprint 4 not found. Please create Sprint 4 first.');
        return;
      }

      const response = await api.post(`/tickets/sync/${teamId}`, { sprint_id: sprint4.id });
      toast.success(`Synced ${response.data.syncedCount} tickets from Sprint 4`);
      fetchTickets();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to sync Sprint 4 tickets');
    }
  };

  if (loading) {
    return <Container><Typography>Loading...</Typography></Container>;
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4">Tickets</Typography>
        {(isCEO || isTeamLeader) && (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button variant="outlined" startIcon={<Sync />} onClick={handleSyncSprint4}>
              Sync Sprint 4
            </Button>
            <Button variant="contained" startIcon={<Sync />} onClick={handleSync}>
              Sync All Tickets
            </Button>
          </Box>
        )}
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Subject</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Priority</TableCell>
              <TableCell>Assigned To</TableCell>
              <TableCell>Team</TableCell>
              <TableCell>Updated</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tickets.map((ticket) => (
              <TableRow key={ticket.id}>
                <TableCell>#{ticket.redmine_id}</TableCell>
                <TableCell>{ticket.subject}</TableCell>
                <TableCell>
                  <Chip label={ticket.status} size="small" />
                </TableCell>
                <TableCell>
                  {ticket.priority && <Chip label={ticket.priority} size="small" color="secondary" />}
                </TableCell>
                <TableCell>{ticket.assigned_to_name || 'Unassigned'}</TableCell>
                <TableCell>{ticket.team_name || 'N/A'}</TableCell>
                <TableCell>
                  {ticket.updated_on ? new Date(ticket.updated_on).toLocaleDateString() : 'N/A'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Container>
  );
};

export default Tickets;

