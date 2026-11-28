import addIcon from '@ui5/webcomponents-icons/dist/add.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Table } from '@ui5/webcomponents-react/Table';
import { Text } from '@ui5/webcomponents-react/Text';
import { Title } from '@ui5/webcomponents-react/Title';
import type { Technika } from '../../../../api/codebooks';
import type { Kurz } from '../../../../api/kurz';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { SPACE } from '../../../../shared/utils/space';
import { requiresVerification } from '../../utils/kurzRequest';
import type { KurzChanges } from '../../utils/kurzRequest';
import { KurzRow } from './KurzRow';
import type { KurzCodebookOptions } from './KurzRow';
import { KurzTableHeader } from './KurzTableHeader';

type KurzTableProps = {
  kurzy: Array<Kurz>;
  techniky: Array<Technika>;
  options: KurzCodebookOptions;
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
};

export const KurzTable: React.FC<KurzTableProps> = ({
  kurzy,
  techniky,
  options,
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
}) => {
  const { t } = useSerieTranslation();
  const title = t('ActiveKurzyTitle', { count: kurzy.length });

  return (
    <FlexBox direction="Column" gap={SPACE.tiny}>
      <FlexBox
        justifyContent="SpaceBetween"
        alignItems="Center"
        wrap="Wrap"
        gap={SPACE.tiny}
      >
        <Title level="H3" size="H6">
          {title}
        </Title>
        <FlexBox
          wrap="Wrap"
          gap={SPACE.tiny}
          role="group"
          aria-label={t('KurzyToolbar')}
        >
          {isEditing ? (
            <Button disabled={isFinishDisabled} onClick={onFinishEdit}>
              {t('FinishKurzyEdit')}
            </Button>
          ) : (
            <Button disabled={isStartDisabled} onClick={onBeginEdit}>
              {t('EditKurzy')}
            </Button>
          )}
          <Button
            design="Emphasized"
            icon={addIcon}
            disabled={isStartDisabled}
            onClick={onAdd}
          >
            {t('AddKurz')}
          </Button>
        </FlexBox>
      </FlexBox>
      {kurzy.length === 0 ? (
        <Text>{t('NoKurzy')}</Text>
      ) : (
        <Table accessibleName={title}>
          <KurzTableHeader />
          {kurzy.map((kurz) => (
            <KurzRow
              key={kurz.kurzID}
              kurz={kurz}
              options={options}
              canBeVerified={requiresVerification(kurz.technikaID, techniky)}
              isEditable={isEditing}
              isArchiveDisabled={isArchiveDisabled}
              onChange={(changes) => onChange(kurz, changes)}
              onEditNote={() => onEditNote(kurz)}
              onArchive={() => onArchive(kurz)}
            />
          ))}
        </Table>
      )}
    </FlexBox>
  );
};
