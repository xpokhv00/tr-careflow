import { getApiErrorMessages } from '../../../../api/apiError';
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
  const updateSerie = useUpdateSerie();

  return (
    <SerieEditModal
      serie={serie}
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
