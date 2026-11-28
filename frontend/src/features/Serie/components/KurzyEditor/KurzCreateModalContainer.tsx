import { getApiErrorMessages } from '../../../../api/apiError';
import { useCreateKurz } from '../../../../api/kurz';
import type { SerieDetail } from '../../../../api/serie';
import { KurzCreateModal } from './KurzCreateModal';

type KurzCreateModalContainerProps = {
  serie: Pick<SerieDetail, 'serieID' | 'name'>;
  suggestedName: string | undefined;
  onClose: () => void;
};

export const KurzCreateModalContainer: React.FC<
  KurzCreateModalContainerProps
> = ({ serie, suggestedName, onClose }) => {
  const createKurz = useCreateKurz(serie.serieID);

  return (
    <KurzCreateModal
      serieName={serie.name}
      suggestedName={suggestedName}
      isSaving={createKurz.isPending}
      errorMessages={
        createKurz.isError ? getApiErrorMessages(createKurz.error) : undefined
      }
      onSubmit={(name) =>
        createKurz.mutate(
          { serieId: serie.serieID, name, naplanovano: false, overeno: false },
          { onSuccess: onClose }
        )
      }
      onClose={onClose}
    />
  );
};
