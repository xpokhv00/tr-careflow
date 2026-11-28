import { MessageStrip } from '@ui5/webcomponents-react/MessageStrip';

type ErrorNotificationProps = {
  title: string;
  messages?: Array<string>;
};

export const ErrorNotification: React.FC<ErrorNotificationProps> = ({
  title,
  messages = [],
}) => (
  <div role="alert">
    <MessageStrip design="Negative" hideCloseButton>
      {messages.length === 0 ? (
        title
      ) : (
        <>
          <strong>{title}</strong> <span>{messages.join(' ')}</span>
        </>
      )}
    </MessageStrip>
  </div>
);
