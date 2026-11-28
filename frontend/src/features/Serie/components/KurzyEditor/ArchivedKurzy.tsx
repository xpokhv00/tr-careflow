import navigationDownArrowIcon from '@ui5/webcomponents-icons/dist/navigation-down-arrow.js';
import navigationRightArrowIcon from '@ui5/webcomponents-icons/dist/navigation-right-arrow.js';
import refreshIcon from '@ui5/webcomponents-icons/dist/refresh.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { Table } from '@ui5/webcomponents-react/Table';
import { TableCell } from '@ui5/webcomponents-react/TableCell';
import { TableRow } from '@ui5/webcomponents-react/TableRow';
import { Tag } from '@ui5/webcomponents-react/Tag';
import { useState } from 'react';
import type { Kurz } from '../../../../api/kurz';
import { useSerieTranslation } from '../../../../i18n/hooks';
import styles from './KurzyEditor.module.css';
import { KurzTableHeader } from './KurzTableHeader';

const COLOR_SCHEME = {
  yes: '8',
  no: '1',
} as const;

type ArchivedKurzyProps = {
  kurzy: Array<Kurz>;
  isRestoreDisabled: boolean;
  onRestore: (kurz: Kurz) => void;
};

type YesNoTagProps = {
  value: boolean;
};

export const ArchivedKurzy: React.FC<ArchivedKurzyProps> = ({
  kurzy,
  isRestoreDisabled,
  onRestore,
}) => {
  const { t } = useSerieTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const title = t('ArchivedKurzyTitle', { count: kurzy.length });

  return (
    <>
      <Button
        className={styles.toggle}
        design="Transparent"
        icon={isExpanded ? navigationDownArrowIcon : navigationRightArrowIcon}
        accessibilityAttributes={{ expanded: isExpanded }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {title}
      </Button>
      {isExpanded && (
        <Table className={styles.archived} accessibleName={title}>
          <KurzTableHeader />
          {kurzy.map((kurz) => (
            <TableRow key={kurz.kurzID} rowKey={String(kurz.kurzID)}>
              <TableCell>{kurz.name}</TableCell>
              <TableCell>{kurz.lokalitaName ?? t('NoValue')}</TableCell>
              <TableCell>{kurz.technikaName ?? t('NoValue')}</TableCell>
              <TableCell>{kurz.urychlovacName ?? t('NoValue')}</TableCell>
              <TableCell horizontalAlign="Center">
                <YesNoTag value={kurz.naplanovano} />
              </TableCell>
              <TableCell horizontalAlign="Center">
                <YesNoTag value={kurz.overeno} />
              </TableCell>
              <TableCell>{kurz.note ?? t('NoValue')}</TableCell>
              <TableCell horizontalAlign="Center">
                <Button
                  design="Transparent"
                  icon={refreshIcon}
                  tooltip={t('RestoreKurz', { name: kurz.name })}
                  accessibleName={t('RestoreKurz', { name: kurz.name })}
                  disabled={isRestoreDisabled}
                  onClick={() => onRestore(kurz)}
                />
              </TableCell>
            </TableRow>
          ))}
        </Table>
      )}
    </>
  );
};

const YesNoTag: React.FC<YesNoTagProps> = ({ value }) => {
  const { t } = useSerieTranslation();

  return value ? (
    <Tag colorScheme={COLOR_SCHEME.yes} hideStateIcon>
      {t('Yes')}
    </Tag>
  ) : (
    <Tag colorScheme={COLOR_SCHEME.no} hideStateIcon>
      {t('No')}
    </Tag>
  );
};
