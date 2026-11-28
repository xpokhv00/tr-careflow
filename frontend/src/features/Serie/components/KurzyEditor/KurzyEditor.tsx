import { Stack } from '@carbon/react';
import type { Lokalita, Technika, Urychlovac } from '../../../../api/codebooks';
import type { Kurz } from '../../../../api/kurz';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import type { KurzChanges } from '../../utils/kurzRequest';
import { ArchivedKurzy } from './ArchivedKurzy';
import { KurzTable } from './KurzTable';

type KurzCodebooks = {
  lokality: Array<Lokalita>;
  techniky: Array<Technika>;
  urychlovace: Array<Urychlovac>;
};

type KurzyEditorProps = {
  activeKurzy: Array<Kurz>;
  archivedKurzy: Array<Kurz>;
  codebooks: KurzCodebooks;
  hasSaveError: boolean;
  isAdding: boolean;
  isArchiving: boolean;
  isRestoring: boolean;
  onAdd: () => void;
  onChange: (kurz: Kurz, changes: KurzChanges) => void;
  onEditNote: (kurz: Kurz) => void;
  onArchive: (kurz: Kurz) => void;
  onRestore: (kurz: Kurz) => void;
};

export const KurzyEditor: React.FC<KurzyEditorProps> = ({
  activeKurzy,
  archivedKurzy,
  codebooks,
  hasSaveError,
  isAdding,
  isArchiving,
  isRestoring,
  onAdd,
  onChange,
  onEditNote,
  onArchive,
  onRestore,
}) => {
  const { t } = useSerieTranslation();
  const { lokality, techniky, urychlovace } = codebooks;
  const options = {
    lokality: lokality.map(({ lokalitaID, name }) => ({
      value: lokalitaID,
      label: name,
    })),
    techniky: techniky.map(({ technikaID, name }) => ({
      value: technikaID,
      label: name,
    })),
    urychlovace: urychlovace.map(({ urychlovacID, name }) => ({
      value: urychlovacID,
      label: name,
    })),
  };

  return (
    <Stack gap={6}>
      {hasSaveError && <ErrorNotification title={t('KurzSaveFailed')} />}
      <KurzTable
        kurzy={activeKurzy}
        techniky={techniky}
        options={options}
        isAdding={isAdding}
        isArchiving={isArchiving}
        onAdd={onAdd}
        onChange={onChange}
        onEditNote={onEditNote}
        onArchive={onArchive}
      />
      {archivedKurzy.length > 0 && (
        <ArchivedKurzy
          kurzy={archivedKurzy}
          isRestoring={isRestoring}
          onRestore={onRestore}
        />
      )}
    </Stack>
  );
};
