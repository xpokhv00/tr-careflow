import { describe, expect, it } from 'vitest';
import { mergeFiles } from './migrationFiles';

describe('mergeFiles', () => {
  it('should add new files after the current ones', () => {
    const codebooks = new File(['a'], '01-codebooks.sql');
    const patients = new File(['b'], '02-patients.sql');

    expect(mergeFiles([codebooks], [patients])).toEqual([codebooks, patients]);
  });

  it('should replace a file that is added again under the same name', () => {
    const original = new File(['old'], 'data.sql');
    const other = new File(['x'], 'other.sql');
    const replacement = new File(['new'], 'data.sql');

    expect(mergeFiles([original, other], [replacement])).toEqual([
      other,
      replacement,
    ]);
  });
});
