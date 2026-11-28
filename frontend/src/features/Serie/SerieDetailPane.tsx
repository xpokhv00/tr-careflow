import { useNavigate, useParams } from 'react-router';
import { ROUTE } from '../../routes';
import { SerieDetailContainer } from './components/SerieDetail/SerieDetailContainer';

export const SerieDetailPane: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const serieId = Number(id);

  return (
    <SerieDetailContainer
      key={serieId}
      serieId={serieId}
      onClose={() => void navigate(ROUTE.serie, { replace: true })}
    />
  );
};
