import { getApiErrorMessages } from '../../../../api/apiError';
import { usePacientPickerList } from '../../../../api/pacient';
import { useCreateSerie } from '../../../../api/serie';
import type { SerieDetail } from '../../../../api/serie';
import { SerieCreateModal } from './SerieCreateModal';

type SerieCreateModalContainerProps = {
  onCreated: (serie: SerieDetail) => void;
  onClose: () => void;
};

export const SerieCreateModalContainer: React.FC<
  SerieCreateModalContainerProps
> = ({ onCreated, onClose }) => {
  const pacienti = usePacientPickerList();
  const createSerie = useCreateSerie();

  return (
    <SerieCreateModal
      pacienti={pacienti.data ?? []}
      isSaving={createSerie.isPending}
      errorMessages={
        createSerie.isError ? getApiErrorMessages(createSerie.error) : undefined
      }
      onSubmit={(request) =>
        createSerie.mutate(request, { onSuccess: onCreated })
      }
      onClose={onClose}
    />
  );
};
