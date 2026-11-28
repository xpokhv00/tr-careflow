import { Archive, Close, Edit, Renew } from '@carbon/icons-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Heading,
  Stack,
  Tag,
} from '@carbon/react';
import { Link } from 'react-router';
import type { SerieDetail } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ROUTE } from '../../../../routes';
import styles from './SerieDetail.module.scss';

type SerieDetailHeaderProps = {
  serie: SerieDetail;
  isEditDisabled: boolean;
  onClose: () => void;
  onEdit: () => void;
  onToggleStatus: () => void;
};

export const SerieDetailHeader: React.FC<SerieDetailHeaderProps> = ({
  serie,
  isEditDisabled,
  onClose,
  onEdit,
  onToggleStatus,
}) => {
  const { t } = useSerieTranslation();

  return (
    <Stack gap={5}>
      <div className={styles.headerRow}>
        <Breadcrumb noTrailingSlash aria-label={t('BreadcrumbLabel')}>
          <BreadcrumbItem>
            <Link to={ROUTE.serie}>{t('SerieListTitle')}</Link>
          </BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>{serie.name}</BreadcrumbItem>
        </Breadcrumb>
        <Button kind="ghost" size="sm" renderIcon={Close} onClick={onClose}>
          {t('CloseDetail')}
        </Button>
      </div>
      <div className={styles.headerRow}>
        <div>
          <Heading>{serie.name}</Heading>
          <p className={styles.subtitle}>{serie.pacientFullName}</p>
        </div>
        <div className={styles.actions}>
          {serie.archivovano ? (
            <Tag type="gray">{t('DetailStatusArchived')}</Tag>
          ) : (
            <Tag type="green">{t('DetailStatusActive')}</Tag>
          )}
          {serie.archivovano ? (
            <Button
              kind="tertiary"
              size="md"
              renderIcon={Renew}
              disabled={isEditDisabled}
              onClick={onToggleStatus}
            >
              {t('Restore')}
            </Button>
          ) : (
            <Button
              kind="tertiary"
              size="md"
              renderIcon={Archive}
              disabled={isEditDisabled}
              onClick={onToggleStatus}
            >
              {t('Archive')}
            </Button>
          )}
          <Button
            size="md"
            renderIcon={Edit}
            disabled={isEditDisabled}
            onClick={onEdit}
          >
            {t('Edit')}
          </Button>
        </div>
      </div>
    </Stack>
  );
};
