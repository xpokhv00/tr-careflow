import { getApiErrorMessages } from '../../../../api/apiError';
import type { PacientDetail } from '../../../../api/pacient';
import { useCreateSerie } from '../../../../api/serie';
import type { SerieDetail } from '../../../../api/serie';
import { PacientSerieCreateModal } from './PacientSerieCreateModal';

type PacientSerieCreateModalContainerProps = {
  pacient: Pick<PacientDetail, 'pacientID' | 'fullName'>;
  suggestedName: string | undefined;
  onCreated: (serie: SerieDetail) => void;
  onClose: () => void;
};

export const PacientSerieCreateModalContainer: React.FC<
  PacientSerieCreateModalContainerProps
> = ({ pacient, suggestedName, onCreated, onClose }) => {
  const createSerie = useCreateSerie();

  return (
    <PacientSerieCreateModal
      pacient={pacient}
      suggestedName={suggestedName}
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
