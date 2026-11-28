import { describe, expect, it } from 'vitest';
import {
  mockLokalita,
  mockTechnika,
  mockUrychlovac,
} from '../../../test/mocks/codebooks';
import {
  isCodebookFormValid,
  isPlanningDaysValid,
  toCodebookFormValues,
  toLokalitaEntry,
  toSaveEntryRequest,
  toSaveTechnikaRequest,
  toTechnikaEntry,
  toUrychlovacEntry,
} from './codebookEntry';
import type { CodebookFormValues } from './codebookEntry';

const FORM_VALUES: CodebookFormValues = {
  name: 'SBRT',
  note: '',
  aktivni: true,
  planningDays: '',
  requiresVerification: false,
};

describe('codebookEntry', () => {
  describe('toUrychlovacEntry', () => {
    it('should take the identifier, the name, the note and the active flag', () => {
      expect(
        toUrychlovacEntry(
          mockUrychlovac({
            urychlovacID: 4,
            name: 'LU4',
            note: 'TrueBeam',
            aktivni: false,
          })
        )
      ).toEqual({ id: 4, name: 'LU4', note: 'TrueBeam', aktivni: false });
    });
  });

  describe('toLokalitaEntry', () => {
    it('should take the identifier, the name, the note and the active flag', () => {
      expect(
        toLokalitaEntry(
          mockLokalita({ lokalitaID: 8, name: 'Plíce', aktivni: true })
        )
      ).toEqual({ id: 8, name: 'Plíce', note: undefined, aktivni: true });
    });
  });

  describe('toTechnikaEntry', () => {
    it('should also take the planning days and the verification flag', () => {
      expect(
        toTechnikaEntry(
          mockTechnika({
            technikaID: 2,
            name: 'VMAT',
            note: 'RapidArc',
            aktivni: true,
            planningDays: 5,
            requiresVerification: true,
          })
        )
      ).toEqual({
        id: 2,
        name: 'VMAT',
        note: 'RapidArc',
        aktivni: true,
        planningDays: 5,
        requiresVerification: true,
      });
    });
  });

  describe('toCodebookFormValues', () => {
    it('should start a new entry empty and active', () => {
      expect(toCodebookFormValues(undefined)).toEqual({
        name: '',
        note: '',
        aktivni: true,
        planningDays: '',
        requiresVerification: false,
      });
    });

    it('should fill the form with the edited entry', () => {
      expect(
        toCodebookFormValues({
          id: 2,
          name: 'VMAT',
          note: 'RapidArc',
          aktivni: false,
          planningDays: 0,
          requiresVerification: true,
        })
      ).toEqual({
        name: 'VMAT',
        note: 'RapidArc',
        aktivni: false,
        planningDays: '0',
        requiresVerification: true,
      });
    });

    it('should leave the note and the planning days empty when the entry has none', () => {
      expect(
        toCodebookFormValues({
          id: 4,
          name: 'LU4',
          note: undefined,
          aktivni: true,
        })
      ).toEqual({
        name: 'LU4',
        note: '',
        aktivni: true,
        planningDays: '',
        requiresVerification: false,
      });
    });
  });

  describe('isPlanningDaysValid', () => {
    it.each([
      ['', true],
      ['0', true],
      ['14', true],
      ['-1', false],
      ['1.5', false],
      ['abc', false],
    ])(
      'should say whether "%s" is empty or a whole number: %s',
      (days, isValid) => {
        expect(isPlanningDaysValid(days)).toBe(isValid);
      }
    );
  });

  describe('isCodebookFormValid', () => {
    it('should accept a named entry', () => {
      expect(isCodebookFormValid(FORM_VALUES)).toBe(true);
    });

    it.each([[{ name: '' }], [{ name: '   ' }], [{ planningDays: '-2' }]])(
      'should reject an entry with %o',
      (change) => {
        expect(isCodebookFormValid({ ...FORM_VALUES, ...change })).toBe(false);
      }
    );
  });

  describe('toSaveEntryRequest', () => {
    it('should send a new entry without an identifier and without a note', () => {
      expect(
        toSaveEntryRequest({ ...FORM_VALUES, name: ' LU6 ' }, undefined)
      ).toEqual({ id: undefined, name: 'LU6', note: null, aktivni: true });
    });

    it('should send an edited entry with its identifier and note', () => {
      expect(
        toSaveEntryRequest(
          { ...FORM_VALUES, name: 'LU6', note: 'Elekta', aktivni: false },
          6
        )
      ).toEqual({ id: 6, name: 'LU6', note: 'Elekta', aktivni: false });
    });
  });

  describe('toSaveTechnikaRequest', () => {
    it('should add the planning days as a number and the verification flag', () => {
      expect(
        toSaveTechnikaRequest(
          { ...FORM_VALUES, planningDays: '5', requiresVerification: true },
          2
        )
      ).toEqual({
        id: 2,
        name: 'SBRT',
        note: null,
        aktivni: true,
        planningDays: 5,
        requiresVerification: true,
      });
    });

    it('should send no planning days when they were left empty', () => {
      expect(toSaveTechnikaRequest(FORM_VALUES, undefined).planningDays).toBe(
        null
      );
    });
  });
});
