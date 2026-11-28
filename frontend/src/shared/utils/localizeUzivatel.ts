import { tCommon } from '../../i18n/tFunctions';

type UzivatelWithRole = {
  fullName: string;
  role: string;
};

export function localizeUzivatelWithRole({
  fullName,
  role,
}: UzivatelWithRole): string {
  const labels: Record<string, string> = {
    Fyzik: tCommon('UzivatelFyzik', { fullName }),
    Lekar: tCommon('UzivatelLekar', { fullName }),
  };
  return labels[role] ?? fullName;
}
