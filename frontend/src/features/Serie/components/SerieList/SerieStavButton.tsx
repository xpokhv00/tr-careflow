import { Button } from '@ui5/webcomponents-react/Button';
import type { SerieListItem } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';

type SerieStavButtonProps = {
  serie: SerieListItem;
  onToggle: (serie: SerieListItem) => void;
};

export const SerieStavButton: React.FC<SerieStavButtonProps> = ({
  serie,
  onToggle,
}) => {
  const { t } = useSerieTranslation();
  const names = { name: serie.name, pacient: serie.pacientFullName };

  return serie.archivovano ? (
    <Button
      design="Transparent"
      tooltip={t('RestoreSerie')}
      accessibleName={t('SerieStavArchivedAction', names)}
      onClick={() => onToggle(serie)}
    >
      {t('StatusArchived')}
    </Button>
  ) : (
    <Button
      design="Transparent"
      tooltip={t('ArchiveSerie')}
      accessibleName={t('SerieStavActiveAction', names)}
      onClick={() => onToggle(serie)}
    >
      {t('StatusActive')}
    </Button>
  );
};
