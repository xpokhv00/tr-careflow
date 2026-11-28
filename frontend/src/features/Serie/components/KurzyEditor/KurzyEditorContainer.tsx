import { DataTableSkeleton } from '@carbon/react';
import { useState } from 'react';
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
import { useSerieTranslation } from '../../../../i18n/hooks';
import { toUpdateKurzRequest } from '../../utils/kurzRequest';
import { KurzNoteModal } from './KurzNoteModal';
import { KurzyEditor } from './KurzyEditor';

const SKELETON_COLUMN_COUNT = 8;
const SKELETON_ROW_COUNT = 2;

type KurzyEditorContainerProps = {
  serieId: number;
};

export const KurzyEditorContainer: React.FC<KurzyEditorContainerProps> = ({
  serieId,
}) => {
  const { t } = useSerieTranslation();
  const [noteKurzId, setNoteKurzId] = useState<number>();
  const activeKurzy = useKurzList(serieId, false);
  const archivedKurzy = useKurzList(serieId, true);
  const lokality = useLokality();
  const techniky = useTechniky();
  const urychlovace = useUrychlovace();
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

  return (
    <>
      <KurzyEditor
        activeKurzy={activeKurzy.data ?? []}
        archivedKurzy={archivedKurzy.data ?? []}
        codebooks={codebooks}
        hasSaveError={
          createKurz.isError ||
          updateKurz.isError ||
          archiveKurz.isError ||
          restoreKurz.isError
        }
        isAdding={createKurz.isPending}
        isArchiving={archiveKurz.isPending}
        isRestoring={restoreKurz.isPending}
        onAdd={() =>
          createKurz.mutate({
            serieId,
            name: t('NewKurzName'),
            naplanovano: false,
            overeno: false,
          })
        }
        onChange={(kurz, changes) =>
          updateKurz.mutate(
            toUpdateKurzRequest(kurz, changes, codebooks.techniky)
          )
        }
        onEditNote={(kurz) => {
          saveNote.reset();
          setNoteKurzId(kurz.kurzID);
        }}
        onArchive={(kurz) => archiveKurz.mutate(kurz.kurzID)}
        onRestore={(kurz) => restoreKurz.mutate(kurz.kurzID)}
      />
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
