import { describe, expect, it } from 'vitest';
import {
  getSelectedDayPatients,
  hasScheduledPatients,
  hasSelectedDayPatients,
} from './machineLoad';

describe('machineLoad', () => {
  describe('getSelectedDayPatients', () => {
    it('should add the treated patients to the remaining ones', () => {
      expect(
        getSelectedDayPatients({ completedPatients: 18, remainingPatients: 12 })
      ).toBe(30);
    });
  });

  describe('hasSelectedDayPatients', () => {
    it.each([
      [0, 0, false],
      [1, 0, true],
      [0, 1, true],
    ])(
      'should say for %i treated and %i remaining patients: %s',
      (completedPatients, remainingPatients, expected) => {
        expect(
          hasSelectedDayPatients([
            { completedPatients: 0, remainingPatients: 0 },
            { completedPatients, remainingPatients },
          ])
        ).toBe(expected);
      }
    );

    it('should be false without machines', () => {
      expect(hasSelectedDayPatients([])).toBe(false);
    });
  });

  describe('hasScheduledPatients', () => {
    it('should be true when a machine has a patient on any of the days', () => {
      expect(
        hasScheduledPatients([
          { days: [{ date: '2026-11-09', patientCount: 0 }] },
          {
            days: [
              { date: '2026-11-09', patientCount: 0 },
              { date: '2026-11-10', patientCount: 3 },
            ],
          },
        ])
      ).toBe(true);
    });

    it('should be false when no machine has a patient on any day', () => {
      expect(
        hasScheduledPatients([
          { days: [{ date: '2026-11-09', patientCount: 0 }] },
          { days: [{ date: '2026-11-10', patientCount: 0 }] },
        ])
      ).toBe(false);
    });
  });
});
