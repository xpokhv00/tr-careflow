import { describe, expect, it } from 'vitest';
import { parseImportStav } from './importStavy';

describe('parseImportStav', () => {
  it.each(['Prijato', 'Zpracovano', 'Duplicita', 'Zamitnuto', 'Chyba'])(
    'should recognise the state "%s"',
    (stav) => {
      expect(parseImportStav(stav)).toBe(stav);
    }
  );

  it.each(['', 'NotFound', 'prijato'])(
    'should not recognise "%s" as a state',
    (value) => {
      expect(parseImportStav(value)).toBeUndefined();
    }
  );
});
