import { Navigate, useLocation } from 'react-router';
import { ROUTE } from '../../../routes';
import { useAuth } from '../AuthProvider';

export const RequireAuth: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={ROUTE.login} state={{ from: location }} replace />;
  }
  return children;
};
