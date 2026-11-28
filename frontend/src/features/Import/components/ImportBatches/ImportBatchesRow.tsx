import { Renew } from '@carbon/icons-react';
import { Button, Stack, TableCell, TableRow } from '@carbon/react';
import type { ImportDavka } from '../../../../api/import';
import { useImportTranslation } from '../../../../i18n/hooks';
import { formatServerDateTime } from '../../../../shared/utils/date';
import { localizeImportDavkaTyp } from '../../utils/localizeImport';
import styles from './ImportBatches.module.scss';
import { ImportDavkaStavTag } from './ImportDavkaStavTag';

type ImportBatchesRowProps = {
  davka: ImportDavka;
  canReload: boolean;
  isReloading: boolean;
  onReload: (davka: ImportDavka) => void;
};

export const ImportBatchesRow: React.FC<ImportBatchesRowProps> = ({
  davka,
  canReload,
  isReloading,
  onReload,
}) => {
  const { t } = useImportTranslation();
  const hasDetails =
    davka.chyba !== undefined || davka.souborAkce !== undefined;

  return (
    <TableRow>
      <TableCell className={styles.nowrap}>
        {formatServerDateTime(davka.prijatoDatumCas) ?? t('NoValue')}
      </TableCell>
      <TableCell>{davka.zdroj}</TableCell>
      <TableCell>{localizeImportDavkaTyp(davka.typ)}</TableCell>
      <TableCell className={styles.nowrap}>{davka.davkaID}</TableCell>
      <TableCell>
        <ImportDavkaStavTag stav={davka.stav} />
      </TableCell>
      <TableCell>{davka.pocetZaznamu}</TableCell>
      <TableCell>{davka.pocetNovych}</TableCell>
      <TableCell>{davka.pocetAktualizovanych}</TableCell>
      <TableCell>{davka.pocetIgnorovanych}</TableCell>
      <TableCell>{davka.pocetChyb}</TableCell>
      <TableCell>{davka.pocetCekajicich}</TableCell>
      <TableCell className={styles.details}>
        {hasDetails ? (
          <Stack gap={2}>
            {davka.chyba && <span>{davka.chyba}</span>}
            {davka.souborAkce && <span>{davka.souborAkce}</span>}
          </Stack>
        ) : (
          t('NoValue')
        )}
      </TableCell>
      <TableCell>
        {canReload && (
          <Button
            kind="ghost"
            size="sm"
            renderIcon={Renew}
            disabled={isReloading}
            aria-label={t('ReloadDavkaNamed', { name: davka.davkaID })}
            onClick={() => onReload(davka)}
          >
            {t('ReloadDavka')}
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
};
