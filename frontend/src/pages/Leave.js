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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Box
} from '@mui/material';
import { Add } from '@mui/icons-material';
import api from '../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const Leave = () => {
  const [leaveApplications, setLeaveApplications] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    leave_type: 'ANNUAL',
    start_date: '',
    end_date: '',
    reason: ''
  });
  const { isCEO, isTeamLeader } = useAuth();

  useEffect(() => {
    fetchLeaveApplications();
  }, []);

  const fetchLeaveApplications = async () => {
    try {
      const response = await api.get('/leave');
      setLeaveApplications(response.data.leave_applications);
    } catch (error) {
      toast.error('Failed to load leave applications');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      await api.post('/leave', formData);
      toast.success('Leave application submitted successfully');
      setOpen(false);
      setFormData({
        leave_type: 'ANNUAL',
        start_date: '',
        end_date: '',
        reason: ''
      });
      fetchLeaveApplications();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit leave application');
    }
  };

  const handleApprove = async (id) => {
    try {
      await api.put(`/leave/${id}/approve`);
      toast.success('Leave application approved');
      fetchLeaveApplications();
    } catch (error) {
      toast.error('Failed to approve leave application');
    }
  };

  const handleReject = async (id) => {
    try {
      await api.put(`/leave/${id}/reject`, { rejection_reason: 'Rejected' });
      toast.success('Leave application rejected');
      fetchLeaveApplications();
    } catch (error) {
      toast.error('Failed to reject leave application');
    }
  };

  if (loading) {
    return <Container><Typography>Loading...</Typography></Container>;
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4">Leave Applications</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpen(true)}>
          Apply for Leave
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Applicant</TableCell>
              <TableCell>Leave Type</TableCell>
              <TableCell>Start Date</TableCell>
              <TableCell>End Date</TableCell>
              <TableCell>Days</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Status</TableCell>
              {(isCEO || isTeamLeader) && <TableCell>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {leaveApplications.map((leave) => (
              <TableRow key={leave.id}>
                <TableCell>{leave.applicant_name}</TableCell>
                <TableCell>{leave.leave_type}</TableCell>
                <TableCell>{new Date(leave.start_date).toLocaleDateString()}</TableCell>
                <TableCell>{new Date(leave.end_date).toLocaleDateString()}</TableCell>
                <TableCell>{leave.days}</TableCell>
                <TableCell>{leave.reason || 'N/A'}</TableCell>
                <TableCell>
                  <Chip label={leave.status} size="small" />
                </TableCell>
                {(isCEO || isTeamLeader) && leave.status === 'PENDING' && (
                  <TableCell>
                    <Button size="small" color="success" onClick={() => handleApprove(leave.id)}>
                      Approve
                    </Button>
                    <Button size="small" color="error" onClick={() => handleReject(leave.id)}>
                      Reject
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Apply for Leave</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            select
            label="Leave Type"
            value={formData.leave_type}
            onChange={(e) => setFormData({ ...formData, leave_type: e.target.value })}
            margin="normal"
            required
          >
            <MenuItem value="ANNUAL">Annual Leave</MenuItem>
            <MenuItem value="SICK">Sick Leave</MenuItem>
            <MenuItem value="PERSONAL">Personal Leave</MenuItem>
            <MenuItem value="EMERGENCY">Emergency Leave</MenuItem>
            <MenuItem value="UNPAID">Unpaid Leave</MenuItem>
          </TextField>
          <TextField
            fullWidth
            label="Start Date"
            type="date"
            value={formData.start_date}
            onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
            margin="normal"
            InputLabelProps={{ shrink: true }}
            required
          />
          <TextField
            fullWidth
            label="End Date"
            type="date"
            value={formData.end_date}
            onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
            margin="normal"
            InputLabelProps={{ shrink: true }}
            required
          />
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Reason"
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">Submit</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Leave;

