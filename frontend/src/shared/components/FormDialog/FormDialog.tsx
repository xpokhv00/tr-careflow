import { Bar } from '@ui5/webcomponents-react/Bar';
import { Button } from '@ui5/webcomponents-react/Button';
import { Dialog } from '@ui5/webcomponents-react/Dialog';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import classNames from 'classnames';
import { useCommonTranslation } from '../../../i18n/hooks';
import { SPACE } from '../../utils/space';
import styles from './FormDialog.module.css';

type FormDialogSize = 'small' | 'medium' | 'large';

type FormDialogProps = React.PropsWithChildren<{
  title: string;
  subtitle?: string;
  submitText: string;
  size?: FormDialogSize;
  isSubmitDisabled?: boolean;
  isSubmitting: boolean;
  onSubmit: () => void;
  onClose: () => void;
}>;

export const FormDialog: React.FC<FormDialogProps> = ({
  title,
  subtitle,
  submitText,
  size = 'medium',
  isSubmitDisabled = false,
  isSubmitting,
  onSubmit,
  onClose,
  children,
}) => {
  const { t } = useCommonTranslation();

  return (
    <Dialog
      open
      headerText={title}
      footer={
        <Bar
          design="Footer"
          endContent={
            <>
              <Button disabled={isSubmitting} onClick={onClose}>
                {t('Cancel')}
              </Button>
              <Button
                design="Emphasized"
                disabled={isSubmitDisabled || isSubmitting}
                onClick={onSubmit}
              >
                {isSubmitting ? t('Saving') : submitText}
              </Button>
            </>
          }
        />
      }
      onBeforeClose={(event) => {
        if (isSubmitting) {
          event.preventDefault();
        }
      }}
      onClose={onClose}
    >
      <FlexBox
        className={classNames(styles.content, styles[size])}
        direction="Column"
        gap={SPACE.small}
      >
        {subtitle !== undefined && <Label>{subtitle}</Label>}
        {children}
      </FlexBox>
    </Dialog>
  );
};
