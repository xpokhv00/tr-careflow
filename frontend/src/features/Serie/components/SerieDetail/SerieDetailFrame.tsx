import declineIcon from '@ui5/webcomponents-icons/dist/decline.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { useSerieTranslation } from '../../../../i18n/hooks';
import styles from './SerieDetail.module.css';

type SerieDetailFrameProps = React.PropsWithChildren<{
  onClose: () => void;
}>;

export const SerieDetailFrame: React.FC<SerieDetailFrameProps> = ({
  onClose,
  children,
}) => {
  const { t } = useSerieTranslation();

  return (
    <div className={styles.frame}>
      <FlexBox className={styles.closeBar} justifyContent="End">
        <Button design="Transparent" icon={declineIcon} onClick={onClose}>
          {t('CloseDetail')}
        </Button>
      </FlexBox>
      <div className={styles.body}>{children}</div>
    </div>
  );
};
