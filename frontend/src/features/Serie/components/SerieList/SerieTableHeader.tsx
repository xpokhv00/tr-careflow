import addIcon from '@ui5/webcomponents-icons/dist/add.js';
import downloadIcon from '@ui5/webcomponents-icons/dist/download.js';
import excelAttachmentIcon from '@ui5/webcomponents-icons/dist/excel-attachment.js';
import { Button } from '@ui5/webcomponents-react/Button';
import type { SerieExportFormat } from '../../../../api/exports';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { TableToolbar } from '../../../../shared/components/TableToolbar/TableToolbar';
import styles from './SerieList.module.css';

type SerieTableHeaderProps = {
  totalCount: number;
  isExporting: boolean;
  onExport: (format: SerieExportFormat) => void;
  onCreate: () => void;
};

export const SerieTableHeader: React.FC<SerieTableHeaderProps> = ({
  totalCount,
  isExporting,
  onExport,
  onCreate,
}) => {
  const { t } = useSerieTranslation();

  return (
    <div className={styles.tableHeader}>
      <TableToolbar title={t('SerieListTitleWithCount', { total: totalCount })}>
        <Button design="Emphasized" icon={addIcon} onClick={onCreate}>
          {t('NewSerie')}
        </Button>
        <Button
          icon={excelAttachmentIcon}
          disabled={isExporting}
          onClick={() => onExport('xlsx')}
        >
          {t('ExportXlsx')}
        </Button>
        <Button
          icon={downloadIcon}
          disabled={isExporting}
          onClick={() => onExport('csv')}
        >
          {t('ExportCsv')}
        </Button>
      </TableToolbar>
    </div>
  );
};
