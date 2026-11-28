import {
  FileUploaderDropContainer,
  FileUploaderItem,
  FormGroup,
  Stack,
} from '@carbon/react';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { ACCEPTED_FILE_EXTENSIONS } from '../../utils/migrationFiles';
import styles from './MigrationUpload.module.scss';

type MigrationFilesProps = {
  files: Array<File>;
  isDisabled: boolean;
  onAddFiles: (files: Array<File>) => void;
  onRemoveFile: (file: File) => void;
};

export const MigrationFiles: React.FC<MigrationFilesProps> = ({
  files,
  isDisabled,
  onAddFiles,
  onRemoveFile,
}) => {
  const { t } = useLegacyMigrationTranslation();

  return (
    <Stack gap={5} className={styles.files}>
      <FileUploaderDropContainer
        multiple
        accept={ACCEPTED_FILE_EXTENSIONS}
        labelText={t('UploadDropLabel')}
        disabled={isDisabled}
        onAddFiles={(_event, { addedFiles }) => onAddFiles(addedFiles)}
      />
      {files.length > 0 && (
        <FormGroup legendText={t('SelectedFiles')}>
          {files.map((file) => (
            <FileUploaderItem
              key={file.name}
              name={file.name}
              status="edit"
              disabled={isDisabled}
              iconDescription={t('RemoveFile')}
              onDelete={() => onRemoveFile(file)}
            />
          ))}
        </FormGroup>
      )}
    </Stack>
  );
};
