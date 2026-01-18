import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * RoleProtectedRoute - Protects routes based on user roles
 * @param {Object} props
 * @param {React.ReactNode} props.children - The component to render if access is granted
 * @param {string[]} props.allowedRoles - Array of roles that can access this route
 * @param {string} props.redirectTo - Optional redirect path if access is denied (defaults to role-specific dashboard)
 */
const RoleProtectedRoute = ({ children, allowedRoles = [], redirectTo = null }) => {
  const { user, loading, isCEO, isTeamLeader, isTeamMember } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Check if user's role is in the allowed roles list
  const hasAccess = allowedRoles.length === 0 || allowedRoles.includes(user.role);

  if (!hasAccess) {
    // Redirect to appropriate dashboard based on role
    if (!redirectTo) {
      if (isCEO) {
        return <Navigate to="/dashboard" replace />;
      } else if (isTeamLeader) {
        return <Navigate to="/team-leader-dashboard" replace />;
      } else if (isTeamMember) {
        return <Navigate to="/team-member-dashboard" replace />;
      }
      return <Navigate to="/login" replace />;
    }
    return <Navigate to={redirectTo} replace />;
  }

  return children;
};

export default RoleProtectedRoute;







