import { Add } from '@carbon/icons-react';
import {
  Button,
  TableToolbar,
  TableToolbarContent,
  TableToolbarSearch,
} from '@carbon/react';
import { usePacientTranslation } from '../../../../i18n/hooks';

type PacientTableToolbarProps = {
  search: string;
  onSearchChange: (search: string) => void;
  onCreate: () => void;
};

export const PacientTableToolbar: React.FC<PacientTableToolbarProps> = ({
  search,
  onSearchChange,
  onCreate,
}) => {
  const { t } = usePacientTranslation();

  return (
    <TableToolbar aria-label={t('PacientToolbar')}>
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
        <Button renderIcon={Add} onClick={onCreate}>
          {t('NewPacient')}
        </Button>
      </TableToolbarContent>
    </TableToolbar>
  );
};
