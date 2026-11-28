import { BusyIndicator } from '@ui5/webcomponents-react/BusyIndicator';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { useCommonTranslation } from '../../../i18n/hooks';
import styles from './LoadingIndicator.module.css';

type LoadingIndicatorProps = {
  label?: string;
};

export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  label,
}) => {
  const { t } = useCommonTranslation();

  return (
    <FlexBox
      className={styles.indicator}
      justifyContent="Center"
      role="status"
      aria-label={label ?? t('Loading')}
    >
      <BusyIndicator active delay={0} text={label} />
    </FlexBox>
  );
};
