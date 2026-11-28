import { useNavigate, useParams } from 'react-router';
import { ROUTE } from '../../routes';
import { PacientDetailContainer } from './components/PacientDetail/PacientDetailContainer';

export const PacientDetailPane: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const pacientId = Number(id);

  return (
    <PacientDetailContainer
      key={pacientId}
      pacientId={pacientId}
      onClose={() => void navigate(ROUTE.pacienti, { replace: true })}
    />
  );
};
