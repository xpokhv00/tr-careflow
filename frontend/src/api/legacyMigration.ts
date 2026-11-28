import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { apiClient, getData } from './client';
import type { Schemas } from './types';

const RUNS_PATH = '/legacy-migration/runs';
const FILES_FIELD_NAME = 'files';
const LEGACY_MIGRATION_RUNS_KEY = ['legacy-migration', 'runs'] as const;

export type LegacyEntityType = Schemas['LegacyEntityType'];

export type LegacyEntitySummary = Schemas['LegacyEntitySummary'];

export type LegacyIssueCode = Schemas['LegacyIssueCode'];

export type LegacyIssueSeverity = Schemas['LegacyIssueSeverity'];

export type LegacyMigrationIssue = Schemas['LegacyMigrationIssue'];

export type LegacyMigrationSource = Schemas['LegacyMigrationSource'];

export type LegacyMigrationStatus = Schemas['LegacyMigrationStatus'];

export type LegacySourceFormat = Schemas['LegacySourceFormat'];

export type LegacyMigrationRun = Schemas['LegacyMigrationRunDto'];

export type StartLegacyMigrationVariables = {
  files: Array<File>;
  dryRun: boolean;
};

export function useLegacyMigrationRuns(): UseQueryResult<
  Array<LegacyMigrationRun>
> {
  return useQuery({
    queryKey: LEGACY_MIGRATION_RUNS_KEY,
    queryFn: () =>
      apiClient.get<Array<LegacyMigrationRun>>(RUNS_PATH).then(getData),
  });
}

export function useStartLegacyMigration(): UseMutationResult<
  LegacyMigrationRun,
  Error,
  StartLegacyMigrationVariables
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ files, dryRun }: StartLegacyMigrationVariables) =>
      apiClient
        .post<LegacyMigrationRun>(RUNS_PATH, toFormData(files), {
          params: { dryRun },
        })
        .then(getData),
    onSuccess: (run) => {
      if (!run.dryRun) {
        return queryClient.invalidateQueries();
      }
    },
  });
}

function toFormData(files: Array<File>): FormData {
  const formData = new FormData();
  files.forEach((file) => formData.append(FILES_FIELD_NAME, file));
  return formData;
}
