import { getApiErrorMessages } from '../../../../api/apiError';
import { useCreatePacient } from '../../../../api/pacient';
import type { Pacient } from '../../../../api/pacient';
import { PacientCreateModal } from './PacientCreateModal';

type PacientCreateModalContainerProps = {
  onCreated: (pacient: Pacient) => void;
  onClose: () => void;
};

export const PacientCreateModalContainer: React.FC<
  PacientCreateModalContainerProps
> = ({ onCreated, onClose }) => {
  const createPacient = useCreatePacient();

  return (
    <PacientCreateModal
      isSaving={createPacient.isPending}
      errorMessages={
        createPacient.isError
          ? getApiErrorMessages(createPacient.error)
          : undefined
      }
      onSubmit={(request) =>
        createPacient.mutate(request, { onSuccess: onCreated })
      }
      onClose={onClose}
    />
  );
};
