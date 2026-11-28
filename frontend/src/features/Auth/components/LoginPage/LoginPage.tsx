import { Navigate, useLocation } from 'react-router';
import { ROUTE } from '../../../../routes';
import { useAuth } from '../../AuthProvider';
import { LoginFormContainer } from './LoginFormContainer';

type LoginLocationState = {
  from?: { pathname?: string };
} | null;

export const LoginPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    const state = location.state as LoginLocationState;
    return <Navigate to={state?.from?.pathname ?? ROUTE.serie} replace />;
  }
  return <LoginFormContainer />;
};
