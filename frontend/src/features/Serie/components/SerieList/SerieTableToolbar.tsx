import { Add } from '@carbon/icons-react';
import {
  Button,
  MenuButton,
  MenuItem,
  TableToolbar,
  TableToolbarContent,
  TableToolbarSearch,
} from '@carbon/react';
import type { SerieExportFormat } from '../../../../api/exports';
import { useSerieTranslation } from '../../../../i18n/hooks';

type SerieTableToolbarProps = {
  search: string;
  isExporting: boolean;
  onSearchChange: (search: string) => void;
  onExport: (format: SerieExportFormat) => void;
  onCreate: () => void;
};

export const SerieTableToolbar: React.FC<SerieTableToolbarProps> = ({
  search,
  isExporting,
  onSearchChange,
  onExport,
  onCreate,
}) => {
  const { t } = useSerieTranslation();

  return (
    <TableToolbar aria-label={t('SerieToolbar')}>
      <TableToolbarContent>
        <TableToolbarSearch
          persistent
          value={search}
          labelText={t('SearchLabel')}
          placeholder={t('SearchPlaceholder')}
          closeButtonLabelText={t('ClearSearch')}
          onChange={(_event, value) => onSearchChange(value ?? '')}
          onClear={() => onSearchChange('')}
        />
        <MenuButton
          kind="ghost"
          size="lg"
          menuAlignment="bottom-end"
          label={t('Export')}
          disabled={isExporting}
        >
          <MenuItem label={t('ExportXlsx')} onClick={() => onExport('xlsx')} />
          <MenuItem label={t('ExportCsv')} onClick={() => onExport('csv')} />
        </MenuButton>
        <Button renderIcon={Add} onClick={onCreate}>
          {t('NewSerie')}
        </Button>
      </TableToolbarContent>
    </TableToolbar>
  );
};
