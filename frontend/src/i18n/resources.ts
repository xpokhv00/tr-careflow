import auth from './locales/cs/auth.json';
import codebooks from './locales/cs/codebooks.json';
import common from './locales/cs/common.json';
import importRecords from './locales/cs/import.json';
import legacyMigration from './locales/cs/legacyMigration.json';
import luDashboard from './locales/cs/luDashboard.json';
import pacient from './locales/cs/pacient.json';
import serie from './locales/cs/serie.json';
import statistics from './locales/cs/statistics.json';

export const RESOURCES = {
  cs: {
    common,
    auth,
    serie,
    pacient,
    codebooks,
    statistics,
    luDashboard,
    import: importRecords,
    legacyMigration,
  },
} as const;
