import { useTranslation } from 'react-i18next';
import type { UseTranslationResponse } from 'react-i18next';

export const useCommonTranslation = (): UseTranslationResponse<
  'common',
  undefined
> => useTranslation('common');

export const useAuthTranslation = (): UseTranslationResponse<
  'auth',
  undefined
> => useTranslation('auth');

export const useSerieTranslation = (): UseTranslationResponse<
  'serie',
  undefined
> => useTranslation('serie');

export const usePacientTranslation = (): UseTranslationResponse<
  'pacient',
  undefined
> => useTranslation('pacient');

export const useCodebooksTranslation = (): UseTranslationResponse<
  'codebooks',
  undefined
> => useTranslation('codebooks');

export const useStatisticsTranslation = (): UseTranslationResponse<
  'statistics',
  undefined
> => useTranslation('statistics');

export const useLuDashboardTranslation = (): UseTranslationResponse<
  'luDashboard',
  undefined
> => useTranslation('luDashboard');

export const useImportTranslation = (): UseTranslationResponse<
  'import',
  undefined
> => useTranslation('import');

export const useLegacyMigrationTranslation = (): UseTranslationResponse<
  'legacyMigration',
  undefined
> => useTranslation('legacyMigration');
