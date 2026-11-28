import type {
  LegacyEntityType,
  LegacyIssueCode,
  LegacyIssueSeverity,
  LegacyMigrationSource,
  LegacyMigrationStatus,
  LegacySourceFormat,
} from '../../../api/legacyMigration';
import { tLegacyMigration } from '../../../i18n/tFunctions';

export function localizeMigrationStatus(status: LegacyMigrationStatus): string {
  switch (status) {
    case 'Completed':
      return tLegacyMigration('StatusCompleted');
    case 'CompletedWithIssues':
      return tLegacyMigration('StatusCompletedWithIssues');
    case 'Failed':
      return tLegacyMigration('StatusFailed');
  }
}

export function localizeIssueSeverity(severity: LegacyIssueSeverity): string {
  switch (severity) {
    case 'Error':
      return tLegacyMigration('SeverityError');
    case 'Warning':
      return tLegacyMigration('SeverityWarning');
  }
}

export function localizeIssueCode(code: LegacyIssueCode): string {
  switch (code) {
    case 'InvalidBirthNumber':
      return tLegacyMigration('IssueInvalidBirthNumber');
    case 'MissingRequiredValue':
      return tLegacyMigration('IssueMissingRequiredValue');
    case 'MissingReference':
      return tLegacyMigration('IssueMissingReference');
    case 'OrphanedRecord':
      return tLegacyMigration('IssueOrphanedRecord');
    case 'NameMismatch':
      return tLegacyMigration('IssueNameMismatch');
    case 'ValueTruncated':
      return tLegacyMigration('IssueValueTruncated');
    case 'KeptExistingValues':
      return tLegacyMigration('IssueKeptExistingValues');
    case 'DuplicateLegacyId':
      return tLegacyMigration('IssueDuplicateLegacyId');
    case 'InvalidValue':
      return tLegacyMigration('IssueInvalidValue');
    case 'UnknownTable':
      return tLegacyMigration('IssueUnknownTable');
  }
}

export function localizeEntities(entity: LegacyEntityType): string {
  switch (entity) {
    case 'Urychlovac':
      return tLegacyMigration('EntitiesUrychlovac');
    case 'Technika':
      return tLegacyMigration('EntitiesTechnika');
    case 'Lokalita':
      return tLegacyMigration('EntitiesLokalita');
    case 'Uzivatel':
      return tLegacyMigration('EntitiesUzivatel');
    case 'Pacient':
      return tLegacyMigration('EntitiesPacient');
    case 'Serie':
      return tLegacyMigration('EntitiesSerie');
    case 'Kurz':
      return tLegacyMigration('EntitiesKurz');
  }
}

export function localizeIssueEntity(entity: string): string {
  switch (entity) {
    case 'Urychlovac':
      return tLegacyMigration('EntityUrychlovac');
    case 'Technika':
      return tLegacyMigration('EntityTechnika');
    case 'Lokalita':
      return tLegacyMigration('EntityLokalita');
    case 'Uzivatel':
      return tLegacyMigration('EntityUzivatel');
    case 'Pacient':
      return tLegacyMigration('EntityPacient');
    case 'Serie':
      return tLegacyMigration('EntitySerie');
    case 'Kurz':
      return tLegacyMigration('EntityKurz');
    default:
      return tLegacyMigration('EntitySourceTable', { name: entity });
  }
}

export function localizeMigrationSource(source: LegacyMigrationSource): string {
  switch (source) {
    case 'Upload':
      return tLegacyMigration('SourceUpload');
    case 'Startup':
      return tLegacyMigration('SourceStartup');
  }
}

export function localizeSourceFormat(format: LegacySourceFormat): string {
  switch (format) {
    case 'AccessDatabase':
      return tLegacyMigration('FormatAccessDatabase');
    case 'SqlScripts':
      return tLegacyMigration('FormatSqlScripts');
  }
}
