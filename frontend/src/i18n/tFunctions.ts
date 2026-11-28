import type { TFunction } from 'i18next';
import { i18n } from './i18n';

export const tCommon: TFunction<'common'> = i18n.getFixedT(null, 'common');

export const tImport: TFunction<'import'> = i18n.getFixedT(null, 'import');

export const tLegacyMigration: TFunction<'legacyMigration'> = i18n.getFixedT(
  null,
  'legacyMigration'
);
