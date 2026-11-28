import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveBlob } from './saveBlob';

describe('saveBlob', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should download the blob under the given file name and release its URL', () => {
    const downloads: Array<{ href: string; fileName: string }> = [];
    const createObjectUrl = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:serie-export');
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL');
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      downloads.push({ href: this.href, fileName: this.download });
    });
    const blob = new Blob(['RC;Pacient']);

    saveBlob(blob, 'serie-export-2026-03-09.csv');

    expect(createObjectUrl).toHaveBeenCalledWith(blob);
    expect(downloads).toEqual([
      { href: 'blob:serie-export', fileName: 'serie-export-2026-03-09.csv' },
    ]);
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:serie-export');
  });
});
