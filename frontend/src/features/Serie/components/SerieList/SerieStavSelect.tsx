import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { Option } from '@ui5/webcomponents-react/Option';
import { Select } from '@ui5/webcomponents-react/Select';
import { useSerieTranslation } from '../../../../i18n/hooks';
import type { SerieStavFilter } from '../../utils/serieFilters';

const STAV_SELECT_ID = 'serie-filter-stav';

type SerieStavSelectProps = {
  value: SerieStavFilter;
  onChange: (value: SerieStavFilter) => void;
};

export const SerieStavSelect: React.FC<SerieStavSelectProps> = ({
  value,
  onChange,
}) => {
  const { t } = useSerieTranslation();
  const options: Array<{ value: SerieStavFilter; text: string }> = [
    { value: 'active', text: t('FilterStavActive') },
    { value: 'all', text: t('FilterStavAll') },
    { value: 'archived', text: t('FilterStavArchived') },
  ];

  return (
    <FlexBox direction="Column">
      <Label for={STAV_SELECT_ID}>{t('FilterStav')}</Label>
      <Select
        id={STAV_SELECT_ID}
        value={value}
        onChange={({ detail }) =>
          onChange(
            options.find(
              (option) => option.value === detail.selectedOption.value
            )?.value ?? value
          )
        }
      >
        {options.map((option) => (
          <Option key={option.value} value={option.value}>
            {option.text}
          </Option>
        ))}
      </Select>
    </FlexBox>
  );
};
