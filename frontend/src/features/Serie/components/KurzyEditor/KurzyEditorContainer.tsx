import { DataTableSkeleton } from '@carbon/react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useState } from 'react';
import {
  useLokality,
  useTechniky,
  useUrychlovace,
} from '../../../../api/codebooks';
import {
  useArchiveKurz,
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
import { KurzCreateModalContainer } from './KurzCreateModalContainer';
import { KurzNoteModalContainer } from './KurzNoteModalContainer';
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
  const updateKurz = useUpdateKurz(serieId);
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
        onEditNote={(kurz) => setNoteKurzId(kurz.kurzID)}
        onArchive={(kurz) => void changeStatus(archiveKurz, kurz)}
        onRestore={(kurz) => void changeStatus(restoreKurz, kurz)}
      />
      {newKurzDraft && (
        <KurzCreateModalContainer
          serie={serie}
          suggestedName={newKurzDraft.suggestedName}
          onClose={closeCreate}
        />
      )}
      {noteKurz && (
        <KurzNoteModalContainer
          key={noteKurz.kurzID}
          kurz={noteKurz}
          techniky={codebooks.techniky}
          onClose={() => setNoteKurzId(undefined)}
        />
      )}
    </>
  );
};
