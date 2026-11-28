import { getApiErrorMessages } from '../../../../api/apiError';
import { useUzivatele } from '../../../../api/codebooks';
import { useUpdateSerie } from '../../../../api/serie';
import type { SerieDetail } from '../../../../api/serie';
import { SerieEditModal } from './SerieEditModal';

type SerieEditModalContainerProps = {
  serie: SerieDetail;
  onClose: () => void;
};

export const SerieEditModalContainer: React.FC<
  SerieEditModalContainerProps
> = ({ serie, onClose }) => {
  const fyzici = useUzivatele('Fyzik');
  const lekari = useUzivatele('Lekar');
  const updateSerie = useUpdateSerie();

  return (
    <SerieEditModal
      serie={serie}
      fyzici={fyzici.data ?? []}
      lekari={lekari.data ?? []}
      isSaving={updateSerie.isPending}
      errorMessages={
        updateSerie.isError ? getApiErrorMessages(updateSerie.error) : undefined
      }
      onSubmit={(request) =>
        updateSerie.mutate(
          { serieId: serie.serieID, request },
          { onSuccess: onClose }
        )
      }
      onClose={onClose}
    />
  );
};
