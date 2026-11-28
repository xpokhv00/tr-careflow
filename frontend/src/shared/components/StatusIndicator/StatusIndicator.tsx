import { ObjectStatus } from '@ui5/webcomponents-react/ObjectStatus';
import type { ObjectStatusPropTypes } from '@ui5/webcomponents-react/ObjectStatus';
import { useCommonTranslation } from '../../../i18n/hooks';

export type StatusKind =
  'succeeded' | 'failed' | 'caution-major' | 'informative' | 'neutral';

type StatusIndicatorProps = {
  kind: StatusKind;
  label: string;
  hideIcon?: boolean;
};

type StatusAppearance = {
  state: ObjectStatusPropTypes['state'];
  announcement: string | undefined;
};

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  kind,
  label,
  hideIcon,
}) => {
  const { t } = useCommonTranslation();

  // Without its own text ObjectStatus announces the state in the words of a
  // form field ("invalid entry"), which does not describe a record.
  const getAppearance = (): StatusAppearance => {
    switch (kind) {
      case 'succeeded':
        return { state: 'Positive', announcement: t('SuccessIconDescription') };
      case 'failed':
        return { state: 'Negative', announcement: t('ErrorIconDescription') };
      case 'caution-major':
        return { state: 'Critical', announcement: t('WarningIconDescription') };
      case 'informative':
        return {
          state: 'Information',
          announcement: t('InformationIconDescription'),
        };
      case 'neutral':
        return { state: 'None', announcement: undefined };
    }
  };
  const { state, announcement } = getAppearance();

  return (
    <ObjectStatus
      state={state}
      showDefaultIcon={kind !== 'neutral' && !hideIcon}
      stateAnnouncementText={announcement}
    >
      {label}
    </ObjectStatus>
  );
};
