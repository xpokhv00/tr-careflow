import { useDevLogin, useDevUsers } from '../../../../api/auth';
import { useAuth } from '../../AuthProvider';
import { LoginForm } from './LoginForm';

export const LoginFormContainer: React.FC = () => {
  const { logIn } = useAuth();
  const users = useDevUsers();
  const login = useDevLogin();

  return (
    <LoginForm
      users={users.data ?? []}
      hasUsersError={users.isError}
      hasLoginError={login.isError}
      isSubmitting={login.isPending}
      onSubmit={(uzivatelId) => login.mutate(uzivatelId, { onSuccess: logIn })}
    />
  );
};
