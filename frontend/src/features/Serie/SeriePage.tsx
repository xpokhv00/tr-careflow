import { Outlet, useMatch } from 'react-router';
import { ROUTE } from '../../routes';
import { MasterDetailLayout } from '../../shared/components/MasterDetailLayout/MasterDetailLayout';
import { SerieListContainer } from './components/SerieList/SerieListContainer';

export const SeriePage: React.FC = () => {
  const detailMatch = useMatch(ROUTE.serieDetail);
  const selectedSerieId = detailMatch
    ? Number(detailMatch.params.id)
    : undefined;

  return (
    <MasterDetailLayout
      master={<SerieListContainer selectedSerieId={selectedSerieId} />}
      detail={detailMatch ? <Outlet /> : undefined}
    />
  );
};
