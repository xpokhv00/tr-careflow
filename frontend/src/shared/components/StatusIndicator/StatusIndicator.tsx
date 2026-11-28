import { preview__IconIndicator as IconIndicator } from '@carbon/react';

type StatusIndicatorProps = {
  kind: 'succeeded' | 'failed' | 'caution-major' | 'informative';
  label: string;
};

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  kind,
  label,
}) => <IconIndicator kind={kind} label={label} />;
