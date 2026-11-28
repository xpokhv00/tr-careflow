import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetLegacyMigrationRuns,
  mockLegacyMigrationRun,
  mockStartLegacyMigration,
} from '../test/mocks/legacyMigration';
import { renderHookWithProviders } from '../test/renderWithProviders';
import {
  useLegacyMigrationRuns,
  useStartLegacyMigration,
} from './legacyMigration';

describe('legacyMigration', () => {
  describe('useLegacyMigrationRuns', () => {
    it('should return the history of migration runs', async () => {
      const runs = [
        mockLegacyMigrationRun({ legacyMigrationRunID: 2, status: 'Failed' }),
        mockLegacyMigrationRun({ legacyMigrationRunID: 1 }),
      ];

      const { result } = renderHookWithProviders(
        () => useLegacyMigrationRuns(),
        { mocks: [mockGetLegacyMigrationRuns({ result: runs })] }
      );

      await waitFor(() => expect(result.current.data).toEqual(runs));
    });
  });

  describe('useStartLegacyMigration', () => {
    it('should upload every file in the "files" field of a multipart request', async () => {
      const onRequest = vi.fn();
      const { result } = renderHookWithProviders(
        () => useStartLegacyMigration(),
        { mocks: [mockStartLegacyMigration({ onRequest })] }
      );

      await act(() =>
        result.current.mutateAsync({
          files: [
            new File(['CREATE TABLE Pacient'], 'schema.sql'),
            new File(['INSERT INTO Pacient'], 'data.sql'),
          ],
          dryRun: false,
        })
      );

      expect(onRequest).toHaveBeenCalledWith({
        query: { dryRun: 'false' },
        body: [
          {
            name: 'files',
            fileName: 'schema.sql',
            content: 'CREATE TABLE Pacient',
          },
          {
            name: 'files',
            fileName: 'data.sql',
            content: 'INSERT INTO Pacient',
          },
        ],
      });
    });

    describe('when the run is a dry run', () => {
      it('should return the report without reloading the history', async () => {
        const report = mockLegacyMigrationRun({
          legacyMigrationRunID: undefined,
          dryRun: true,
          status: 'CompletedWithIssues',
        });
        const onRequest = vi.fn();
        const { result } = renderHookWithProviders(
          () => ({
            runs: useLegacyMigrationRuns(),
            start: useStartLegacyMigration(),
          }),
          {
            mocks: [
              mockGetLegacyMigrationRuns({ result: [] }),
              mockStartLegacyMigration({ result: report, onRequest }),
            ],
          }
        );
        await waitFor(() => expect(result.current.runs.isSuccess).toBe(true));

        const response = await act(() =>
          result.current.start.mutateAsync({
            files: [new File(['data'], 'radioterapie.accdb')],
            dryRun: true,
          })
        );

        expect(response).toEqual(report);
        expect(onRequest).toHaveBeenCalledWith({
          query: { dryRun: 'true' },
          body: [
            { name: 'files', fileName: 'radioterapie.accdb', content: 'data' },
          ],
        });
        expect(result.current.runs.data).toEqual([]);
      });
    });

    describe('when the run saves data', () => {
      it('should reload the history of runs', async () => {
        const run = mockLegacyMigrationRun({ legacyMigrationRunID: 3 });
        const { result } = renderHookWithProviders(
          () => ({
            runs: useLegacyMigrationRuns(),
            start: useStartLegacyMigration(),
          }),
          {
            mocks: [
              mockGetLegacyMigrationRuns({ result: [] }),
              mockStartLegacyMigration({ result: run }),
              mockGetLegacyMigrationRuns({ result: [run] }),
            ],
          }
        );
        await waitFor(() => expect(result.current.runs.isSuccess).toBe(true));

        await act(() =>
          result.current.start.mutateAsync({
            files: [new File(['data'], 'radioterapie.accdb')],
            dryRun: false,
          })
        );

        await waitFor(() => expect(result.current.runs.data).toEqual([run]));
      });
    });

    describe('when the API rejects the files', () => {
      it('should fail with the API error', async () => {
        const { result } = renderHookWithProviders(
          () => useStartLegacyMigration(),
          {
            mocks: [
              mockStartLegacyMigration({
                status: 400,
                errorBody: { error: 'Nepodporovaný formát souboru' },
              }),
            ],
          }
        );

        await expect(
          act(() =>
            result.current.mutateAsync({
              files: [new File(['x'], 'notes.pdf')],
              dryRun: true,
            })
          )
        ).rejects.toThrow('Request failed with status code 400');
      });
    });
  });
});
