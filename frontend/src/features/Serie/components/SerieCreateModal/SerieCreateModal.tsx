import {
  Button,
  ComboBox,
  InlineNotification,
  Modal,
  Stack,
  TextInput,
} from '@carbon/react';
import { useState } from 'react';
import type { Pacient } from '../../../../api/pacient';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import type { CreateSerieRequest } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { DateField } from '../../../../shared/components/DateField/DateField';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { translateListBox } from '../../../../shared/utils/carbonTranslations';
import { matchesSearch } from '../../../../shared/utils/matchesSearch';
import { PacientEditLockNotification } from '../../../Pacient/components/PacientEditLockNotification/PacientEditLockNotification';

type SerieCreateModalProps = {
  pacienti: Array<Pacient>;
  selectedPacient: Pacient | undefined;
  suggestedName: string | undefined;
  lockFailure: PacientEditLockFailure | undefined;
  hasSuggestionError: boolean;
  isPacientLocked: boolean;
  isPreparing: boolean;
  isSaving: boolean;
  errorMessages: Array<string> | undefined;
  onPacientChange: (pacient: Pacient | undefined) => void;
  onRetryLock: () => void;
  onSubmit: (request: CreateSerieRequest) => void;
  onClose: () => void;
};

export const SerieCreateModal: React.FC<SerieCreateModalProps> = ({
  pacienti,
  selectedPacient,
  suggestedName,
  lockFailure,
  hasSuggestionError,
  isPacientLocked,
  isPreparing,
  isSaving,
  errorMessages,
  onPacientChange,
  onRetryLock,
  onSubmit,
  onClose,
}) => {
  const { t } = useSerieTranslation();
  const [typedName, setTypedName] = useState<string>();
  const [ctSimDatum, setCtSimDatum] = useState<string>();
  const name = (typedName ?? suggestedName ?? '').trim();
  const canSubmit =
    selectedPacient !== undefined &&
    isPacientLocked &&
    !isPreparing &&
    name !== '';

  const handleSubmit = (): void => {
    if (selectedPacient && canSubmit) {
      onSubmit({
        pacientId: selectedPacient.pacientID,
        name,
        ctSimDatum: ctSimDatum ?? null,
      });
    }
  };

  return (
    <Modal
      open
      size="sm"
      modalHeading={t('NewSerie')}
      primaryButtonText={t('Save')}
      primaryButtonDisabled={!canSubmit}
      secondaryButtonText={t('Cancel')}
      closeButtonLabel={t('Close')}
      loadingStatus={isSaving ? 'active' : 'inactive'}
      loadingDescription={t('Saving')}
      onRequestSubmit={handleSubmit}
      onRequestClose={onClose}
    >
      <Stack gap={6}>
        <ComboBox
          id="serie-create-pacient"
          titleText={t('FieldPacient')}
          placeholder={t('FieldPacientPlaceholder')}
          items={pacienti}
          itemToString={(item) => item?.fullName ?? ''}
          shouldFilterItem={({ item, inputValue }) =>
            matchesSearch(item.fullName, inputValue ?? '')
          }
          selectedItem={selectedPacient ?? null}
          disabled={isPreparing || isSaving}
          translateWithId={translateListBox}
          onChange={({ selectedItem }) => {
            setTypedName(undefined);
            onPacientChange(selectedItem ?? undefined);
          }}
        />
        {lockFailure && (
          <Stack gap={3}>
            <PacientEditLockNotification failure={lockFailure} />
            <div>
              <Button
                kind="ghost"
                size="sm"
                disabled={isPreparing}
                onClick={onRetryLock}
              >
                {t('TryAgain')}
              </Button>
            </div>
          </Stack>
        )}
        <TextInput
          id="serie-create-name"
          labelText={t('FieldSerieName')}
          placeholder={
            isPreparing
              ? t('NameSuggestionLoading')
              : t('FieldSerieNamePlaceholder')
          }
          disabled={!isPacientLocked}
          value={typedName ?? suggestedName ?? ''}
          onChange={(event) => setTypedName(event.target.value)}
        />
        {hasSuggestionError && (
          <InlineNotification
            kind="info"
            role="status"
            lowContrast
            hideCloseButton
            title={t('NameSuggestionFailed')}
            statusIconDescription={t('InformationIconDescription')}
          />
        )}
        <DateField
          id="serie-create-ct-sim"
          labelText={t('FieldCtSimDatum')}
          value={ctSimDatum}
          disabled={!isPacientLocked}
          onChange={setCtSimDatum}
        />
        {errorMessages && (
          <ErrorNotification
            title={t('SavingFailed')}
            messages={errorMessages}
          />
        )}
      </Stack>
    </Modal>
  );
};
