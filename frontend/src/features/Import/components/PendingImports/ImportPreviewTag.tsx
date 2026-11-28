import { Tag } from '@carbon/react';
import type { ImportZaznam } from '../../../../api/import';
import { getImportPreview } from '../../utils/importPreview';
import type { ImportPreview } from '../../utils/importPreview';
import { localizeImportPreview } from '../../utils/localizeImport';

type ImportPreviewTagProps = {
  zaznam: ImportZaznam;
};

export const ImportPreviewTag: React.FC<ImportPreviewTagProps> = ({
  zaznam,
}) => (
  <Tag type={getPreviewTagType(getImportPreview(zaznam))}>
    {localizeImportPreview(zaznam)}
  </Tag>
);

function getPreviewTagType(
  preview: ImportPreview
): 'green' | 'blue' | 'teal' | 'gray' {
  switch (preview) {
    case 'newPacient':
      return 'green';
    case 'newSerie':
      return 'blue';
    case 'newKurz':
      return 'teal';
    case 'existingSerie':
      return 'gray';
  }
}
