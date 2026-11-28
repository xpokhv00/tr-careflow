import { useMutation } from '@tanstack/react-query';
import type { UseMutationResult } from '@tanstack/react-query';
import { apiClient, getData } from './client';

export type SerieExportFormat = 'csv' | 'xlsx';

export function useDownloadSerieExport(): UseMutationResult<
  Blob,
  Error,
  SerieExportFormat
> {
  return useMutation({
    mutationFn: (format: SerieExportFormat) =>
      apiClient
        .get<Blob>(`/export/serie/${format}`, { responseType: 'blob' })
        .then(getData),
  });
}
