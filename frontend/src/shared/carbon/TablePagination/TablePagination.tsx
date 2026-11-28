import { Pagination } from '@carbon/react';
import { useCommonTranslation } from '../../../i18n/hooks';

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

  return (
    <Pagination
      page={page}
      pageSize={pageSize}
      pageSizes={pageSizes}
      totalItems={totalItems}
      itemsPerPageText={t('PaginationItemsPerPage')}
      itemRangeText={(min, max, total) =>
        t('PaginationItemRange', { min, max, count: total })
      }
      pageRangeText={(_current, total) =>
        t('PaginationPageRange', { count: total })
      }
      pageSelectLabelText={() => t('PaginationPageSelectLabel')}
      backwardText={t('PaginationPreviousPage')}
      forwardText={t('PaginationNextPage')}
      onChange={({ page: nextPage, pageSize: nextPageSize }) =>
        onChange({ page: nextPage, pageSize: nextPageSize })
      }
    />
  );
};
