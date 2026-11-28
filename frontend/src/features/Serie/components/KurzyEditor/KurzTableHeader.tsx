import { TableHeaderCell } from '@ui5/webcomponents-react/TableHeaderCell';
import { TableHeaderRow } from '@ui5/webcomponents-react/TableHeaderRow';
import { useSerieTranslation } from '../../../../i18n/hooks';

const HEADER_ROW_SLOT = 'headerRow';
const FIELD_MIN_WIDTH = '5.5rem';
const TEXT_MIN_WIDTH = '5rem';
const PLANNED_WIDTH = '6.5rem';
const VERIFIED_WIDTH = '5rem';
const ACTION_WIDTH = '3.5rem';

export const KurzTableHeader: React.FC = () => {
  const { t } = useSerieTranslation();

  return (
    <TableHeaderRow slot={HEADER_ROW_SLOT}>
      <TableHeaderCell minWidth={TEXT_MIN_WIDTH}>
        {t('KurzColumnName')}
      </TableHeaderCell>
      <TableHeaderCell minWidth={FIELD_MIN_WIDTH}>
        {t('KurzColumnLokalita')}
      </TableHeaderCell>
      <TableHeaderCell minWidth={FIELD_MIN_WIDTH}>
        {t('KurzColumnTechnika')}
      </TableHeaderCell>
      <TableHeaderCell minWidth={FIELD_MIN_WIDTH}>
        {t('KurzColumnUrychlovac')}
      </TableHeaderCell>
      <TableHeaderCell width={PLANNED_WIDTH} horizontalAlign="Center">
        {t('KurzColumnNaplanovano')}
      </TableHeaderCell>
      <TableHeaderCell width={VERIFIED_WIDTH} horizontalAlign="Center">
        {t('KurzColumnOvereno')}
      </TableHeaderCell>
      <TableHeaderCell minWidth={TEXT_MIN_WIDTH}>
        {t('KurzColumnNote')}
      </TableHeaderCell>
      <TableHeaderCell width={ACTION_WIDTH} horizontalAlign="Center">
        {t('KurzColumnActions')}
      </TableHeaderCell>
    </TableHeaderRow>
  );
};
