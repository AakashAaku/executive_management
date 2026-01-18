import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Button,
  Box,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem
} from '@mui/material';
import { ExpandMore, Add } from '@mui/icons-material';
import api from '../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const Roadmaps = () => {
  const [roadmaps, setRoadmaps] = useState([]);
  const [projects, setProjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    project_id: '',
    name: '',
    description: '',
    version: ''
  });
  const { isCEO } = useAuth();

  useEffect(() => {
    fetchRoadmaps();
    if (isCEO) {
      fetchProjects();
    }
  }, []);

  const fetchRoadmaps = async () => {
    try {
      const response = await api.get('/roadmaps');
      setRoadmaps(response.data.roadmaps);
    } catch (error) {
      toast.error('Failed to load roadmaps');
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await api.get('/projects');
      setProjects(response.data.projects);
    } catch (error) {
      toast.error('Failed to load projects');
    }
  };

  const handleSubmit = async () => {
    try {
      await api.post('/roadmaps', formData);
      toast.success('Roadmap created successfully');
      setOpen(false);
      setFormData({ project_id: '', name: '', description: '', version: '' });
      fetchRoadmaps();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create roadmap');
    }
  };

  if (loading) {
    return <Container><Typography>Loading...</Typography></Container>;
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4">Roadmaps</Typography>
        {isCEO && (
          <Button variant="contained" startIcon={<Add />} onClick={() => setOpen(true)}>
            Add Roadmap
          </Button>
        )}
      </Box>

      {roadmaps.map((roadmap) => (
        <Accordion key={roadmap.id} sx={{ mb: 2 }}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
              <Typography variant="h6">{roadmap.name}</Typography>
              <Chip label={roadmap.status} size="small" />
              {roadmap.project_name && (
                <Typography variant="body2" color="text.secondary">
                  Project: {roadmap.project_name}
                </Typography>
              )}
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="body2">{roadmap.description || 'No description'}</Typography>
            {roadmap.version && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Version: {roadmap.version}
              </Typography>
            )}
          </AccordionDetails>
        </Accordion>
      ))}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create New Roadmap</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            select
            label="Project"
            value={formData.project_id}
            onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
            margin="normal"
          >
            <MenuItem value="">None</MenuItem>
            {projects.map((project) => (
              <MenuItem key={project.id} value={project.id}>{project.name}</MenuItem>
            ))}
          </TextField>
          <TextField
            fullWidth
            label="Roadmap Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Version"
            value={formData.version}
            onChange={(e) => setFormData({ ...formData, version: e.target.value })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">Create</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Roadmaps;

