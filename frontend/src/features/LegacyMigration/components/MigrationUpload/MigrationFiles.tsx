import declineIcon from '@ui5/webcomponents-icons/dist/decline.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { FileUploader } from '@ui5/webcomponents-react/FileUploader';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { Text } from '@ui5/webcomponents-react/Text';
import { useState } from 'react';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { SPACE } from '../../../../shared/utils/space';
import { ACCEPTED_FILE_EXTENSIONS } from '../../utils/migrationFiles';
import styles from './MigrationUpload.module.css';

const ACCEPTED_FILES = ACCEPTED_FILE_EXTENSIONS.join(',');
const FILE_LIST_ID = 'legacy-migration-files';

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
  // FileUploader keeps showing its last selection and ignores the same file
  // chosen twice in a row. The chosen files are listed below it, so every
  // selection gets a fresh, empty uploader.
  const [selectionCount, setSelectionCount] = useState(0);

  return (
    <FlexBox direction="Column" gap={SPACE.tiny}>
      <FileUploader
        key={selectionCount}
        className={styles.uploader}
        accessibleName={t('UploadDropLabel')}
        placeholder={t('UploadDropLabel')}
        accept={ACCEPTED_FILES}
        multiple
        disabled={isDisabled}
        onChange={({ detail }) => {
          const added = [...(detail.files ?? [])];
          if (added.length > 0) {
            onAddFiles(added);
            setSelectionCount((count) => count + 1);
          }
        }}
      />
      {files.length > 0 && (
        <FlexBox direction="Column">
          <Label id={FILE_LIST_ID}>{t('SelectedFiles')}</Label>
          <ul className={styles.files} aria-labelledby={FILE_LIST_ID}>
            {files.map((file) => (
              <li key={file.name} className={styles.file}>
                <Text>{file.name}</Text>
                <Button
                  design="Transparent"
                  icon={declineIcon}
                  tooltip={t('RemoveFileNamed', { name: file.name })}
                  accessibleName={t('RemoveFileNamed', { name: file.name })}
                  disabled={isDisabled}
                  onClick={() => onRemoveFile(file)}
                />
              </li>
            ))}
          </ul>
        </FlexBox>
      )}
    </FlexBox>
  );
};
