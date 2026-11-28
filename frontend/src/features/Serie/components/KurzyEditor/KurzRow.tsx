import deleteIcon from '@ui5/webcomponents-icons/dist/delete.js';
import editIcon from '@ui5/webcomponents-icons/dist/edit.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { CheckBox } from '@ui5/webcomponents-react/CheckBox';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Input } from '@ui5/webcomponents-react/Input';
import { TableCell } from '@ui5/webcomponents-react/TableCell';
import { TableRow } from '@ui5/webcomponents-react/TableRow';
import { Text } from '@ui5/webcomponents-react/Text';
import type { Kurz } from '../../../../api/kurz';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { CodebookSelect } from '../../../../shared/components/CodebookSelect/CodebookSelect';
import { SPACE } from '../../../../shared/utils/space';
import type { KurzChanges } from '../../utils/kurzRequest';
import styles from './KurzyEditor.module.css';

const NOTE_MAX_LINES = 1;

type CodebookOptions = React.ComponentProps<typeof CodebookSelect>['options'];

export type KurzCodebookOptions = {
  lokality: CodebookOptions;
  techniky: CodebookOptions;
  urychlovace: CodebookOptions;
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

  const handleNameChange = (typedName: string): void => {
    const nextName = typedName.trim();
    if (nextName !== '' && nextName !== name) {
      handleChange({ name: nextName });
    }
  };

  return (
    <TableRow rowKey={String(id)}>
      <TableCell>
        <Input
          key={name}
          className={styles.name}
          accessibleName={t('KurzNameOf', { name })}
          readonly={!isEditable}
          value={name}
          onChange={(event) => handleNameChange(event.target.value)}
        />
      </TableCell>
      <TableCell className={styles.field}>
        <CodebookSelect
          id={`kurz-${id}-lokalita`}
          labelText={t('KurzLokalitaOf', { name })}
          emptyText={t('NoSelection')}
          hideLabel
          readOnly={!isEditable}
          options={options.lokality}
          value={kurz.lokalitaID}
          onChange={(lokalitaId) => handleChange({ lokalitaID: lokalitaId })}
        />
      </TableCell>
      <TableCell className={styles.field}>
        <CodebookSelect
          id={`kurz-${id}-technika`}
          labelText={t('KurzTechnikaOf', { name })}
          emptyText={t('NoSelection')}
          hideLabel
          readOnly={!isEditable}
          options={options.techniky}
          value={kurz.technikaID}
          onChange={(technikaId) => handleChange({ technikaID: technikaId })}
        />
      </TableCell>
      <TableCell className={styles.field}>
        <CodebookSelect
          id={`kurz-${id}-urychlovac`}
          labelText={t('KurzUrychlovacOf', { name })}
          emptyText={t('NoSelection')}
          hideLabel
          readOnly={!isEditable}
          options={options.urychlovace}
          value={kurz.urychlovacID}
          onChange={(urychlovacId) =>
            handleChange({ urychlovacID: urychlovacId })
          }
        />
      </TableCell>
      <TableCell horizontalAlign="Center">
        <CheckBox
          accessibleName={t('KurzNaplanovanoOf', { name })}
          readonly={!isEditable}
          checked={kurz.naplanovano}
          onChange={(event) => {
            // The check box has already ticked itself. It is taken back to
            // what the course says, so a change that fails to save is not
            // left on the screen; the saved course ticks it again.
            event.preventDefault();
            handleChange({ naplanovano: event.target.checked });
          }}
        />
      </TableCell>
      <TableCell horizontalAlign="Center">
        <CheckBox
          accessibleName={t('KurzOverenoOf', { name })}
          readonly={!isEditable}
          disabled={!canBeVerified}
          checked={kurz.overeno}
          onChange={(event) => {
            event.preventDefault();
            handleChange({ overeno: event.target.checked });
          }}
        />
      </TableCell>
      <TableCell>
        <FlexBox alignItems="Center" gap={SPACE.tiny}>
          <Text
            className={styles.noteText}
            maxLines={NOTE_MAX_LINES}
            title={kurz.note}
          >
            {kurz.note ?? t('NoValue')}
          </Text>
          <Button
            design="Transparent"
            icon={editIcon}
            tooltip={t('KurzNoteTitle')}
            accessibleName={t('EditKurzNote', { name })}
            disabled={!isEditable}
            onClick={onEditNote}
          />
        </FlexBox>
      </TableCell>
      <TableCell horizontalAlign="Center">
        <Button
          design="Transparent"
          icon={deleteIcon}
          tooltip={t('ArchiveKurz', { name })}
          accessibleName={t('ArchiveKurz', { name })}
          disabled={isArchiveDisabled}
          onClick={onArchive}
        />
      </TableCell>
    </TableRow>
  );
};
