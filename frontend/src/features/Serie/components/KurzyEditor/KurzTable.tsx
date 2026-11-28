import { Add } from '@carbon/icons-react';
import {
  Button,
  Table,
  TableBody,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbar,
  TableToolbarContent,
} from '@carbon/react';
import type { Technika } from '../../../../api/codebooks';
import type { Kurz } from '../../../../api/kurz';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { requiresVerification } from '../../utils/kurzRequest';
import type { KurzChanges } from '../../utils/kurzRequest';
import { KurzRow } from './KurzRow';
import type { KurzCodebookOptions } from './KurzRow';

type KurzTableProps = {
  kurzy: Array<Kurz>;
  techniky: Array<Technika>;
  options: KurzCodebookOptions;
  isAdding: boolean;
  isArchiving: boolean;
  onAdd: () => void;
  onChange: (kurz: Kurz, changes: KurzChanges) => void;
  onEditNote: (kurz: Kurz) => void;
  onArchive: (kurz: Kurz) => void;
};

export const KurzTable: React.FC<KurzTableProps> = ({
  kurzy,
  techniky,
  options,
  isAdding,
  isArchiving,
  onAdd,
  onChange,
  onEditNote,
  onArchive,
}) => {
  const { t } = useSerieTranslation();
  const title = t('ActiveKurzyTitle', { count: kurzy.length });

  return (
    <TableContainer title={title}>
      <TableToolbar aria-label={t('KurzyToolbar')}>
        <TableToolbarContent>
          <Button renderIcon={Add} disabled={isAdding} onClick={onAdd}>
            {t('AddKurz')}
          </Button>
        </TableToolbarContent>
      </TableToolbar>
      {kurzy.length === 0 ? (
        <p>{t('NoKurzy')}</p>
      ) : (
        <Table size="md" aria-label={title}>
          <TableHead>
            <TableRow>
              <TableHeader>{t('KurzColumnName')}</TableHeader>
              <TableHeader>{t('KurzColumnLokalita')}</TableHeader>
              <TableHeader>{t('KurzColumnTechnika')}</TableHeader>
              <TableHeader>{t('KurzColumnUrychlovac')}</TableHeader>
              <TableHeader>{t('KurzColumnNaplanovano')}</TableHeader>
              <TableHeader>{t('KurzColumnOvereno')}</TableHeader>
              <TableHeader>{t('KurzColumnNote')}</TableHeader>
              <TableHeader>{t('KurzColumnActions')}</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {kurzy.map((kurz) => (
              <KurzRow
                key={kurz.kurzID}
                kurz={kurz}
                options={options}
                canBeVerified={requiresVerification(kurz.technikaID, techniky)}
                isArchiving={isArchiving}
                onChange={(changes) => onChange(kurz, changes)}
                onEditNote={() => onEditNote(kurz)}
                onArchive={() => onArchive(kurz)}
              />
            ))}
          </TableBody>
        </Table>
      )}
    </TableContainer>
  );
};
