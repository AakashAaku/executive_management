import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * DashboardRedirect - Redirects users to their role-specific dashboard
 */
const DashboardRedirect = () => {
  const { user, loading, isCEO, isTeamLeader, isTeamMember } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isCEO) {
    return <Navigate to="/dashboard" replace />;
  } else if (isTeamLeader) {
    return <Navigate to="/team-leader-dashboard" replace />;
  } else if (isTeamMember) {
    return <Navigate to="/team-member-dashboard" replace />;
  }

  return <Navigate to="/login" replace />;
};

export default DashboardRedirect;







