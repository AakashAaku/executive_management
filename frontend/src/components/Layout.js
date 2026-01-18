import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Typography,
  Box,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  Tooltip,
  Badge,
  useMediaQuery,
  useTheme
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  People,
  Groups,
  Folder,
  Timeline,
  BugReport,
  Assignment,
  AccessTime,
  Event,
  ExitToApp,
  AccountCircle,
  ChevronLeft,
  ChevronRight,
  Notifications
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import './Layout.css';

const drawerWidth = 260;
const collapsedWidth = 70;

const Layout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const { user, logout, isCEO, isTeamLeader, isTeamMember } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // Auto-collapse sidebar on mount (desktop only)
  useEffect(() => {
    if (!isMobile) {
      setSidebarCollapsed(true);
    }
  }, [isMobile]);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenuClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [];

  if (isCEO) {
    menuItems.push(
      { text: 'CEO Dashboard', icon: <Dashboard />, path: '/dashboard' },
      { text: 'Users', icon: <People />, path: '/users' },
      { text: 'Teams', icon: <Groups />, path: '/teams' },
      { text: 'Projects', icon: <Folder />, path: '/projects' },
      { text: 'Roadmaps', icon: <Timeline />, path: '/roadmaps' },
      { text: 'Tickets', icon: <BugReport />, path: '/tickets' },
      { text: 'Goals', icon: <Assignment />, path: '/goals' },
      { text: 'Attendance', icon: <AccessTime />, path: '/attendance' },
      { text: 'Leave Applications', icon: <Event />, path: '/leave' }
    );
  } else if (isTeamLeader) {
    menuItems.push(
      { text: 'Team Leader Dashboard', icon: <Dashboard />, path: '/team-leader-dashboard' },
      { text: 'Users', icon: <People />, path: '/users' },
      { text: 'Tickets', icon: <BugReport />, path: '/tickets' },
      { text: 'Goals', icon: <Assignment />, path: '/goals' },
      { text: 'Attendance', icon: <AccessTime />, path: '/attendance' },
      { text: 'Leave Applications', icon: <Event />, path: '/leave' }
    );
  } else if (isTeamMember) {
    menuItems.push(
      { text: 'Dashboard', icon: <Dashboard />, path: '/team-member-dashboard' },
      { text: 'Tickets', icon: <BugReport />, path: '/tickets' },
      { text: 'Goals', icon: <Assignment />, path: '/goals' },
      { text: 'Attendance', icon: <AccessTime />, path: '/attendance' },
      { text: 'Leave Applications', icon: <Event />, path: '/leave' }
    );
  }

  const isSidebarExpanded = !sidebarCollapsed || sidebarHovered;

  const drawer = (
    <Box
      className="sidebar-container"
      onMouseEnter={() => !isMobile && setSidebarHovered(true)}
      onMouseLeave={() => !isMobile && setSidebarHovered(false)}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(180deg, #1e3c72 0%, #2a5298 100%)',
        color: 'white',
      }}
    >
      {/* Logo Section */}
      <Box
        sx={{
          p: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: isSidebarExpanded ? 'space-between' : 'center',
          minHeight: 64,
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        {isSidebarExpanded && (
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              fontSize: '1.1rem',
              letterSpacing: '0.5px',
              background: 'linear-gradient(45deg, #fff 30%, #e3f2fd 90%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Executive
          </Typography>
        )}
        {!isMobile && (
          <IconButton
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            sx={{
              color: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            {sidebarCollapsed ? <ChevronRight /> : <ChevronLeft />}
          </IconButton>
        )}
      </Box>

      {/* User Info Section */}
      {isSidebarExpanded && (
        <Box
          sx={{
            p: 2,
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            background: 'rgba(255, 255, 255, 0.05)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Avatar
              sx={{
                width: 40,
                height: 40,
                bgcolor: 'rgba(255, 255, 255, 0.2)',
                color: 'white',
                fontWeight: 'bold',
              }}
            >
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {user?.first_name} {user?.last_name}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontSize: '0.75rem',
                }}
              >
                {user?.role?.replace('_', ' ')}
              </Typography>
            </Box>
          </Box>
        </Box>
      )}

      {/* Menu Items */}
      <List sx={{ flex: 1, pt: 1, px: 1 }}>
        {menuItems.map((item) => {
          const isSelected = location.pathname === item.path;
          return (
            <Tooltip
              key={item.text}
              title={!isSidebarExpanded ? item.text : ''}
              placement="right"
              arrow
            >
              <ListItem
                button
                onClick={() => {
                  navigate(item.path);
                  setMobileOpen(false);
                }}
                sx={{
                  mb: 0.5,
                  borderRadius: 2,
                  minHeight: 48,
                  px: isSidebarExpanded ? 2 : 1.5,
                  backgroundColor: isSelected
                    ? 'rgba(255, 255, 255, 0.15)'
                    : 'transparent',
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    transform: 'translateX(4px)',
                  },
                  transition: 'all 0.2s ease-in-out',
                  ...(isSelected && {
                    borderLeft: '3px solid white',
                    fontWeight: 600,
                  }),
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: isSidebarExpanded ? 40 : 0,
                    color: 'white',
                    justifyContent: 'center',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                {isSidebarExpanded && (
                  <ListItemText
                    primary={item.text}
                    primaryTypographyProps={{
                      fontSize: '0.9rem',
                      fontWeight: isSelected ? 600 : 400,
                    }}
                  />
                )}
              </ListItem>
            </Tooltip>
          );
        })}
      </List>

      {/* Logout Section */}
      <Box sx={{ p: 1, borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
        <Tooltip
          title={!isSidebarExpanded ? 'Logout' : ''}
          placement="right"
          arrow
        >
          <ListItem
            button
            onClick={handleLogout}
            sx={{
              borderRadius: 2,
              minHeight: 48,
              px: isSidebarExpanded ? 2 : 1.5,
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
              },
              transition: 'all 0.2s ease-in-out',
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: isSidebarExpanded ? 40 : 0,
                color: 'white',
                justifyContent: 'center',
              }}
            >
              <ExitToApp />
            </ListItemIcon>
            {isSidebarExpanded && (
              <ListItemText
                primary="Logout"
                primaryTypographyProps={{
                  fontSize: '0.9rem',
                }}
              />
            )}
          </ListItem>
        </Tooltip>
      </Box>
    </Box>
  );

  const currentDrawerWidth = isMobile
    ? drawerWidth
    : isSidebarExpanded
    ? drawerWidth
    : collapsedWidth;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#f5f7fa' }}>
      {/* AppBar */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { sm: `calc(100% - ${currentDrawerWidth}px)` },
          ml: { sm: `${currentDrawerWidth}px` },
          bgcolor: 'white',
          color: '#333',
          borderBottom: '1px solid #e0e0e0',
          transition: theme.transitions.create(['width', 'margin'], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
        }}
      >
        <Toolbar sx={{ px: { xs: 2, sm: 3 } }}>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography
            variant="h6"
            noWrap
            component="div"
            sx={{
              flexGrow: 1,
              fontWeight: 600,
              fontSize: '1.25rem',
              color: '#1e3c72',
            }}
          >
            {menuItems.find((item) => item.path === location.pathname)?.text ||
              'Executive Management'}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <IconButton
              size="small"
              sx={{
                color: '#666',
                '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.04)' },
              }}
            >
              <Badge badgeContent={0} color="error">
                <Notifications />
              </Badge>
            </IconButton>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                cursor: 'pointer',
                px: 1.5,
                py: 0.5,
                borderRadius: 2,
                '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.04)' },
              }}
              onClick={handleMenuClick}
            >
              <Typography
                variant="body2"
                sx={{ display: { xs: 'none', sm: 'block' }, fontWeight: 500 }}
              >
                {user?.first_name} {user?.last_name}
              </Typography>
              <Avatar
                sx={{
                  width: 36,
                  height: 36,
                  bgcolor: '#1e3c72',
                  fontSize: '0.875rem',
                }}
              >
                {user?.first_name?.[0]}
                {user?.last_name?.[0]}
              </Avatar>
            </Box>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
            >
              <MenuItem onClick={handleMenuClose}>
                <AccountCircle sx={{ mr: 1.5 }} />
                Profile
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout}>
                <ExitToApp sx={{ mr: 1.5 }} />
                Logout
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Sidebar Drawer */}
      <Box
        component="nav"
        sx={{
          width: { sm: currentDrawerWidth },
          flexShrink: { sm: 0 },
          transition: theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
        }}
      >
        {/* Mobile Drawer */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
            },
          }}
        >
          {drawer}
        </Drawer>

        {/* Desktop Drawer */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: currentDrawerWidth,
              transition: theme.transitions.create('width', {
                easing: theme.transitions.easing.sharp,
                duration: theme.transitions.duration.enteringScreen,
              }),
              overflowX: 'hidden',
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          width: { sm: `calc(100% - ${currentDrawerWidth}px)` },
          mt: 8,
          transition: theme.transitions.create(['width', 'margin'], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
          bgcolor: '#f5f7fa',
          minHeight: 'calc(100vh - 64px)',
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
};

export default Layout;
