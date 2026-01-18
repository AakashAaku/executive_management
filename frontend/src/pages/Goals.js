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
  MenuItem,
  Grid,
  Card,
  CardContent,
  Divider,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Tabs,
  Tab,
  Alert
} from '@mui/material';
import { 
  ExpandMore, 
  Add, 
  Update, 
  CheckCircle, 
  Assignment,
  CalendarToday,
  Person
} from '@mui/icons-material';
import api from '../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const Goals = () => {
  const [goals, setGoals] = useState([]);
  const [teams, setTeams] = useState([]);
  const [open, setOpen] = useState(false);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [dailyUpdates, setDailyUpdates] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [todayUpdate, setTodayUpdate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedGoals, setExpandedGoals] = useState({});
  const [goalTabs, setGoalTabs] = useState({});
  const [formData, setFormData] = useState({
    team_id: '',
    title: '',
    description: '',
    priority: 'MEDIUM',
    due_date: '',
    start_date: '',
    end_date: '',
    period_type: 'MONTHLY'
  });
  const [dailyUpdateForm, setDailyUpdateForm] = useState({
    update_date: new Date().toISOString().split('T')[0],
    work_done: '',
    tasks_completed: [],
    blockers: '',
    next_day_plan: '',
    hours_spent: ''
  });
  const { isCEO, isTeamLeader, user } = useAuth();

  useEffect(() => {
    fetchGoals();
    fetchTeams();
  }, []);

  const fetchGoals = async () => {
    try {
      const response = await api.get('/goals');
      setGoals(response.data.goals);
    } catch (error) {
      toast.error('Failed to load goals');
    } finally {
      setLoading(false);
    }
  };

  const fetchTeams = async () => {
    try {
      const response = await api.get('/teams');
      setTeams(response.data.teams);
    } catch (error) {
      toast.error('Failed to load teams');
    }
  };

  const fetchGoalDetails = async (goalId) => {
    try {
      // Fetch tasks
      const tasksResponse = await api.get(`/goals/${goalId}/tasks`);
      setTasks(tasksResponse.data.tasks || []);

      // Fetch daily updates
      const updatesResponse = await api.get(`/goals/${goalId}/daily-updates`);
      setDailyUpdates(updatesResponse.data.daily_updates || []);

      // Fetch today's update
      const todayResponse = await api.get(`/goals/${goalId}/daily-updates/today`);
      setTodayUpdate(todayResponse.data.daily_update);
    } catch (error) {
      console.error('Error fetching goal details:', error);
    }
  };

  const handleSubmit = async () => {
    try {
      await api.post('/goals', formData);
      toast.success('Goal created successfully');
      setOpen(false);
      setFormData({
        team_id: '',
        title: '',
        description: '',
        priority: 'MEDIUM',
        due_date: '',
        start_date: '',
        end_date: '',
        period_type: 'MONTHLY'
      });
      fetchGoals();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create goal');
    }
  };

  const handleOpenUpdateDialog = (goal) => {
    setSelectedGoal(goal);
    setDailyUpdateForm({
      update_date: new Date().toISOString().split('T')[0],
      work_done: todayUpdate?.work_done || '',
      tasks_completed: todayUpdate?.tasks_completed || [],
      blockers: todayUpdate?.blockers || '',
      next_day_plan: todayUpdate?.next_day_plan || '',
      hours_spent: todayUpdate?.hours_spent || ''
    });
    setUpdateDialogOpen(true);
  };

  const handleSubmitDailyUpdate = async () => {
    try {
      if (!dailyUpdateForm.work_done.trim()) {
        toast.error('Work done is required');
        return;
      }

      await api.post(`/goals/${selectedGoal.id}/daily-updates`, dailyUpdateForm);
      toast.success('Daily update submitted successfully');
      setUpdateDialogOpen(false);
      fetchGoalDetails(selectedGoal.id);
      fetchGoals();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit daily update');
    }
  };

  const handleGoalExpand = (goal, isExpanded) => {
    if (isExpanded) {
      fetchGoalDetails(goal.id);
      setExpandedGoals({ ...expandedGoals, [goal.id]: true });
      if (!goalTabs[goal.id]) {
        setGoalTabs({ ...goalTabs, [goal.id]: 0 });
      }
    }
  };

  const handleTabChange = (goalId, newValue) => {
    setGoalTabs({ ...goalTabs, [goalId]: newValue });
  };

  if (loading) {
    return <Container><Typography>Loading...</Typography></Container>;
  }

  const availableTeams = isCEO ? teams : teams.filter(t => t.id === user?.team_id);

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4">Goals & Daily Updates</Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          {isCEO && (
            <Button 
              variant="outlined" 
              onClick={async () => {
                try {
                  const response = await api.post('/goals/import-dev-team', { force: false });
                  toast.success('Development Team goals imported successfully!');
                  fetchGoals();
                } catch (error) {
                  if (error.response?.status === 400) {
                    if (window.confirm('Goals already exist. Do you want to re-import? (This will delete existing goals)')) {
                      try {
                        await api.post('/goals/import-dev-team', { force: true });
                        toast.success('Development Team goals re-imported successfully!');
                        fetchGoals();
                      } catch (err) {
                        toast.error(err.response?.data?.message || 'Failed to import goals');
                      }
                    }
                  } else {
                    toast.error(error.response?.data?.message || 'Failed to import goals');
                  }
                }
              }}
            >
              Import Dev Team Goals
            </Button>
          )}
          {(isCEO || isTeamLeader || user?.team_id) && (
            <Button 
              variant="contained" 
              startIcon={<Add />} 
              onClick={() => {
                setFormData({
                  team_id: (isTeamLeader || user?.role === 'TEAM_MEMBER') ? user?.team_id : '',
                  title: '',
                  description: '',
                  priority: 'MEDIUM',
                  due_date: '',
                  start_date: '',
                  end_date: '',
                  period_type: 'MONTHLY'
                });
                setOpen(true);
              }}
            >
              Add Goal
            </Button>
          )}
        </Box>
      </Box>

      {goals.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">
            No goals found. {(isCEO || isTeamLeader) && 'Create a new goal to get started.'}
          </Typography>
        </Paper>
      ) : (
        goals.map((goal) => (
          <Accordion 
            key={goal.id} 
            sx={{ mb: 2 }}
            onChange={(e, expanded) => handleGoalExpand(goal, expanded)}
          >
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%', flexWrap: 'wrap' }}>
                <Typography variant="h6">{goal.title}</Typography>
                <Chip label={goal.status} size="small" color={goal.status === 'COMPLETED' ? 'success' : 'default'} />
                <Chip label={goal.priority} size="small" color="secondary" />
                {goal.team_name && (
                  <Chip label={goal.team_name} size="small" variant="outlined" />
                )}
                {goal.period_type && (
                  <Chip label={goal.period_type} size="small" variant="outlined" />
                )}
                {goal.daily_updates_count > 0 && (
                  <Chip 
                    icon={<Update />}
                    label={`${goal.today_updates_count || 0}/${goal.daily_updates_count} updates`} 
                    size="small" 
                  />
                )}
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ mb: 2 }}>
                  {goal.description || 'No description'}
                </Typography>
                
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  {goal.start_date && (
                    <Grid item xs={12} sm={6} md={3}>
                      <Typography variant="body2" color="text.secondary">
                        <strong>Start Date:</strong> {new Date(goal.start_date).toLocaleDateString()}
                      </Typography>
                    </Grid>
                  )}
                  {goal.end_date && (
                    <Grid item xs={12} sm={6} md={3}>
                      <Typography variant="body2" color="text.secondary">
                        <strong>End Date:</strong> {new Date(goal.end_date).toLocaleDateString()}
                      </Typography>
                    </Grid>
                  )}
                  {goal.due_date && (
                    <Grid item xs={12} sm={6} md={3}>
                      <Typography variant="body2" color="text.secondary">
                        <strong>Due Date:</strong> {new Date(goal.due_date).toLocaleDateString()}
                      </Typography>
                    </Grid>
                  )}
                </Grid>

                <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
                  <Tabs 
                    value={goalTabs[goal.id] || 0} 
                    onChange={(e, newValue) => handleTabChange(goal.id, newValue)}
                  >
                    <Tab icon={<Assignment />} label="Tasks" />
                    <Tab icon={<Update />} label="Daily Updates" />
                  </Tabs>
                </Box>

                {(goalTabs[goal.id] || 0) === 0 && (
                  <Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography variant="h6">Tasks</Typography>
                      {(isCEO || isTeamLeader) && (
                        <Button size="small" startIcon={<Add />}>
                          Add Task
                        </Button>
                      )}
                    </Box>
                    {tasks.length === 0 ? (
                      <Alert severity="info">No tasks assigned to this goal yet.</Alert>
                    ) : (
                      <List>
                        {tasks.map((task) => (
                          <ListItem key={task.id} divider>
                            <ListItemText
                              primary={task.title}
                              secondary={
                                <>
                                  <Chip label={task.status} size="small" sx={{ mr: 1 }} />
                                  {task.assigned_to_name && (
                                    <Chip 
                                      icon={<Person />}
                                      label={task.assigned_to_name} 
                                      size="small" 
                                      variant="outlined"
                                      sx={{ mr: 1 }}
                                    />
                                  )}
                                  {task.due_date && (
                                    <Chip 
                                      icon={<CalendarToday />}
                                      label={new Date(task.due_date).toLocaleDateString()} 
                                      size="small" 
                                      variant="outlined"
                                    />
                                  )}
                                </>
                              }
                            />
                          </ListItem>
                        ))}
                      </List>
                    )}
                  </Box>
                )}

                {(goalTabs[goal.id] || 0) === 1 && (
                  <Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Typography variant="h6">Daily Updates</Typography>
                      <Button 
                        variant="contained" 
                        size="small"
                        startIcon={<Update />}
                        onClick={() => handleOpenUpdateDialog(goal)}
                      >
                        {todayUpdate ? 'Update Today' : 'Submit Today\'s Update'}
                      </Button>
                    </Box>
                    {dailyUpdates.length === 0 ? (
                      <Alert severity="info">No daily updates yet. Submit your first update!</Alert>
                    ) : (
                      <Grid container spacing={2}>
                        {dailyUpdates.map((update) => (
                          <Grid item xs={12} md={6} key={update.id}>
                            <Card variant="outlined">
                              <CardContent>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                  <Typography variant="subtitle2" fontWeight="bold">
                                    {new Date(update.update_date).toLocaleDateString()}
                                  </Typography>
                                  <Chip label={update.user_name} size="small" />
                                </Box>
                                <Divider sx={{ my: 1 }} />
                                <Typography variant="body2" sx={{ mb: 1 }}>
                                  <strong>Work Done:</strong> {update.work_done}
                                </Typography>
                                {update.tasks_completed && update.tasks_completed.length > 0 && (
                                  <Typography variant="body2" sx={{ mb: 1 }}>
                                    <strong>Tasks Completed:</strong> {update.tasks_completed.join(', ')}
                                  </Typography>
                                )}
                                {update.blockers && (
                                  <Typography variant="body2" color="error" sx={{ mb: 1 }}>
                                    <strong>Blockers:</strong> {update.blockers}
                                  </Typography>
                                )}
                                {update.next_day_plan && (
                                  <Typography variant="body2" sx={{ mb: 1 }}>
                                    <strong>Next Day Plan:</strong> {update.next_day_plan}
                                  </Typography>
                                )}
                                {update.hours_spent && (
                                  <Typography variant="body2" color="text.secondary">
                                    <strong>Hours Spent:</strong> {update.hours_spent}
                                  </Typography>
                                )}
                              </CardContent>
                            </Card>
                          </Grid>
                        ))}
                      </Grid>
                    )}
                  </Box>
                )}
              </Box>
            </AccordionDetails>
          </Accordion>
        ))
      )}

      {/* Create Goal Dialog */}
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create New Goal</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            select
            label="Team"
            value={formData.team_id}
            onChange={(e) => setFormData({ ...formData, team_id: e.target.value })}
            margin="normal"
            required
            disabled={isTeamLeader || user?.role === 'TEAM_MEMBER'}
          >
            {availableTeams.map((team) => (
              <MenuItem key={team.id} value={team.id}>{team.name}</MenuItem>
            ))}
          </TextField>
          <TextField
            fullWidth
            label="Title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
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
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Period Type"
                value={formData.period_type}
                onChange={(e) => setFormData({ ...formData, period_type: e.target.value })}
                margin="normal"
              >
                <MenuItem value="DAILY">Daily</MenuItem>
                <MenuItem value="WEEKLY">Weekly</MenuItem>
                <MenuItem value="MONTHLY">Monthly</MenuItem>
                <MenuItem value="QUARTERLY">Quarterly</MenuItem>
                <MenuItem value="YEARLY">Yearly</MenuItem>
                <MenuItem value="CUSTOM">Custom</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Priority"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                margin="normal"
              >
                <MenuItem value="LOW">Low</MenuItem>
                <MenuItem value="MEDIUM">Medium</MenuItem>
                <MenuItem value="HIGH">High</MenuItem>
                <MenuItem value="CRITICAL">Critical</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Start Date"
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                margin="normal"
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="End Date"
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                margin="normal"
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Due Date"
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                margin="normal"
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">Create</Button>
        </DialogActions>
      </Dialog>

      {/* Daily Update Dialog */}
      <Dialog open={updateDialogOpen} onClose={() => setUpdateDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Daily Update - {selectedGoal?.title}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Update Date"
            type="date"
            value={dailyUpdateForm.update_date}
            onChange={(e) => setDailyUpdateForm({ ...dailyUpdateForm, update_date: e.target.value })}
            margin="normal"
            InputLabelProps={{ shrink: true }}
            required
          />
          <TextField
            fullWidth
            multiline
            rows={4}
            label="Work Done Today *"
            value={dailyUpdateForm.work_done}
            onChange={(e) => setDailyUpdateForm({ ...dailyUpdateForm, work_done: e.target.value })}
            margin="normal"
            required
            placeholder="Describe what you accomplished today..."
          />
          <TextField
            fullWidth
            multiline
            rows={2}
            label="Tasks Completed (comma-separated)"
            value={Array.isArray(dailyUpdateForm.tasks_completed) 
              ? dailyUpdateForm.tasks_completed.join(', ') 
              : dailyUpdateForm.tasks_completed}
            onChange={(e) => {
              const tasks = e.target.value.split(',').map(t => t.trim()).filter(t => t);
              setDailyUpdateForm({ ...dailyUpdateForm, tasks_completed: tasks });
            }}
            margin="normal"
            placeholder="Task 1, Task 2, Task 3..."
          />
          <TextField
            fullWidth
            multiline
            rows={2}
            label="Blockers/Issues"
            value={dailyUpdateForm.blockers}
            onChange={(e) => setDailyUpdateForm({ ...dailyUpdateForm, blockers: e.target.value })}
            margin="normal"
            placeholder="Any blockers or issues encountered..."
          />
          <TextField
            fullWidth
            multiline
            rows={2}
            label="Next Day Plan"
            value={dailyUpdateForm.next_day_plan}
            onChange={(e) => setDailyUpdateForm({ ...dailyUpdateForm, next_day_plan: e.target.value })}
            margin="normal"
            placeholder="What do you plan to work on tomorrow..."
          />
          <TextField
            fullWidth
            type="number"
            label="Hours Spent"
            value={dailyUpdateForm.hours_spent}
            onChange={(e) => setDailyUpdateForm({ ...dailyUpdateForm, hours_spent: e.target.value })}
            margin="normal"
            inputProps={{ min: 0, max: 24, step: 0.5 }}
            placeholder="8.5"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUpdateDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmitDailyUpdate} variant="contained">Submit Update</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Goals;
