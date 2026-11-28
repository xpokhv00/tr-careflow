import { Tag } from '@ui5/webcomponents-react/Tag';
import type { ImportZaznam } from '../../../../api/import';
import { getImportPreview } from '../../utils/importPreview';
import type { ImportPreview } from '../../utils/importPreview';
import { localizeImportPreview } from '../../utils/localizeImport';

const COLOR_SCHEME = {
  newPacient: '8',
  newSerie: '6',
  newKurz: '5',
  existingSerie: '1',
} as const satisfies Record<ImportPreview, string>;

type ImportPreviewTagProps = {
  zaznam: ImportZaznam;
};

export const ImportPreviewTag: React.FC<ImportPreviewTagProps> = ({
  zaznam,
}) => (
  <Tag colorScheme={COLOR_SCHEME[getImportPreview(zaznam)]} hideStateIcon>
    {localizeImportPreview(zaznam)}
  </Tag>
);
