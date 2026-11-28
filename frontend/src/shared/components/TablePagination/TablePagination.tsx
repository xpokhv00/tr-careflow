import navigationLeftArrowIcon from '@ui5/webcomponents-icons/dist/navigation-left-arrow.js';
import navigationRightArrowIcon from '@ui5/webcomponents-icons/dist/navigation-right-arrow.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { Option } from '@ui5/webcomponents-react/Option';
import { Select } from '@ui5/webcomponents-react/Select';
import { Text } from '@ui5/webcomponents-react/Text';
import { useId } from 'react';
import { useCommonTranslation } from '../../../i18n/hooks';
import { SPACE } from '../../utils/space';
import styles from './TablePagination.module.css';

const FIRST_PAGE = 1;
const DEFAULT_PAGE_SIZES = [20, 50, 100];

type PageChange = {
  page: number;
  pageSize: number;
};

type TablePaginationProps = PageChange & {
  totalItems: number;
  pageSizes?: Array<number>;
  onChange: (change: PageChange) => void;
};

export const TablePagination: React.FC<TablePaginationProps> = ({
  page,
  pageSize,
  totalItems,
  pageSizes = DEFAULT_PAGE_SIZES,
  onChange,
}) => {
  const { t } = useCommonTranslation();
  const pageSizeId = useId();
  const pageCount = Math.max(FIRST_PAGE, Math.ceil(totalItems / pageSize));

  return (
    <FlexBox
      className={styles.pagination}
      justifyContent="End"
      alignItems="Center"
      wrap="Wrap"
      gap={SPACE.tiny}
    >
      <Label for={pageSizeId}>{t('PaginationItemsPerPage')}</Label>
      <Select
        id={pageSizeId}
        className={styles.pageSize}
        value={String(pageSize)}
        onChange={({ detail }) =>
          onChange({
            page: FIRST_PAGE,
            pageSize: Number(detail.selectedOption.value),
          })
        }
      >
        {pageSizes.map((size) => (
          <Option key={size} value={String(size)}>
            {size}
          </Option>
        ))}
      </Select>
      <Text>
        {t('PaginationSummary', { page, pageCount, count: totalItems })}
      </Text>
      <Button
        icon={navigationLeftArrowIcon}
        accessibleName={t('PaginationPreviousPage')}
        disabled={page <= FIRST_PAGE}
        onClick={() => onChange({ page: page - 1, pageSize })}
      >
        {t('PaginationPrevious')}
      </Button>
      <Button
        endIcon={navigationRightArrowIcon}
        accessibleName={t('PaginationNextPage')}
        disabled={page >= pageCount}
        onClick={() => onChange({ page: page + 1, pageSize })}
      >
        {t('PaginationNext')}
      </Button>
    </FlexBox>
  );
};
