import { Outlet, useMatch } from 'react-router';
import { ROUTE } from '../../routes';
import { MasterDetailLayout } from '../../shared/components/MasterDetailLayout/MasterDetailLayout';
import { PacientListContainer } from './components/PacientList/PacientListContainer';

export const PacientPage: React.FC = () => {
  const detailMatch = useMatch(ROUTE.pacientDetail);
  const selectedPacientId = detailMatch
    ? Number(detailMatch.params.id)
    : undefined;

  return (
    <MasterDetailLayout
      master={<PacientListContainer selectedPacientId={selectedPacientId} />}
      detail={detailMatch ? <Outlet /> : undefined}
    />
  );
};
