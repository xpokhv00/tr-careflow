import {
  SkeletonText,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
} from '@carbon/react';
import type { Kurz } from '../../../../api/kurz';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import styles from './PacientDetail.module.scss';

const SKELETON_LINE_COUNT = 2;

type SerieKurzyProps = {
  serieName: string;
  kurzy: Array<Kurz> | undefined;
  hasError: boolean;
};

type YesNoTagProps = {
  value: boolean;
};

export const SerieKurzy: React.FC<SerieKurzyProps> = ({
  serieName,
  kurzy,
  hasError,
}) => {
  const { t } = usePacientTranslation();

  if (hasError) {
    return <ErrorNotification title={t('LoadingFailed')} />;
  }
  if (!kurzy) {
    return (
      <div aria-label={t('Loading')}>
        <SkeletonText paragraph lineCount={SKELETON_LINE_COUNT} />
      </div>
    );
  }
  if (kurzy.length === 0) {
    return <p>{t('NoKurzy')}</p>;
  }

  return (
    <div className={styles.kurzy}>
      <Table size="sm" aria-label={t('SerieKurzyTitle', { name: serieName })}>
        <TableHead>
          <TableRow>
            <TableHeader>{t('KurzColumnName')}</TableHeader>
            <TableHeader>{t('KurzColumnTechnika')}</TableHeader>
            <TableHeader>{t('KurzColumnUrychlovac')}</TableHeader>
            <TableHeader>{t('KurzColumnLokalita')}</TableHeader>
            <TableHeader>{t('KurzColumnNaplanovano')}</TableHeader>
            <TableHeader>{t('KurzColumnOvereno')}</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {kurzy.map((kurz) => (
            <TableRow key={kurz.kurzID}>
              <TableCell>{kurz.name}</TableCell>
              <TableCell>{kurz.technikaName ?? t('NoValue')}</TableCell>
              <TableCell>{kurz.urychlovacName ?? t('NoValue')}</TableCell>
              <TableCell>{kurz.lokalitaName ?? t('NoValue')}</TableCell>
              <TableCell>
                <YesNoTag value={kurz.naplanovano} />
              </TableCell>
              <TableCell>
                <YesNoTag value={kurz.overeno} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

const YesNoTag: React.FC<YesNoTagProps> = ({ value }) => {
  const { t } = usePacientTranslation();

  return value ? (
    <Tag type="green">{t('Yes')}</Tag>
  ) : (
    <Tag type="gray">{t('No')}</Tag>
  );
};
