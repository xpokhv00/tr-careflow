import { MessageStrip } from '@ui5/webcomponents-react/MessageStrip';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import { usePacientTranslation } from '../../../../i18n/hooks';

type PacientEditLockNotificationProps = {
  failure: PacientEditLockFailure;
};

export const PacientEditLockNotification: React.FC<
  PacientEditLockNotificationProps
> = ({ failure }) => {
  const { t } = usePacientTranslation();

  const localizeFailure = (): string => {
    switch (failure.reason) {
      case 'heldByOther':
        return t('EditLockHeldByOther', { holder: failure.holder });
      case 'expired':
        return t('EditLockExpired');
      case 'busy':
        return t('EditLockBusy');
      case 'unavailable':
        return t('EditLockUnavailable');
    }
  };

  return (
    <div role="alert">
      <MessageStrip design="Critical" hideCloseButton>
        {localizeFailure()}
      </MessageStrip>
    </div>
  );
};
