import type { ImportZpracovaniVysledek } from '../../../../api/import';
import { StatusIndicator } from '../../../../shared/components/StatusIndicator/StatusIndicator';
import type { StatusKind } from '../../../../shared/components/StatusIndicator/StatusIndicator';
import { localizeImportStav } from '../../utils/localizeImport';

type ImportStavStatusProps = {
  stav: ImportZpracovaniVysledek['stav'];
};

export const ImportStavStatus: React.FC<ImportStavStatusProps> = ({ stav }) => (
  <StatusIndicator
    kind={getStatusKind(stav)}
    label={localizeImportStav(stav)}
  />
);

function getStatusKind(stav: ImportZpracovaniVysledek['stav']): StatusKind {
  switch (stav) {
    case 'Prijato':
      return 'informative';
    case 'Zpracovano':
      return 'succeeded';
    case 'Duplicita':
      return 'caution-major';
    case 'Zamitnuto':
      return 'neutral';
    case 'Chyba':
    case 'NotFound':
      return 'failed';
  }
}
