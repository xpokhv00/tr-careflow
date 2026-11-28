import { ComboBox } from '@ui5/webcomponents-react/ComboBox';
import type { ComboBoxPropTypes } from '@ui5/webcomponents-react/ComboBox';
import { ComboBoxItem } from '@ui5/webcomponents-react/ComboBoxItem';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { useState } from 'react';
import type { Pacient } from '../../../../api/pacient';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { matchesSearch } from '../../../../shared/utils/matchesSearch';

const PACIENT_ID = 'serie-create-pacient';

type PacientComboBoxProps = {
  pacienti: Array<Pacient>;
  selectedPacient: Pacient | undefined;
  isDisabled: boolean;
  onChange: (pacient: Pacient | undefined) => void;
};

export const PacientComboBox: React.FC<PacientComboBoxProps> = ({
  pacienti,
  selectedPacient,
  isDisabled,
  onChange,
}) => {
  const { t } = useSerieTranslation();
  const [search, setSearch] = useState<string>();
  const offeredPacienti =
    search === undefined
      ? pacienti
      : pacienti.filter(({ fullName }) => matchesSearch(fullName, search));

  // Walking through the list with the arrow keys puts the name of the
  // highlighted patient into the field; the list has to stay as it is then.
  const handleInput: ComboBoxPropTypes['onInput'] = ({ target }) => {
    const text = target.value;
    if (offeredPacienti.some(({ fullName }) => fullName === text)) {
      return;
    }
    setSearch(text);
    if (text === '' && selectedPacient) {
      onChange(undefined);
    }
  };

  const handleChange: ComboBoxPropTypes['onChange'] = ({ target }) => {
    const chosenPacient = pacienti.find(
      ({ pacientID: pacientId }) => String(pacientId) === target.selectedValue
    );
    setSearch(undefined);
    if (
      chosenPacient &&
      chosenPacient.pacientID !== selectedPacient?.pacientID
    ) {
      onChange(chosenPacient);
    }
  };

  return (
    <FlexBox direction="Column">
      <Label for={PACIENT_ID} required>
        {t('FieldPacient')}
      </Label>
      <ComboBox
        id={PACIENT_ID}
        placeholder={t('FieldPacientPlaceholder')}
        filter="None"
        noTypeahead
        showClearIcon
        disabled={isDisabled}
        value={search ?? selectedPacient?.fullName ?? ''}
        onInput={handleInput}
        onChange={handleChange}
      >
        {offeredPacienti.map(({ pacientID: pacientId, fullName }) => (
          <ComboBoxItem
            key={pacientId}
            text={fullName}
            value={String(pacientId)}
          />
        ))}
      </ComboBox>
    </FlexBox>
  );
};
