import { ComboBox, Modal, Stack, TextInput } from '@carbon/react';
import { useState } from 'react';
import type { Pacient } from '../../../../api/pacient';
import type { CreateSerieRequest } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { DateField } from '../../../../shared/components/DateField/DateField';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { translateListBox } from '../../../../shared/utils/carbonTranslations';
import { matchesSearch } from '../../../../shared/utils/matchesSearch';

type SerieCreateModalProps = {
  pacienti: Array<Pacient>;
  isSaving: boolean;
  errorMessages: Array<string> | undefined;
  onSubmit: (request: CreateSerieRequest) => void;
  onClose: () => void;
};

export const SerieCreateModal: React.FC<SerieCreateModalProps> = ({
  pacienti,
  isSaving,
  errorMessages,
  onSubmit,
  onClose,
}) => {
  const { t } = useSerieTranslation();
  const [pacient, setPacient] = useState<Pacient>();
  const [name, setName] = useState('');
  const [ctSimDatum, setCtSimDatum] = useState<string>();

  const handleSubmit = (): void => {
    if (pacient) {
      onSubmit({
        pacientId: pacient.pacientID,
        name: name.trim(),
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
      primaryButtonDisabled={!pacient || name.trim() === ''}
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
          selectedItem={pacient ?? null}
          translateWithId={translateListBox}
          onChange={({ selectedItem }) => setPacient(selectedItem ?? undefined)}
        />
        <TextInput
          id="serie-create-name"
          labelText={t('FieldSerieName')}
          placeholder={t('FieldSerieNamePlaceholder')}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <DateField
          id="serie-create-ct-sim"
          labelText={t('FieldCtSimDatum')}
          value={ctSimDatum}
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
