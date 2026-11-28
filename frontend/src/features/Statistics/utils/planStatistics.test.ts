import { describe, expect, it } from 'vitest';
import type { PlanStatRow } from '../../../api/statistics';
import { toPlanTableRows } from './planStatistics';

describe('planStatistics', () => {
  describe('toPlanTableRows', () => {
    const novak: PlanStatRow = {
      jmeno: 'Novák Jan',
      technikyCounts: { VMAT: 3 },
      nevyplneno: 1,
      celkem: 4,
    };
    const mala: PlanStatRow = {
      jmeno: 'Malá Jana',
      technikyCounts: { VMAT: 2 },
      nevyplneno: 0,
      celkem: 2,
    };
    const total: PlanStatRow = {
      jmeno: 'Celkem',
      technikyCounts: { VMAT: 5 },
      nevyplneno: 1,
      celkem: 6,
    };

    it('should end the rows of several workers with the total of the period', () => {
      expect(toPlanTableRows({ rows: [novak, mala], total })).toEqual([
        { ...novak, id: '0', isTotal: false },
        { ...mala, id: '1', isTotal: false },
        { ...total, id: 'total', isTotal: true },
      ]);
    });

    it('should not repeat a single worker as a total', () => {
      expect(toPlanTableRows({ rows: [novak], total })).toEqual([
        { ...novak, id: '0', isTotal: false },
      ]);
    });

    it('should have no total when the API sends none', () => {
      expect(toPlanTableRows({ rows: [novak, mala] })).toEqual([
        { ...novak, id: '0', isTotal: false },
        { ...mala, id: '1', isTotal: false },
      ]);
    });

    it('should tell workers with the same name apart', () => {
      expect(
        toPlanTableRows({ rows: [novak, novak] }).map(({ id }) => id)
      ).toEqual(['0', '1']);
    });

    it('should have no rows without workers', () => {
      expect(toPlanTableRows({ rows: [], total })).toEqual([]);
    });
  });
});
