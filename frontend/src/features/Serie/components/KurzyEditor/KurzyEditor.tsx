import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import type { Lokalita, Technika, Urychlovac } from '../../../../api/codebooks';
import type { Kurz } from '../../../../api/kurz';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { SPACE } from '../../../../shared/utils/space';
import { PacientEditLockNotification } from '../../../Pacient/components/PacientEditLockNotification/PacientEditLockNotification';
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
  lockFailure: PacientEditLockFailure | undefined;
  hasLoadError: boolean;
  hasSaveError: boolean;
  isEditing: boolean;
  isStartDisabled: boolean;
  isFinishDisabled: boolean;
  isArchiveDisabled: boolean;
  onBeginEdit: () => void;
  onFinishEdit: () => void;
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
  lockFailure,
  hasLoadError,
  hasSaveError,
  isEditing,
  isStartDisabled,
  isFinishDisabled,
  isArchiveDisabled,
  onBeginEdit,
  onFinishEdit,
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
    <FlexBox direction="Column" gap={SPACE.small}>
      {lockFailure && <PacientEditLockNotification failure={lockFailure} />}
      {hasLoadError && <ErrorNotification title={t('LoadingFailed')} />}
      {hasSaveError && <ErrorNotification title={t('KurzSaveFailed')} />}
      <KurzTable
        kurzy={activeKurzy}
        techniky={techniky}
        options={options}
        isEditing={isEditing}
        isStartDisabled={isStartDisabled}
        isFinishDisabled={isFinishDisabled}
        isArchiveDisabled={isArchiveDisabled}
        onBeginEdit={onBeginEdit}
        onFinishEdit={onFinishEdit}
        onAdd={onAdd}
        onChange={onChange}
        onEditNote={onEditNote}
        onArchive={onArchive}
      />
      {archivedKurzy.length > 0 && (
        <ArchivedKurzy
          kurzy={archivedKurzy}
          isRestoreDisabled={isArchiveDisabled}
          onRestore={onRestore}
        />
      )}
    </FlexBox>
  );
};
