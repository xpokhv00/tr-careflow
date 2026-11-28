import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Input } from '@ui5/webcomponents-react/Input';
import { Label } from '@ui5/webcomponents-react/Label';
import { MessageStrip } from '@ui5/webcomponents-react/MessageStrip';
import { useState } from 'react';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { FormDialog } from '../../../../shared/components/FormDialog/FormDialog';

const NAME_ID = 'kurz-create-name';

type KurzCreateModalProps = {
  serieName: string;
  suggestedName: string | undefined;
  isSaving: boolean;
  errorMessages: Array<string> | undefined;
  onSubmit: (name: string) => void;
  onClose: () => void;
};

export const KurzCreateModal: React.FC<KurzCreateModalProps> = ({
  serieName,
  suggestedName,
  isSaving,
  errorMessages,
  onSubmit,
  onClose,
}) => {
  const { t } = useSerieTranslation();
  const [name, setName] = useState(suggestedName ?? '');
  const trimmedName = name.trim();

  return (
    <FormDialog
      title={t('NewKurz')}
      subtitle={serieName}
      submitText={t('Save')}
      size="small"
      isSubmitDisabled={trimmedName === ''}
      isSubmitting={isSaving}
      onSubmit={() => onSubmit(trimmedName)}
      onClose={onClose}
    >
      <FlexBox direction="Column">
        <Label for={NAME_ID} required>
          {t('FieldKurzName')}
        </Label>
        <Input
          id={NAME_ID}
          value={name}
          onInput={(event) => setName(event.target.value)}
        />
      </FlexBox>
      {suggestedName === undefined && (
        <div role="status">
          <MessageStrip design="Information" hideCloseButton>
            {t('NameSuggestionFailed')}
          </MessageStrip>
        </div>
      )}
      {errorMessages && (
        <ErrorNotification
          title={t('KurzCreateFailed')}
          messages={errorMessages}
        />
      )}
    </FormDialog>
  );
};
