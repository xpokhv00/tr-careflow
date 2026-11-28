import { describe, expect, it } from 'vitest';
import {
  localizeImportDavkaStav,
  localizeImportDavkaTyp,
  localizeImportPreview,
  localizeImportStav,
} from './localizeImport';

describe('localizeImport', () => {
  describe('localizeImportStav', () => {
    it.each([
      ['Prijato', 'Čeká na potvrzení'],
      ['Zpracovano', 'Zpracováno'],
      ['Duplicita', 'Duplicita'],
      ['Zamitnuto', 'Zamítnuto'],
      ['Chyba', 'Chyba'],
      ['NotFound', 'Nenalezeno'],
    ] as const)('should name the record state "%s" "%s"', (stav, label) => {
      expect(localizeImportStav(stav)).toBe(label);
    });
  });

  describe('localizeImportDavkaStav', () => {
    it.each([
      ['Prijato', 'Přijato'],
      ['CastecneChyba', 'Částečně s chybou'],
      ['Chyba', 'Chyba'],
    ] as const)('should name the batch state "%s" "%s"', (stav, label) => {
      expect(localizeImportDavkaStav(stav)).toBe(label);
    });
  });

  describe('localizeImportDavkaTyp', () => {
    it.each([
      ['API', 'API'],
      ['CSV', 'CSV'],
    ] as const)('should name the batch type "%s" "%s"', (typ, label) => {
      expect(localizeImportDavkaTyp(typ)).toBe(label);
    });
  });

  describe('localizeImportPreview', () => {
    it.each([
      [false, false, false, 'Nový pacient + série C2'],
      [true, false, false, 'Existující pacient, nová série C2'],
      [true, true, false, 'Existující série C2, nový kurz C2.1'],
      [true, true, true, 'Bez změny – série C2 už existuje'],
    ])(
      'should describe confirming course C2.1 of an existing patient (%s) with an existing series (%s) and course (%s) as "%s"',
      (pacientExistuje, serieExistuje, kurzExistuje, label) => {
        expect(
          localizeImportPreview({
            courseId: 'C2.1',
            pacientExistuje,
            serieExistuje,
            kurzExistuje,
          })
        ).toBe(label);
      }
    );
  });
});
