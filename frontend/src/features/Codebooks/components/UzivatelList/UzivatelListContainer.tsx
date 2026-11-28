import { useAllUzivatele } from '../../../../api/codebooks';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import styles from './UzivatelList.module.css';
import { UzivatelTable } from './UzivatelTable';

export const UzivatelListContainer: React.FC = () => {
  const { t } = useCodebooksTranslation();
  const uzivatele = useAllUzivatele();

  if (uzivatele.isError) {
    return (
      <div className={styles.message}>
        <ErrorNotification title={t('CodebookLoadingFailed')} />
      </div>
    );
  }
  if (!uzivatele.data) {
    return <LoadingIndicator />;
  }

  return <UzivatelTable uzivatele={uzivatele.data} />;
};
