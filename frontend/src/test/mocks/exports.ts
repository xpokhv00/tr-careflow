import type { HttpHandler } from 'msw';
import type { SerieExportFormat } from '../../api/exports';
import { mockEndpoint } from '../mockEndpoint';
import type { MockOptions } from '../mockEndpoint';

type ExportOptions = Omit<MockOptions<never>, 'result'> & {
  format?: SerieExportFormat;
  content?: string;
};

export function mockDownloadSerieExport({
  format = 'csv',
  content = 'RC;Pacient;Serie',
  ...options
}: ExportOptions = {}): HttpHandler {
  return mockEndpoint({
    method: 'get',
    path: `/export/serie/${format}`,
    createResponse: () =>
      new Response(content, {
        status: options.status,
        headers: { 'Content-Type': 'application/octet-stream' },
      }),
    ...options,
  });
}
