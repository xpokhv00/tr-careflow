import { describe, expect, it } from 'vitest';
import { mockTechnika } from '../../../test/mocks/codebooks';
import { mockKurz } from '../../../test/mocks/kurz';
import { requiresVerification, toUpdateKurzRequest } from './kurzRequest';

describe('kurzRequest', () => {
  const techniky = [
    mockTechnika({
      technikaID: 1,
      name: '3D-CRT',
      requiresVerification: false,
    }),
    mockTechnika({ technikaID: 2, name: 'VMAT', requiresVerification: true }),
  ];

  describe('toUpdateKurzRequest', () => {
    it('should send the whole course with the changed value', () => {
      const kurz = mockKurz({
        kurzID: 4,
        name: 'C1.1',
        lokalitaID: 6,
        technikaID: 2,
        urychlovacID: 8,
        naplanovano: false,
        overeno: true,
        note: 'Boost',
      });

      expect(
        toUpdateKurzRequest(kurz, { naplanovano: true }, techniky)
      ).toEqual({
        kurzId: 4,
        name: 'C1.1',
        lokalitaId: 6,
        technikaId: 2,
        urychlovacId: 8,
        naplanovano: true,
        overeno: true,
        note: 'Boost',
      });
    });

    it('should send null for a cleared selection and an empty note', () => {
      const kurz = mockKurz({ lokalitaID: 6, note: 'Boost' });

      expect(
        toUpdateKurzRequest(kurz, { lokalitaID: undefined, note: '' }, techniky)
      ).toMatchObject({ lokalitaId: null, note: null });
    });

    it('should drop the verification when the new technique does not require it', () => {
      const kurz = mockKurz({ technikaID: 2, overeno: true });

      expect(
        toUpdateKurzRequest(kurz, { technikaID: 1 }, techniky)
      ).toMatchObject({ technikaId: 1, overeno: false });
    });

    it('should drop the verification when the technique is cleared', () => {
      const kurz = mockKurz({ technikaID: 2, overeno: true });

      expect(
        toUpdateKurzRequest(kurz, { technikaID: undefined }, techniky)
      ).toMatchObject({ technikaId: null, overeno: false });
    });
  });

  describe('requiresVerification', () => {
    it.each([
      [2, true],
      [1, false],
      [99, false],
      [undefined, false],
    ])('should answer for technique %s with %s', (technikaId, expected) => {
      expect(requiresVerification(technikaId, techniky)).toBe(expected);
    });
  });
});
