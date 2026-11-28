import { Archive, Edit } from '@carbon/icons-react';
import {
  Checkbox,
  IconButton,
  TableCell,
  TableRow,
  TextInput,
} from '@carbon/react';
import type { Kurz } from '../../../../api/kurz';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { CodebookSelect } from '../../../../shared/components/CodebookSelect/CodebookSelect';
import type { CodebookOption } from '../../../../shared/components/CodebookSelect/CodebookSelect';
import type { KurzChanges } from '../../utils/kurzRequest';
import styles from './KurzyEditor.module.scss';

const ENTER_KEY = 'Enter';

export type KurzCodebookOptions = {
  lokality: Array<CodebookOption>;
  techniky: Array<CodebookOption>;
  urychlovace: Array<CodebookOption>;
};

type KurzRowProps = {
  kurz: Kurz;
  options: KurzCodebookOptions;
  canBeVerified: boolean;
  isEditable: boolean;
  isArchiveDisabled: boolean;
  onChange: (changes: KurzChanges) => void;
  onEditNote: () => void;
  onArchive: () => void;
};

export const KurzRow: React.FC<KurzRowProps> = ({
  kurz,
  options,
  canBeVerified,
  isEditable,
  isArchiveDisabled,
  onChange,
  onEditNote,
  onArchive,
}) => {
  const { t } = useSerieTranslation();
  const { kurzID: id, name } = kurz;

  const handleChange = (changes: KurzChanges): void => {
    if (isEditable) {
      onChange(changes);
    }
  };

  const handleNameBlur = (event: React.FocusEvent<HTMLInputElement>): void => {
    const nextName = event.target.value.trim();
    if (nextName !== '' && nextName !== name) {
      handleChange({ name: nextName });
    }
  };

  return (
    <TableRow>
      <TableCell className={styles.fieldCell}>
        <TextInput
          key={name}
          id={`kurz-${id}-name`}
          labelText={t('KurzNameOf', { name })}
          hideLabel
          size="sm"
          readOnly={!isEditable}
          defaultValue={name}
          onBlur={handleNameBlur}
          onKeyDown={blurOnEnter}
        />
      </TableCell>
      <TableCell className={styles.fieldCell}>
        <CodebookSelect
          id={`kurz-${id}-lokalita`}
          labelText={t('KurzLokalitaOf', { name })}
          emptyText={t('NoSelection')}
          hideLabel
          size="sm"
          readOnly={!isEditable}
          options={options.lokality}
          value={kurz.lokalitaID}
          onChange={(lokalitaId) => handleChange({ lokalitaID: lokalitaId })}
        />
      </TableCell>
      <TableCell className={styles.fieldCell}>
        <CodebookSelect
          id={`kurz-${id}-technika`}
          labelText={t('KurzTechnikaOf', { name })}
          emptyText={t('NoSelection')}
          hideLabel
          size="sm"
          readOnly={!isEditable}
          options={options.techniky}
          value={kurz.technikaID}
          onChange={(technikaId) => handleChange({ technikaID: technikaId })}
        />
      </TableCell>
      <TableCell className={styles.fieldCell}>
        <CodebookSelect
          id={`kurz-${id}-urychlovac`}
          labelText={t('KurzUrychlovacOf', { name })}
          emptyText={t('NoSelection')}
          hideLabel
          size="sm"
          readOnly={!isEditable}
          options={options.urychlovace}
          value={kurz.urychlovacID}
          onChange={(urychlovacId) =>
            handleChange({ urychlovacID: urychlovacId })
          }
        />
      </TableCell>
      <TableCell>
        <Checkbox
          id={`kurz-${id}-naplanovano`}
          labelText={t('KurzNaplanovanoOf', { name })}
          hideLabel
          readOnly={!isEditable}
          checked={kurz.naplanovano}
          onChange={(_event, { checked }) =>
            handleChange({ naplanovano: checked })
          }
        />
      </TableCell>
      <TableCell>
        <Checkbox
          id={`kurz-${id}-overeno`}
          labelText={t('KurzOverenoOf', { name })}
          hideLabel
          readOnly={!isEditable}
          checked={kurz.overeno}
          disabled={!canBeVerified}
          onChange={(_event, { checked }) => handleChange({ overeno: checked })}
        />
      </TableCell>
      <TableCell>
        <div className={styles.note}>
          <span className={styles.noteText} title={kurz.note}>
            {kurz.note ?? t('NoValue')}
          </span>
          <IconButton
            kind="ghost"
            size="sm"
            label={t('EditKurzNote', { name })}
            disabled={!isEditable}
            onClick={onEditNote}
          >
            <Edit />
          </IconButton>
        </div>
      </TableCell>
      <TableCell>
        <IconButton
          kind="ghost"
          size="sm"
          align="left"
          label={t('ArchiveKurz', { name })}
          disabled={isArchiveDisabled}
          onClick={onArchive}
        >
          <Archive />
        </IconButton>
      </TableCell>
    </TableRow>
  );
};

function blurOnEnter(event: React.KeyboardEvent<HTMLInputElement>): void {
  if (event.key === ENTER_KEY) {
    event.currentTarget.blur();
  }
}
