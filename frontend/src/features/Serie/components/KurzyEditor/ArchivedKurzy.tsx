import { Renew } from '@carbon/icons-react';
import {
  Accordion,
  AccordionItem,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
} from '@carbon/react';
import type { Kurz } from '../../../../api/kurz';
import { useSerieTranslation } from '../../../../i18n/hooks';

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
  const title = t('ArchivedKurzyTitle', { count: kurzy.length });

  return (
    <Accordion>
      <AccordionItem title={title}>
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
              <TableRow key={kurz.kurzID}>
                <TableCell>{kurz.name}</TableCell>
                <TableCell>{kurz.lokalitaName ?? t('NoValue')}</TableCell>
                <TableCell>{kurz.technikaName ?? t('NoValue')}</TableCell>
                <TableCell>{kurz.urychlovacName ?? t('NoValue')}</TableCell>
                <TableCell>
                  <YesNoTag value={kurz.naplanovano} />
                </TableCell>
                <TableCell>
                  <YesNoTag value={kurz.overeno} />
                </TableCell>
                <TableCell>{kurz.note ?? t('NoValue')}</TableCell>
                <TableCell>
                  <IconButton
                    kind="ghost"
                    size="sm"
                    align="left"
                    label={t('RestoreKurz', { name: kurz.name })}
                    disabled={isRestoreDisabled}
                    onClick={() => onRestore(kurz)}
                  >
                    <Renew />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AccordionItem>
    </Accordion>
  );
};

const YesNoTag: React.FC<YesNoTagProps> = ({ value }) => {
  const { t } = useSerieTranslation();

  return value ? (
    <Tag type="green">{t('Yes')}</Tag>
  ) : (
    <Tag type="gray">{t('No')}</Tag>
  );
};
