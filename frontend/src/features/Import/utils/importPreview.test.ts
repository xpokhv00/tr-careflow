import { describe, expect, it } from 'vitest';
import { getImportPreview } from './importPreview';

describe('getImportPreview', () => {
  it.each([
    [false, false, false, 'newPacient'],
    [false, true, true, 'newPacient'],
    [true, false, false, 'newSerie'],
    [true, true, false, 'newKurz'],
    [true, true, true, 'existingSerie'],
  ] as const)(
    'should preview a record whose patient exists (%s), series exists (%s) and course exists (%s) as "%s"',
    (pacientExistuje, serieExistuje, kurzExistuje, preview) => {
      expect(
        getImportPreview({ pacientExistuje, serieExistuje, kurzExistuje })
      ).toBe(preview);
    }
  );
});
