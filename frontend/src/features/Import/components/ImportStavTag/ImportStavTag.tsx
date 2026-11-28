import { Tag } from '@carbon/react';
import type { ImportZpracovaniVysledek } from '../../../../api/import';
import { localizeImportStav } from '../../utils/localizeImport';

type ImportStavTagProps = {
  stav: ImportZpracovaniVysledek['stav'];
};

export const ImportStavTag: React.FC<ImportStavTagProps> = ({ stav }) => (
  <Tag type={getStavTagType(stav)}>{localizeImportStav(stav)}</Tag>
);

function getStavTagType(
  stav: ImportZpracovaniVysledek['stav']
): 'blue' | 'green' | 'purple' | 'gray' | 'red' {
  switch (stav) {
    case 'Prijato':
      return 'blue';
    case 'Zpracovano':
      return 'green';
    case 'Duplicita':
      return 'purple';
    case 'Zamitnuto':
      return 'gray';
    case 'Chyba':
    case 'NotFound':
      return 'red';
  }
}
