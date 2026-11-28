import type { ImportDavkaStav } from '../../../../api/import';
import { StatusIndicator } from '../../../../shared/components/StatusIndicator/StatusIndicator';
import type { StatusKind } from '../../../../shared/components/StatusIndicator/StatusIndicator';
import { localizeImportDavkaStav } from '../../utils/localizeImport';

type ImportDavkaStavStatusProps = {
  stav: ImportDavkaStav;
};

export const ImportDavkaStavStatus: React.FC<ImportDavkaStavStatusProps> = ({
  stav,
}) => (
  <StatusIndicator
    kind={getStatusKind(stav)}
    label={localizeImportDavkaStav(stav)}
  />
);

function getStatusKind(stav: ImportDavkaStav): StatusKind {
  switch (stav) {
    case 'Prijato':
      return 'succeeded';
    case 'CastecneChyba':
      return 'caution-major';
    case 'Chyba':
      return 'failed';
  }
}
