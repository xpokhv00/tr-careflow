import { DataTableSkeleton } from '@carbon/react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useState } from 'react';
import { getApiErrorMessages } from '../../../../api/apiError';
import {
  useLokality,
  useTechniky,
  useUrychlovace,
} from '../../../../api/codebooks';
import {
  useArchiveKurz,
  useCreateKurz,
  useKurzList,
  useRestoreKurz,
  useUpdateKurz,
} from '../../../../api/kurz';
import type { Kurz } from '../../../../api/kurz';
import { usePacientEditLock } from '../../../../api/pacientEditLock';
import type { SerieDetail } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { toUpdateKurzRequest } from '../../utils/kurzRequest';
import { getNextKurzName } from '../../utils/suggestedNames';
import { KurzCreateModal } from './KurzCreateModal';
import { KurzNoteModal } from './KurzNoteModal';
import { KurzyEditor } from './KurzyEditor';

const SKELETON_COLUMN_COUNT = 8;
const SKELETON_ROW_COUNT = 2;

type NewKurzDraft = {
  suggestedName: string | undefined;
};

type KurzyEditorContainerProps = {
  serie: Pick<SerieDetail, 'serieID' | 'pacientID' | 'name'>;
};

export const KurzyEditorContainer: React.FC<KurzyEditorContainerProps> = ({
  serie,
}) => {
  const { t } = useSerieTranslation();
  const { serieID: serieId } = serie;
  const [isEditing, setIsEditing] = useState(false);
  const [newKurzDraft, setNewKurzDraft] = useState<NewKurzDraft>();
  const [noteKurzId, setNoteKurzId] = useState<number>();
  const activeKurzy = useKurzList(serieId, false);
  const archivedKurzy = useKurzList(serieId, true);
  const lokality = useLokality();
  const techniky = useTechniky();
  const urychlovace = useUrychlovace();
  const editLock = usePacientEditLock();
  const createKurz = useCreateKurz(serieId);
  const updateKurz = useUpdateKurz(serieId);
  const saveNote = useUpdateKurz(serieId);
  const archiveKurz = useArchiveKurz(serieId);
  const restoreKurz = useRestoreKurz(serieId);

  if (activeKurzy.isPending) {
    return (
      <DataTableSkeleton
        aria-label={t('Loading')}
        columnCount={SKELETON_COLUMN_COUNT}
        rowCount={SKELETON_ROW_COUNT}
        showHeader={false}
        showToolbar={false}
      />
    );
  }

  const codebooks = {
    lokality: lokality.data ?? [],
    techniky: techniky.data ?? [],
    urychlovace: urychlovace.data ?? [],
  };
  const noteKurz = activeKurzy.data?.find((kurz) => kurz.kurzID === noteKurzId);
  const isLockedForAction =
    editLock.isAcquiring || (editLock.isHeld && !isEditing);
  const isChangingStatus = archiveKurz.isPending || restoreKurz.isPending;

  const stopEditing = (): void => {
    setIsEditing(false);
    setNewKurzDraft(undefined);
    setNoteKurzId(undefined);
  };

  const acquireLock = (): Promise<boolean> =>
    editLock.acquire(serie.pacientID, { onLost: stopEditing });

  const releaseLockUnlessEditing = (): void => {
    if (!isEditing) {
      void editLock.release();
    }
  };

  const beginEdit = async (): Promise<void> => {
    if (!(await acquireLock())) {
      return;
    }
    const refreshed = await activeKurzy.refetch();
    if (refreshed.isError) {
      void editLock.release();
      return;
    }
    setIsEditing(true);
  };

  const finishEdit = (): void => {
    setIsEditing(false);
    void editLock.release();
  };

  const openCreate = async (): Promise<void> => {
    if (!(await acquireLock())) {
      return;
    }
    createKurz.reset();
    const [active, archived] = await Promise.all([
      activeKurzy.refetch(),
      archivedKurzy.refetch(),
    ]);
    const hasLoadError = active.isError || archived.isError;
    setNewKurzDraft({
      suggestedName: hasLoadError
        ? undefined
        : getNextKurzName(serie.name, [
            ...(active.data ?? []),
            ...(archived.data ?? []),
          ]),
    });
  };

  const closeCreate = (): void => {
    setNewKurzDraft(undefined);
    releaseLockUnlessEditing();
  };

  const changeStatus = async (
    mutation: UseMutationResult<void, Error, number>,
    kurz: Kurz
  ): Promise<void> => {
    if (await acquireLock()) {
      mutation.mutate(kurz.kurzID, { onSettled: releaseLockUnlessEditing });
    }
  };

  return (
    <>
      <KurzyEditor
        activeKurzy={activeKurzy.data ?? []}
        archivedKurzy={archivedKurzy.data ?? []}
        codebooks={codebooks}
        lockFailure={editLock.failure}
        hasLoadError={activeKurzy.isError}
        hasSaveError={
          !editLock.failure &&
          (updateKurz.isError || archiveKurz.isError || restoreKurz.isError)
        }
        isEditing={isEditing}
        isStartDisabled={
          isLockedForAction ||
          activeKurzy.isFetching ||
          archivedKurzy.isFetching
        }
        isFinishDisabled={updateKurz.isPending || isChangingStatus}
        isArchiveDisabled={isLockedForAction || isChangingStatus}
        onBeginEdit={() => void beginEdit()}
        onFinishEdit={finishEdit}
        onAdd={() => void openCreate()}
        onChange={(kurz, changes) =>
          updateKurz.mutate(
            toUpdateKurzRequest(kurz, changes, codebooks.techniky)
          )
        }
        onEditNote={(kurz) => {
          saveNote.reset();
          setNoteKurzId(kurz.kurzID);
        }}
        onArchive={(kurz) => void changeStatus(archiveKurz, kurz)}
        onRestore={(kurz) => void changeStatus(restoreKurz, kurz)}
      />
      {newKurzDraft && (
        <KurzCreateModal
          serieName={serie.name}
          suggestedName={newKurzDraft.suggestedName}
          isSaving={createKurz.isPending}
          errorMessages={
            createKurz.isError
              ? getApiErrorMessages(createKurz.error)
              : undefined
          }
          onSubmit={(name) =>
            createKurz.mutate(
              { serieId, name, naplanovano: false, overeno: false },
              { onSuccess: closeCreate }
            )
          }
          onClose={closeCreate}
        />
      )}
      {noteKurz && (
        <KurzNoteModal
          key={noteKurz.kurzID}
          kurz={noteKurz}
          isSaving={saveNote.isPending}
          hasError={saveNote.isError}
          onSave={(note) =>
            saveNote.mutate(
              toUpdateKurzRequest(noteKurz, { note }, codebooks.techniky),
              { onSuccess: () => setNoteKurzId(undefined) }
            )
          }
          onClose={() => setNoteKurzId(undefined)}
        />
      )}
    </>
  );
};
