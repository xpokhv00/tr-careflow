import { DataTableSkeleton } from '@carbon/react';
import { useAllUzivatele } from '../../../../api/codebooks';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { UzivatelTable } from './UzivatelTable';

const SKELETON_COLUMN_COUNT = 3;

export const UzivatelListContainer: React.FC = () => {
  const { t } = useCodebooksTranslation();
  const uzivatele = useAllUzivatele();

  if (uzivatele.isError) {
    return <ErrorNotification title={t('CodebookLoadingFailed')} />;
  }
  if (!uzivatele.data) {
    return (
      <DataTableSkeleton
        aria-label={t('Loading')}
        columnCount={SKELETON_COLUMN_COUNT}
        showHeader={false}
        showToolbar={false}
      />
    );
  }

  return <UzivatelTable uzivatele={uzivatele.data} />;
};
