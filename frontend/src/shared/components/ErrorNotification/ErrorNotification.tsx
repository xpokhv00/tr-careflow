import { InlineNotification } from '@carbon/react';
import { useCommonTranslation } from '../../../i18n/hooks';

type ErrorNotificationProps = {
  title: string;
  messages?: Array<string>;
};

export const ErrorNotification: React.FC<ErrorNotificationProps> = ({
  title,
  messages = [],
}) => {
  const { t } = useCommonTranslation();

  return (
    <InlineNotification
      kind="error"
      role="alert"
      lowContrast
      hideCloseButton
      title={title}
      subtitle={messages.join(' ')}
      statusIconDescription={t('ErrorIconDescription')}
    />
  );
};
