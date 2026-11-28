import { describe, expect, it } from 'vitest';
import {
  localizeEntities,
  localizeIssueCode,
  localizeIssueEntity,
  localizeIssueSeverity,
  localizeMigrationSource,
  localizeMigrationStatus,
  localizeSourceFormat,
} from './localizeLegacyMigration';

describe('localizeLegacyMigration', () => {
  describe('localizeMigrationStatus', () => {
    it.each([
      ['Completed', 'Dokončeno'],
      ['CompletedWithIssues', 'Dokončeno s problémy'],
      ['Failed', 'Selhalo'],
    ] as const)('should name the status "%s" "%s"', (status, label) => {
      expect(localizeMigrationStatus(status)).toBe(label);
    });
  });

  describe('localizeIssueSeverity', () => {
    it.each([
      ['Error', 'Chyba'],
      ['Warning', 'Varování'],
    ] as const)('should name the severity "%s" "%s"', (severity, label) => {
      expect(localizeIssueSeverity(severity)).toBe(label);
    });
  });

  describe('localizeIssueCode', () => {
    it.each([
      ['InvalidBirthNumber', 'Neplatné rodné číslo'],
      ['MissingRequiredValue', 'Chybí povinný údaj'],
      ['MissingReference', 'Chybějící odkaz'],
      ['OrphanedRecord', 'Chybí nadřazený záznam'],
      ['NameMismatch', 'Rozdílné jméno pacienta'],
      ['ValueTruncated', 'Zkrácený text'],
      ['KeptExistingValues', 'Ponechány hodnoty z RT-CareFlow'],
      ['DuplicateLegacyId', 'Duplicitní původní ID'],
      ['InvalidValue', 'Neplatná hodnota'],
      ['UnknownTable', 'Neznámá tabulka'],
    ] as const)('should name the issue "%s" "%s"', (code, label) => {
      expect(localizeIssueCode(code)).toBe(label);
    });
  });

  describe('localizeEntities', () => {
    it.each([
      ['Urychlovac', 'Urychlovače'],
      ['Technika', 'Techniky'],
      ['Lokalita', 'Lokality'],
      ['Uzivatel', 'Uživatelé'],
      ['Pacient', 'Pacienti'],
      ['Serie', 'Série'],
      ['Kurz', 'Kurzy'],
    ] as const)('should name the records of "%s" "%s"', (entity, label) => {
      expect(localizeEntities(entity)).toBe(label);
    });
  });

  describe('localizeIssueEntity', () => {
    it.each([
      ['Urychlovac', 'Urychlovač'],
      ['Technika', 'Technika'],
      ['Lokalita', 'Lokalita'],
      ['Uzivatel', 'Uživatel'],
      ['Pacient', 'Pacient'],
      ['Serie', 'Série'],
      ['Kurz', 'Kurz'],
    ])('should name a record of "%s" "%s"', (entity, label) => {
      expect(localizeIssueEntity(entity)).toBe(label);
    });

    it('should present anything else as the name of a source table', () => {
      expect(localizeIssueEntity('TBL_Neznama')).toBe('Tabulka TBL_Neznama');
    });
  });

  describe('localizeMigrationSource', () => {
    it.each([
      ['Upload', 'Nahrání souborů'],
      ['Startup', 'Start aplikace'],
    ] as const)('should name the source "%s" "%s"', (source, label) => {
      expect(localizeMigrationSource(source)).toBe(label);
    });
  });

  describe('localizeSourceFormat', () => {
    it.each([
      ['AccessDatabase', 'Databáze Access'],
      ['SqlScripts', 'Skripty SQL'],
    ] as const)('should name the format "%s" "%s"', (format, label) => {
      expect(localizeSourceFormat(format)).toBe(label);
    });
  });
});
