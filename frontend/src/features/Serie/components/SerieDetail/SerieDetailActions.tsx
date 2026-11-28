import editIcon from '@ui5/webcomponents-icons/dist/edit.js';
import refreshIcon from '@ui5/webcomponents-icons/dist/refresh.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Tag } from '@ui5/webcomponents-react/Tag';
import type { SerieDetail } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { SPACE } from '../../../../shared/utils/space';

const COLOR_SCHEME = {
  active: '8',
  archived: '1',
} as const;

type SerieDetailActionsProps = {
  serie: Pick<SerieDetail, 'archivovano'>;
  isEditDisabled: boolean;
  onEdit: () => void;
  onToggleStatus: () => void;
};

export const SerieDetailActions: React.FC<SerieDetailActionsProps> = ({
  serie,
  isEditDisabled,
  onEdit,
  onToggleStatus,
}) => {
  const { t } = useSerieTranslation();

  return (
    <FlexBox alignItems="Center" wrap="Wrap" gap={SPACE.tiny}>
      {serie.archivovano ? (
        <>
          <Tag colorScheme={COLOR_SCHEME.archived} hideStateIcon>
            {t('DetailStatusArchived')}
          </Tag>
          <Button
            icon={refreshIcon}
            disabled={isEditDisabled}
            onClick={onToggleStatus}
          >
            {t('Restore')}
          </Button>
        </>
      ) : (
        <>
          <Tag colorScheme={COLOR_SCHEME.active} hideStateIcon>
            {t('DetailStatusActive')}
          </Tag>
          <Button disabled={isEditDisabled} onClick={onToggleStatus}>
            {t('Archive')}
          </Button>
        </>
      )}
      <Button
        design="Emphasized"
        icon={editIcon}
        disabled={isEditDisabled}
        onClick={onEdit}
      >
        {t('Edit')}
      </Button>
    </FlexBox>
  );
};
