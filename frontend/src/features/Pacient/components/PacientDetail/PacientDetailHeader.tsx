import { Add, Close } from '@carbon/icons-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Heading,
  Stack,
} from '@carbon/react';
import { Link } from 'react-router';
import type { PacientDetail } from '../../../../api/pacient';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { ROUTE } from '../../../../routes';
import styles from './PacientDetail.module.scss';

type PacientDetailHeaderProps = {
  pacient: PacientDetail;
  isCreateSerieDisabled: boolean;
  onClose: () => void;
  onCreateSerie: () => void;
};

export const PacientDetailHeader: React.FC<PacientDetailHeaderProps> = ({
  pacient,
  isCreateSerieDisabled,
  onClose,
  onCreateSerie,
}) => {
  const { t } = usePacientTranslation();

  return (
    <Stack gap={5}>
      <div className={styles.headerRow}>
        <Breadcrumb noTrailingSlash aria-label={t('BreadcrumbLabel')}>
          <BreadcrumbItem>
            <Link to={ROUTE.pacienti}>{t('PacientListTitle')}</Link>
          </BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>{pacient.fullName}</BreadcrumbItem>
        </Breadcrumb>
        <Button kind="ghost" size="sm" renderIcon={Close} onClick={onClose}>
          {t('CloseDetail')}
        </Button>
      </div>
      <div className={styles.headerRow}>
        <div>
          <Heading>{pacient.fullName}</Heading>
          <p className={styles.subtitle}>
            {t('RodneCisloValue', { rodneCislo: pacient.rodneCislo })}
          </p>
        </div>
        <Button
          size="md"
          renderIcon={Add}
          disabled={isCreateSerieDisabled}
          onClick={onCreateSerie}
        >
          {t('NewSerie')}
        </Button>
      </div>
    </Stack>
  );
};
