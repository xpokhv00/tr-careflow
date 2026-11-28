import { useState } from 'react';
import { getApiErrorMessages } from '../../../../api/apiError';
import { useStartLegacyMigration } from '../../../../api/legacyMigration';
import { mergeFiles } from '../../utils/migrationFiles';
import { MigrationConfirmModal } from './MigrationConfirmModal';
import { MigrationUpload } from './MigrationUpload';

export const MigrationUploadContainer: React.FC = () => {
  const [files, setFiles] = useState<Array<File>>([]);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const check = useStartLegacyMigration();
  const migrate = useStartLegacyMigration();
  const checkedRun = check.data;

  const changeFiles = (nextFiles: Array<File>): void => {
    setFiles(nextFiles);
    check.reset();
    migrate.reset();
  };

  const handleCheck = (): void => {
    migrate.reset();
    check.mutate({ files, dryRun: true });
  };

  const handleMigrate = (): void => {
    migrate.mutate(
      { files, dryRun: false },
      {
        onSuccess: () => {
          setIsConfirmOpen(false);
          check.reset();
        },
      }
    );
  };

  const closeConfirm = (): void => {
    setIsConfirmOpen(false);
    migrate.reset();
  };

  return (
    <>
      <MigrationUpload
        files={files}
        report={migrate.data ?? checkedRun}
        isChecking={check.isPending}
        canMigrate={checkedRun !== undefined && checkedRun.status !== 'Failed'}
        checkErrorMessages={
          check.isError ? getApiErrorMessages(check.error) : undefined
        }
        onAddFiles={(added) => changeFiles(mergeFiles(files, added))}
        onRemoveFile={(removed) =>
          changeFiles(files.filter((file) => file !== removed))
        }
        onCheck={handleCheck}
        onMigrate={() => setIsConfirmOpen(true)}
      />
      {isConfirmOpen && checkedRun && (
        <MigrationConfirmModal
          checkedRun={checkedRun}
          isMigrating={migrate.isPending}
          errorMessages={
            migrate.isError ? getApiErrorMessages(migrate.error) : undefined
          }
          onConfirm={handleMigrate}
          onCancel={closeConfirm}
        />
      )}
    </>
  );
};
