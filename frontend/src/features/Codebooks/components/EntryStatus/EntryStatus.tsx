import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { StatusIndicator } from '../../../../shared/components/StatusIndicator/StatusIndicator';

type EntryStatusProps = {
  isActive: boolean;
};

export const EntryStatus: React.FC<EntryStatusProps> = ({ isActive }) => {
  const { t } = useCodebooksTranslation();

  return isActive ? (
    <StatusIndicator kind="succeeded" label={t('EntryActive')} hideIcon />
  ) : (
    <StatusIndicator kind="neutral" label={t('EntryInactive')} />
  );
};
