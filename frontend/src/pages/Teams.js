import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Box,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  List,
  ListItem,
  ListItemText,
  IconButton,
  MenuItem,
  Divider,
  Alert,
  CircularProgress
} from '@mui/material';
import { 
  Add, 
  ExpandMore, 
  Assignment, 
  Event, 
  People,
  CheckCircle,
  RadioButtonUnchecked,
  Edit,
  Delete
} from '@mui/icons-material';
import api from '../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

const Teams = () => {
  const [teams, setTeams] = useState([]);
  const [teamDetails, setTeamDetails] = useState({});
  const [expandedTeams, setExpandedTeams] = useState({});
  const [openTeamDialog, setOpenTeamDialog] = useState(false);
  const [openGoalDialog, setOpenGoalDialog] = useState(false);
  const [openTaskDialog, setOpenTaskDialog] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState({});
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teamFormData, setTeamFormData] = useState({ name: '', description: '' });
  const [goalFormData, setGoalFormData] = useState({
    team_id: '',
    title: '',
    description: '',
    priority: 'MEDIUM',
    due_date: '',
    start_date: '',
    end_date: '',
    period_type: 'MONTHLY'
  });
  const [taskFormData, setTaskFormData] = useState({
    goal_id: '',
    title: '',
    description: '',
    priority: 'MEDIUM',
    assigned_to: '',
    due_date: '',
    estimated_hours: ''
  });
  const [teamMembers, setTeamMembers] = useState([]);
  const { isCEO, isTeamLeader, user } = useAuth();

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const response = await api.get('/teams');
      setTeams(response.data.teams);
    } catch (error) {
      toast.error('Failed to load teams');
    } finally {
      setLoading(false);
    }
  };

  const fetchTeamDetails = async (teamId) => {
    if (teamDetails[teamId]) {
      return; // Already loaded
    }

    setLoadingDetails(prev => ({ ...prev, [teamId]: true }));
    try {
      const response = await api.get(`/teams/${teamId}`);
      setTeamDetails(prev => ({
        ...prev,
        [teamId]: response.data
      }));
      setTeamMembers(response.data.members || []);
    } catch (error) {
      toast.error('Failed to load team details');
    } finally {
      setLoadingDetails(prev => ({ ...prev, [teamId]: false }));
    }
  };

  const handleTeamExpand = (teamId, isExpanded) => {
    setExpandedTeams(prev => ({
      ...prev,
      [teamId]: isExpanded
    }));
    if (isExpanded) {
      fetchTeamDetails(teamId);
    }
  };

  const handleCreateTeam = async () => {
    try {
      await api.post('/teams', teamFormData);
      toast.success('Team created successfully');
      setOpenTeamDialog(false);
      setTeamFormData({ name: '', description: '' });
      fetchTeams();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create team');
    }
  };

  const handleCreateGoal = async () => {
    try {
      if (!goalFormData.title || !goalFormData.team_id) {
        toast.error('Title and team are required');
        return;
      }
      await api.post('/goals', goalFormData);
      toast.success('Goal created successfully');
      setOpenGoalDialog(false);
      setGoalFormData({
        team_id: '',
        title: '',
        description: '',
        priority: 'MEDIUM',
        due_date: '',
        start_date: '',
        end_date: '',
        period_type: 'MONTHLY'
      });
      // Refresh team details
      if (goalFormData.team_id) {
        delete teamDetails[goalFormData.team_id];
        fetchTeamDetails(goalFormData.team_id);
      }
      fetchTeams();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create goal');
    }
  };

  const handleCreateTask = async () => {
    try {
      if (!taskFormData.title || !taskFormData.goal_id) {
        toast.error('Title and goal are required');
        return;
      }
      await api.post(`/goals/${taskFormData.goal_id}/tasks`, taskFormData);
      toast.success('Task created successfully');
      setOpenTaskDialog(false);
      setTaskFormData({
        goal_id: '',
        title: '',
        description: '',
        priority: 'MEDIUM',
        assigned_to: '',
        due_date: '',
        estimated_hours: ''
      });
      // Refresh team details
      const goal = teamDetails[selectedTeam]?.goals?.find(g => g.id === taskFormData.goal_id);
      if (goal) {
        const teamId = goal.team_id;
        delete teamDetails[teamId];
        fetchTeamDetails(teamId);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create task');
    }
  };

  const openGoalDialogForTeam = (teamId) => {
    setSelectedTeam(teamId);
    setGoalFormData({
      ...goalFormData,
      team_id: teamId
    });
    setOpenGoalDialog(true);
  };

  const openTaskDialogForGoal = (goalId, teamId) => {
    setSelectedTeam(teamId);
    setTaskFormData({
      ...taskFormData,
      goal_id: goalId
    });
    setOpenTaskDialog(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'COMPLETED': return 'success';
      case 'IN_PROGRESS': return 'info';
      case 'PENDING': return 'warning';
      case 'CANCELLED': return 'error';
      default: return 'default';
    }
  };

  const getTaskStatusColor = (status) => {
    switch (status) {
      case 'COMPLETED': return 'success';
      case 'IN_PROGRESS': return 'info';
      case 'BLOCKED': return 'error';
      case 'REVIEW': return 'warning';
      default: return 'default';
    }
  };

  if (loading) {
    return (
      <Container>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4">Teams & Plans</Typography>
        {isCEO && (
          <Button variant="contained" startIcon={<Add />} onClick={() => setOpenTeamDialog(true)}>
            Add Team
          </Button>
        )}
      </Box>

      {teams.length === 0 ? (
        <Alert severity="info">No teams found. {isCEO && 'Create a team to get started.'}</Alert>
      ) : (
        <Grid container spacing={3}>
          {teams.map((team) => {
            const details = teamDetails[team.id];
            const isLoading = loadingDetails[team.id];
            const isExpanded = expandedTeams[team.id];

            return (
              <Grid item xs={12} key={team.id}>
                <Accordion 
                  expanded={isExpanded}
                  onChange={(e, expanded) => handleTeamExpand(team.id, expanded)}
                >
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%', flexWrap: 'wrap' }}>
                      <Typography variant="h6">{team.name}</Typography>
                      <Chip 
                        icon={<People />} 
                        label={`${team.member_count || 0} members`} 
                        size="small" 
                        variant="outlined"
                      />
                      <Chip 
                        icon={<Assignment />} 
                        label={`${team.goals_count || 0} goals`} 
                        size="small" 
                        color="primary"
                      />
                      <Chip 
                        icon={<CheckCircle />} 
                        label={`${team.completed_tasks_count || 0}/${team.tasks_count || 0} tasks`} 
                        size="small" 
                        variant="outlined"
                      />
                      {team.sprints_count > 0 && (
                        <Chip 
                          icon={<Event />} 
                          label={`${team.sprints_count} sprints`} 
                          size="small" 
                          variant="outlined"
                        />
                      )}
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    {isLoading ? (
                      <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                        <CircularProgress />
                      </Box>
                    ) : (
                      <Box>
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" color="text.secondary">
                            {team.description || 'No description'}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            Leader: {team.team_leader_name || 'Not assigned'}
                          </Typography>
                        </Box>

                        <Divider sx={{ my: 2 }} />

                        {/* Goals Section */}
                        <Box sx={{ mb: 3 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Typography variant="h6">Goals & Plans</Typography>
                            {(isCEO || isTeamLeader || (user?.team_id === team.id)) && (
                              <Button 
                                size="small" 
                                startIcon={<Add />}
                                onClick={() => openGoalDialogForTeam(team.id)}
                              >
                                Add Goal
                              </Button>
                            )}
                          </Box>

                          {details?.goals && details.goals.length > 0 ? (
                            (() => {
                              // Categorize goals by creator role
                              const teamMemberGoals = details.goals.filter(g => g.creator_role === 'TEAM_MEMBER');
                              const teamLeaderGoals = details.goals.filter(g => g.creator_role === 'TEAM_LEADER');
                              const ceoGoals = details.goals.filter(g => g.creator_role === 'CEO');

                              const renderGoalCard = (goal) => (
                                <CardContent>
                                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                                    <Box>
                                      <Typography variant="subtitle1" fontWeight="bold">
                                        {goal.title}
                                      </Typography>
                                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                        {goal.description || 'No description'}
                                      </Typography>
                                      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                        Created by: {goal.created_by_name} ({goal.creator_role === 'TEAM_MEMBER' ? 'Team Member' : goal.creator_role === 'TEAM_LEADER' ? 'Team Leader' : 'CEO'})
                                      </Typography>
                                    </Box>
                                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                      <Chip label={goal.status} size="small" color={getStatusColor(goal.status)} />
                                      <Chip label={goal.priority} size="small" variant="outlined" />
                                    </Box>
                                  </Box>

                                  <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
                                    {goal.start_date && (
                                      <Typography variant="caption" color="text.secondary">
                                        Start: {new Date(goal.start_date).toLocaleDateString()}
                                      </Typography>
                                    )}
                                    {goal.end_date && (
                                      <Typography variant="caption" color="text.secondary">
                                        End: {new Date(goal.end_date).toLocaleDateString()}
                                      </Typography>
                                    )}
                                    {goal.due_date && (
                                      <Typography variant="caption" color="text.secondary">
                                        Due: {new Date(goal.due_date).toLocaleDateString()}
                                      </Typography>
                                    )}
                                    <Typography variant="caption" color="text.secondary">
                                      Tasks: {goal.completed_tasks || 0}/{goal.task_count || 0}
                                    </Typography>
                                  </Box>

                                  {/* Tasks under this goal */}
                                  <Box sx={{ mt: 2 }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                                      <Typography variant="subtitle2" color="text.secondary">
                                        Tasks
                                      </Typography>
                                      {(isCEO || (isTeamLeader && user?.team_id === team.id)) && (
                                        <Button 
                                          size="small" 
                                          startIcon={<Add />}
                                          onClick={() => openTaskDialogForGoal(goal.id, team.id)}
                                        >
                                          Add Task
                                        </Button>
                                      )}
                                    </Box>
                                    {details?.tasks && details.tasks.filter(t => t.goal_id === goal.id).length > 0 ? (
                                      <List dense>
                                        {details.tasks
                                          .filter(t => t.goal_id === goal.id)
                                          .map((task) => (
                                            <ListItem key={task.id} divider>
                                              <ListItemText
                                                primary={task.title}
                                                secondary={
                                                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
                                                    <Chip label={task.status} size="small" color={getTaskStatusColor(task.status)} />
                                                    <Chip label={task.priority} size="small" variant="outlined" />
                                                    {task.assigned_to_name && (
                                                      <Chip label={task.assigned_to_name} size="small" variant="outlined" />
                                                    )}
                                                    {task.due_date && (
                                                      <Typography variant="caption" color="text.secondary">
                                                        Due: {new Date(task.due_date).toLocaleDateString()}
                                                      </Typography>
                                                    )}
                                                  </Box>
                                                }
                                              />
                                            </ListItem>
                                          ))}
                                      </List>
                                    ) : (
                                      <Alert severity="info" sx={{ mt: 1 }}>No tasks for this goal yet.</Alert>
                                    )}
                                  </Box>
                                </CardContent>
                              );

                              return (
                                <Box>
                                  {/* Team Member Goals */}
                                  {teamMemberGoals.length > 0 && (
                                    <Box sx={{ mb: 3 }}>
                                      <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 'bold', color: 'primary.main' }}>
                                        Created by Team Members ({teamMemberGoals.length})
                                      </Typography>
                                      {teamMemberGoals.map((goal) => (
                                        <Card key={goal.id} sx={{ mb: 2, borderLeft: '4px solid', borderColor: getStatusColor(goal.status) }}>
                                          {renderGoalCard(goal)}
                                        </Card>
                                      ))}
                                    </Box>
                                  )}

                                  {/* Team Leader Goals */}
                                  {teamLeaderGoals.length > 0 && (
                                    <Box sx={{ mb: 3 }}>
                                      <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 'bold', color: 'info.main' }}>
                                        Created by Team Leaders ({teamLeaderGoals.length})
                                      </Typography>
                                      {teamLeaderGoals.map((goal) => (
                                        <Card key={goal.id} sx={{ mb: 2, borderLeft: '4px solid', borderColor: getStatusColor(goal.status) }}>
                                          {renderGoalCard(goal)}
                                        </Card>
                                      ))}
                                    </Box>
                                  )}

                                  {/* CEO Goals */}
                                  {ceoGoals.length > 0 && (
                                    <Box sx={{ mb: 3 }}>
                                      <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 'bold', color: 'success.main' }}>
                                        Created by CEO ({ceoGoals.length})
                                      </Typography>
                                      {ceoGoals.map((goal) => (
                                        <Card key={goal.id} sx={{ mb: 2, borderLeft: '4px solid', borderColor: getStatusColor(goal.status) }}>
                                          {renderGoalCard(goal)}
                                        </Card>
                                      ))}
                                    </Box>
                                  )}
                                </Box>
                              );
                            })()
                          ) : (
                            <Alert severity="info">No goals or plans set for this team yet.</Alert>
                          )}
                        </Box>

                        {/* Sprints Section */}
                        {details?.sprints && details.sprints.length > 0 && (
                          <Box>
                            <Typography variant="h6" sx={{ mb: 2 }}>Sprints</Typography>
                            <Grid container spacing={2}>
                              {details.sprints.map((sprint) => (
                                <Grid item xs={12} sm={6} md={4} key={sprint.id}>
                                  <Card variant="outlined">
                                    <CardContent>
                                      <Typography variant="subtitle1">{sprint.name}</Typography>
                                      <Typography variant="body2" color="text.secondary">
                                        {new Date(sprint.start_date).toLocaleDateString()} - {new Date(sprint.end_date).toLocaleDateString()}
                                      </Typography>
                                      <Chip label={sprint.status} size="small" sx={{ mt: 1 }} />
                                    </CardContent>
                                  </Card>
                                </Grid>
                              ))}
                            </Grid>
                          </Box>
                        )}
                      </Box>
                    )}
                  </AccordionDetails>
                </Accordion>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Create Team Dialog */}
      <Dialog open={openTeamDialog} onClose={() => setOpenTeamDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Team</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Team Name"
            value={teamFormData.name}
            onChange={(e) => setTeamFormData({ ...teamFormData, name: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Description"
            value={teamFormData.description}
            onChange={(e) => setTeamFormData({ ...teamFormData, description: e.target.value })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenTeamDialog(false)}>Cancel</Button>
          <Button onClick={handleCreateTeam} variant="contained">Create</Button>
        </DialogActions>
      </Dialog>

      {/* Create Goal Dialog */}
      <Dialog open={openGoalDialog} onClose={() => setOpenGoalDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create New Goal/Plan</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Title"
            value={goalFormData.title}
            onChange={(e) => setGoalFormData({ ...goalFormData, title: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Description"
            value={goalFormData.description}
            onChange={(e) => setGoalFormData({ ...goalFormData, description: e.target.value })}
            margin="normal"
          />
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Priority"
                value={goalFormData.priority}
                onChange={(e) => setGoalFormData({ ...goalFormData, priority: e.target.value })}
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
                select
                label="Period Type"
                value={goalFormData.period_type}
                onChange={(e) => setGoalFormData({ ...goalFormData, period_type: e.target.value })}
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
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Start Date"
                type="date"
                value={goalFormData.start_date}
                onChange={(e) => setGoalFormData({ ...goalFormData, start_date: e.target.value })}
                margin="normal"
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="End Date"
                type="date"
                value={goalFormData.end_date}
                onChange={(e) => setGoalFormData({ ...goalFormData, end_date: e.target.value })}
                margin="normal"
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Due Date"
                type="date"
                value={goalFormData.due_date}
                onChange={(e) => setGoalFormData({ ...goalFormData, due_date: e.target.value })}
                margin="normal"
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenGoalDialog(false)}>Cancel</Button>
          <Button onClick={handleCreateGoal} variant="contained">Create Goal</Button>
        </DialogActions>
      </Dialog>

      {/* Create Task Dialog */}
      <Dialog open={openTaskDialog} onClose={() => setOpenTaskDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create New Task</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Task Title"
            value={taskFormData.title}
            onChange={(e) => setTaskFormData({ ...taskFormData, title: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Description"
            value={taskFormData.description}
            onChange={(e) => setTaskFormData({ ...taskFormData, description: e.target.value })}
            margin="normal"
          />
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Priority"
                value={taskFormData.priority}
                onChange={(e) => setTaskFormData({ ...taskFormData, priority: e.target.value })}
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
                select
                label="Assign To"
                value={taskFormData.assigned_to}
                onChange={(e) => setTaskFormData({ ...taskFormData, assigned_to: e.target.value })}
                margin="normal"
              >
                <MenuItem value="">Unassigned</MenuItem>
                {teamMembers.map((member) => (
                  <MenuItem key={member.id} value={member.id}>
                    {member.first_name} {member.last_name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Due Date"
                type="date"
                value={taskFormData.due_date}
                onChange={(e) => setTaskFormData({ ...taskFormData, due_date: e.target.value })}
                margin="normal"
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                type="number"
                label="Estimated Hours"
                value={taskFormData.estimated_hours}
                onChange={(e) => setTaskFormData({ ...taskFormData, estimated_hours: e.target.value })}
                margin="normal"
                inputProps={{ min: 0, step: 0.5 }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenTaskDialog(false)}>Cancel</Button>
          <Button onClick={handleCreateTask} variant="contained">Create Task</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Teams;
