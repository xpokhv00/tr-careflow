import { useState } from 'react';
import { getApiErrorMessages } from '../../../../api/apiError';
import {
  useFetchPacientDetail,
  usePacientPickerList,
} from '../../../../api/pacient';
import type { Pacient } from '../../../../api/pacient';
import { usePacientEditLock } from '../../../../api/pacientEditLock';
import { useCreateSerie } from '../../../../api/serie';
import type { SerieDetail } from '../../../../api/serie';
import { getNextSerieName } from '../../utils/suggestedNames';
import { SerieCreateModal } from './SerieCreateModal';

const NO_SUGGESTION: NameSuggestion = { name: undefined, hasError: false };

type NameSuggestion = {
  name: string | undefined;
  hasError: boolean;
};

type SerieCreateModalContainerProps = {
  onCreated: (serie: SerieDetail) => void;
  onClose: () => void;
};

export const SerieCreateModalContainer: React.FC<
  SerieCreateModalContainerProps
> = ({ onCreated, onClose }) => {
  const [selectedPacient, setSelectedPacient] = useState<Pacient>();
  const [suggestion, setSuggestion] = useState(NO_SUGGESTION);
  const [isPreparing, setIsPreparing] = useState(false);
  const pacienti = usePacientPickerList();
  const fetchPacientDetail = useFetchPacientDetail();
  const editLock = usePacientEditLock();
  const createSerie = useCreateSerie();

  const suggestName = (pacientId: number): Promise<NameSuggestion> =>
    fetchPacientDetail(pacientId).then(
      ({ serie }) => ({ name: getNextSerieName(serie), hasError: false }),
      () => ({ name: undefined, hasError: true })
    );

  const preparePacient = async (
    pacient: Pacient | undefined
  ): Promise<void> => {
    setSelectedPacient(pacient);
    setSuggestion(NO_SUGGESTION);
    setIsPreparing(true);
    createSerie.reset();
    await editLock.release();
    const isLocked =
      pacient !== undefined &&
      (await editLock.acquire(pacient.pacientID, {
        onLost: () => setSuggestion(NO_SUGGESTION),
      }));
    if (isLocked) {
      setSuggestion(await suggestName(pacient.pacientID));
    }
    setIsPreparing(false);
  };

  return (
    <SerieCreateModal
      pacienti={pacienti.data ?? []}
      selectedPacient={selectedPacient}
      suggestedName={suggestion.name}
      lockFailure={editLock.failure}
      hasSuggestionError={suggestion.hasError}
      isPacientLocked={editLock.isHeld}
      isPreparing={isPreparing}
      isSaving={createSerie.isPending}
      errorMessages={
        createSerie.isError && !editLock.failure
          ? getApiErrorMessages(createSerie.error)
          : undefined
      }
      onPacientChange={(pacient) => void preparePacient(pacient)}
      onRetryLock={() => void preparePacient(selectedPacient)}
      onSubmit={(request) =>
        createSerie.mutate(request, { onSuccess: onCreated })
      }
      onClose={onClose}
    />
  );
};
