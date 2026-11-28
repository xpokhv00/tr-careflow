import { act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockDownloadSerieExport } from '../test/mocks/exports';
import { renderHookWithProviders } from '../test/renderWithProviders';
import { useDownloadSerieExport } from './exports';

describe('exports', () => {
  describe('useDownloadSerieExport', () => {
    it.each(['csv', 'xlsx'] as const)(
      'should download the %s export as a file',
      async (format) => {
        const { result } = renderHookWithProviders(
          () => useDownloadSerieExport(),
          {
            mocks: [
              mockDownloadSerieExport({ format, content: 'RC;Pacient;Serie' }),
            ],
          }
        );

        const blob = await act(() => result.current.mutateAsync(format));

        expect(blob).toBeInstanceOf(Blob);
        expect(blob.size).toBe('RC;Pacient;Serie'.length);
      }
    );

    it('should fail when the export cannot be created', async () => {
      const { result } = renderHookWithProviders(
        () => useDownloadSerieExport(),
        { mocks: [mockDownloadSerieExport({ format: 'csv', status: 500 })] }
      );

      await expect(
        act(() => result.current.mutateAsync('csv'))
      ).rejects.toThrow('Request failed with status code 500');
    });
  });
});
