import { Tag } from '@carbon/react';
import type { ImportDavkaStav } from '../../../../api/import';
import { localizeImportDavkaStav } from '../../utils/localizeImport';

type ImportDavkaStavTagProps = {
  stav: ImportDavkaStav;
};

export const ImportDavkaStavTag: React.FC<ImportDavkaStavTagProps> = ({
  stav,
}) => (
  <Tag type={getDavkaStavTagType(stav)}>{localizeImportDavkaStav(stav)}</Tag>
);

function getDavkaStavTagType(
  stav: ImportDavkaStav
): 'green' | 'purple' | 'red' {
  switch (stav) {
    case 'Prijato':
      return 'green';
    case 'CastecneChyba':
      return 'purple';
    case 'Chyba':
      return 'red';
  }
}
