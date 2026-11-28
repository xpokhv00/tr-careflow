import navigationDownArrowIcon from '@ui5/webcomponents-icons/dist/navigation-down-arrow.js';
import navigationRightArrowIcon from '@ui5/webcomponents-icons/dist/navigation-right-arrow.js';
import { Button } from '@ui5/webcomponents-react/Button';
import type { SerieListItem } from '../../../../api/serie';
import { usePacientTranslation } from '../../../../i18n/hooks';

type SerieKurzyToggleProps = {
  serie: SerieListItem;
  isExpanded: boolean;
  onToggle: (serie: SerieListItem) => void;
};

export const SerieKurzyToggle: React.FC<SerieKurzyToggleProps> = ({
  serie,
  isExpanded,
  onToggle,
}) => {
  const { t } = usePacientTranslation();
  const { name } = serie;
  const label = isExpanded
    ? t('HideKurzyNamed', { name })
    : t('ShowKurzyNamed', { name });

  return (
    <Button
      design="Transparent"
      icon={isExpanded ? navigationDownArrowIcon : navigationRightArrowIcon}
      tooltip={label}
      accessibleName={label}
      accessibilityAttributes={{ expanded: isExpanded }}
      onClick={() => onToggle(serie)}
    />
  );
};
