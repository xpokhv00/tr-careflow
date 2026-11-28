import { describe, expect, it } from 'vitest';
import { mockImportDavka } from '../../../test/mocks/import';
import { getReloadableDavkaIds } from './importDavky';

describe('getReloadableDavkaIds', () => {
  it.each([
    ['CSV', 'Chyba', [1]],
    ['CSV', 'CastecneChyba', [1]],
    ['CSV', 'Prijato', []],
    ['API', 'Chyba', []],
  ] as const)(
    'should decide for a %s batch in the state "%s" that the reloadable batches are %o',
    (typ, stav, reloadableIds) => {
      const davky = [mockImportDavka({ importDavkaID: 1, typ, stav })];

      expect([...getReloadableDavkaIds(davky)]).toEqual(reloadableIds);
    }
  );

  it('should offer only the newest batch of a file that was read several times', () => {
    const davky = [
      mockImportDavka({
        importDavkaID: 3,
        typ: 'CSV',
        davkaID: 'pacienti.csv',
        stav: 'Chyba',
      }),
      mockImportDavka({
        importDavkaID: 2,
        typ: 'CSV',
        davkaID: 'pacienti.csv',
        stav: 'Chyba',
      }),
      mockImportDavka({
        importDavkaID: 1,
        typ: 'CSV',
        davkaID: 'jine.csv',
        stav: 'CastecneChyba',
      }),
    ];

    expect([...getReloadableDavkaIds(davky)]).toEqual([3, 1]);
  });

  it('should not offer an older failed batch of a file that was read successfully later', () => {
    const davky = [
      mockImportDavka({
        importDavkaID: 2,
        typ: 'CSV',
        davkaID: 'pacienti.csv',
        stav: 'Prijato',
      }),
      mockImportDavka({
        importDavkaID: 1,
        typ: 'CSV',
        davkaID: 'pacienti.csv',
        stav: 'Chyba',
      }),
    ];

    expect([...getReloadableDavkaIds(davky)]).toEqual([]);
  });
});
