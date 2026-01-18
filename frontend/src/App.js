import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import RoleProtectedRoute from './components/RoleProtectedRoute';
import DashboardRedirect from './components/DashboardRedirect';
import Login from './pages/Login';
import CEODashboard from './pages/CEODashboard';
import TeamLeaderDashboard from './pages/TeamLeaderDashboard';
import TeamMemberDashboard from './pages/TeamMemberDashboard';
import Users from './pages/Users';
import Teams from './pages/Teams';
import Projects from './pages/Projects';
import Roadmaps from './pages/Roadmaps';
import Tickets from './pages/Tickets';
import Goals from './pages/Goals';
import Attendance from './pages/Attendance';
import Leave from './pages/Leave';
import Layout from './components/Layout';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1e3c72',
      light: '#2a5298',
      dark: '#152c52',
      contrastText: '#fff',
    },
    secondary: {
      main: '#ff6b6b',
      light: '#ff8787',
      dark: '#ff5252',
      contrastText: '#fff',
    },
    background: {
      default: '#f5f7fa',
      paper: '#ffffff',
    },
    text: {
      primary: '#2c3e50',
      secondary: '#7f8c8d',
    },
  },
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    h4: {
      fontWeight: 700,
      color: '#1e3c72',
    },
    h5: {
      fontWeight: 600,
      color: '#2c3e50',
    },
    h6: {
      fontWeight: 600,
      color: '#2c3e50',
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
          fontWeight: 600,
          padding: '8px 24px',
        },
        contained: {
          boxShadow: '0 2px 8px rgba(30, 60, 114, 0.2)',
          '&:hover': {
            boxShadow: '0 4px 12px rgba(30, 60, 114, 0.3)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
          transition: 'all 0.3s ease-in-out',
          '&:hover': {
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.12)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
        },
        elevation1: {
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
        },
        elevation2: {
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
          },
        },
      },
    },
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/"
              element={
                <PrivateRoute>
                  <Layout />
                </PrivateRoute>
              }
            >
              <Route index element={<DashboardRedirect />} />
              <Route 
                path="dashboard" 
                element={
                  <RoleProtectedRoute allowedRoles={['CEO']}>
                    <CEODashboard />
                  </RoleProtectedRoute>
                } 
              />
              <Route 
                path="team-leader-dashboard" 
                element={
                  <RoleProtectedRoute allowedRoles={['TEAM_LEADER']}>
                    <TeamLeaderDashboard />
                  </RoleProtectedRoute>
                } 
              />
              <Route 
                path="team-member-dashboard" 
                element={
                  <RoleProtectedRoute allowedRoles={['TEAM_MEMBER']}>
                    <TeamMemberDashboard />
                  </RoleProtectedRoute>
                } 
              />
              <Route 
                path="users" 
                element={
                  <RoleProtectedRoute allowedRoles={['CEO', 'TEAM_LEADER']}>
                    <Users />
                  </RoleProtectedRoute>
                } 
              />
              <Route 
                path="teams" 
                element={
                  <RoleProtectedRoute allowedRoles={['CEO']}>
                    <Teams />
                  </RoleProtectedRoute>
                } 
              />
              <Route 
                path="projects" 
                element={
                  <RoleProtectedRoute allowedRoles={['CEO']}>
                    <Projects />
                  </RoleProtectedRoute>
                } 
              />
              <Route 
                path="roadmaps" 
                element={
                  <RoleProtectedRoute allowedRoles={['CEO']}>
                    <Roadmaps />
                  </RoleProtectedRoute>
                } 
              />
              <Route 
                path="tickets" 
                element={
                  <RoleProtectedRoute allowedRoles={['CEO', 'TEAM_LEADER', 'TEAM_MEMBER']}>
                    <Tickets />
                  </RoleProtectedRoute>
                } 
              />
              <Route 
                path="goals" 
                element={
                  <RoleProtectedRoute allowedRoles={['CEO', 'TEAM_LEADER', 'TEAM_MEMBER']}>
                    <Goals />
                  </RoleProtectedRoute>
                } 
              />
              <Route 
                path="attendance" 
                element={
                  <RoleProtectedRoute allowedRoles={['CEO', 'TEAM_LEADER', 'TEAM_MEMBER']}>
                    <Attendance />
                  </RoleProtectedRoute>
                } 
              />
              <Route 
                path="leave" 
                element={
                  <RoleProtectedRoute allowedRoles={['CEO', 'TEAM_LEADER', 'TEAM_MEMBER']}>
                    <Leave />
                  </RoleProtectedRoute>
                } 
              />
            </Route>
          </Routes>
        </Router>
      </AuthProvider>
      <ToastContainer position="top-right" autoClose={3000} />
    </ThemeProvider>
  );
}

export default App;

