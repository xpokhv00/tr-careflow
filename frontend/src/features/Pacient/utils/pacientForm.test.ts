import { describe, expect, it } from 'vitest';
import {
  isPacientFormValid,
  isRodneCisloValid,
  toCreatePacientRequest,
} from './pacientForm';

describe('pacientForm', () => {
  describe('isRodneCisloValid', () => {
    it.each([
      ['8001011234', true],
      ['800101/1234', true],
      [' 800101 / 1234 ', true],
      ['', false],
      ['800101123', false],
      ['80010112345', false],
      ['80010A1234', false],
      ['800101-1234', false],
    ])('should say whether "%s" has 10 digits: %s', (rodneCislo, isValid) => {
      expect(isRodneCisloValid(rodneCislo)).toBe(isValid);
    });
  });

  describe('isPacientFormValid', () => {
    it('should accept a birth number with both names', () => {
      expect(
        isPacientFormValid({
          rodneCislo: '800101/1234',
          lastName: 'Svoboda',
          firstName: 'Petr',
        })
      ).toBe(true);
    });

    it.each([
      [{ rodneCislo: '8001', lastName: 'Svoboda', firstName: 'Petr' }],
      [{ rodneCislo: '8001011234', lastName: '  ', firstName: 'Petr' }],
      [{ rodneCislo: '8001011234', lastName: 'Svoboda', firstName: '' }],
    ])('should reject %o', (values) => {
      expect(isPacientFormValid(values)).toBe(false);
    });
  });

  describe('toCreatePacientRequest', () => {
    it('should send the birth number as 10 digits and trimmed names', () => {
      expect(
        toCreatePacientRequest({
          rodneCislo: '800101/1234',
          lastName: ' Svoboda ',
          firstName: ' Petr',
        })
      ).toEqual({
        rodneCislo: '8001011234',
        lastName: 'Svoboda',
        firstName: 'Petr',
      });
    });
  });
});
