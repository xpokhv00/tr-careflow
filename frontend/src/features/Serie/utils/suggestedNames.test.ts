import { describe, expect, it } from 'vitest';
import { getNextKurzName, getNextSerieName } from './suggestedNames';

describe('suggestedNames', () => {
  describe('getNextSerieName', () => {
    it('should suggest C1 for the first series of a patient', () => {
      expect(getNextSerieName([])).toBe('C1');
    });

    it('should continue after the highest numbered series', () => {
      expect(
        getNextSerieName([{ name: 'C1' }, { name: 'C3' }, { name: 'C2' }])
      ).toBe('C4');
    });

    it('should ignore series that are not numbered', () => {
      expect(
        getNextSerieName([{ name: 'C1' }, { name: 'Paliativní' }])
      ).toBe('C2');
    });
  });

  describe('getNextKurzName', () => {
    it('should suggest the first course of the series', () => {
      expect(getNextKurzName('C2', [])).toBe('C2.1');
    });

    it('should continue after the highest numbered course of the series', () => {
      expect(
        getNextKurzName('C2', [
          { name: 'C2.1' },
          { name: 'C2.2' },
          { name: 'Nový kurz' },
        ])
      ).toBe('C2.3');
    });

    it('should ignore the spaces around the name of the series', () => {
      expect(getNextKurzName(' C2 ', [{ name: 'C2.4' }])).toBe('C2.5');
    });
  });
});
