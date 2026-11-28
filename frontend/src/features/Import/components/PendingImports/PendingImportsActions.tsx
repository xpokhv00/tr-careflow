import { Checkmark, Close, Renew } from '@carbon/icons-react';
import { Button } from '@carbon/react';
import { useImportTranslation } from '../../../../i18n/hooks';
import type { ImportActionKind } from '../../hooks/useImportAction';
import styles from './PendingImports.module.scss';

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
    <div
      className={styles.actions}
      role="group"
      aria-label={t('PendingActions')}
    >
      <Button renderIcon={Checkmark} disabled={isDisabled} onClick={onConfirm}>
        {pendingAction === 'zpracovat'
          ? t('Processing')
          : t('ConfirmSelected', { count: selectedCount })}
      </Button>
      <Button
        kind="danger--tertiary"
        renderIcon={Close}
        disabled={isDisabled}
        onClick={onReject}
      >
        {pendingAction === 'zamitnout' ? t('Processing') : t('RejectSelected')}
      </Button>
      <Button kind="ghost" renderIcon={Renew} onClick={onRefresh}>
        {t('Refresh')}
      </Button>
    </div>
  );
};
