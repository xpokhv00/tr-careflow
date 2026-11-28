import acceptIcon from '@ui5/webcomponents-icons/dist/accept.js';
import declineIcon from '@ui5/webcomponents-icons/dist/decline.js';
import refreshIcon from '@ui5/webcomponents-icons/dist/refresh.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { useImportTranslation } from '../../../../i18n/hooks';
import { SPACE } from '../../../../shared/utils/space';
import type { ImportActionKind } from '../../hooks/useImportAction';

type PendingImportsActionsProps = {
  selectedCount: number;
  pendingAction: ImportActionKind | undefined;
  onConfirm: () => void;
  onReject: () => void;
  onRefresh: () => void;
};

export const PendingImportsActions: React.FC<PendingImportsActionsProps> = ({
  selectedCount,
  pendingAction,
  onConfirm,
  onReject,
  onRefresh,
}) => {
  const { t } = useImportTranslation();
  const isDisabled = selectedCount === 0 || pendingAction !== undefined;

  return (
    <FlexBox
      alignItems="Center"
      wrap="Wrap"
      gap={SPACE.tiny}
      role="group"
      aria-label={t('PendingActions')}
    >
      <Button
        design="Emphasized"
        icon={acceptIcon}
        disabled={isDisabled}
        onClick={onConfirm}
      >
        {pendingAction === 'zpracovat'
          ? t('Processing')
          : t('ConfirmSelected', { count: selectedCount })}
      </Button>
      <Button
        design="Negative"
        icon={declineIcon}
        disabled={isDisabled}
        onClick={onReject}
      >
        {pendingAction === 'zamitnout' ? t('Processing') : t('RejectSelected')}
      </Button>
      <Button design="Transparent" icon={refreshIcon} onClick={onRefresh}>
        {t('Refresh')}
      </Button>
    </FlexBox>
  );
};
