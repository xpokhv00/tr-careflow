import { Select, SelectItem } from '@carbon/react';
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
    <Select
      id={STAV_SELECT_ID}
      labelText={t('FilterStav')}
      value={value}
      onChange={(event) =>
        onChange(
          options.find((option) => option.value === event.target.value)
            ?.value ?? value
        )
      }
    >
      {options.map((option) => (
        <SelectItem
          key={option.value}
          value={option.value}
          text={option.text}
        />
      ))}
    </Select>
  );
};
