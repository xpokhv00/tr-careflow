import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useImportList } from '../../../../api/import';
import type { ImportStav } from '../../../../api/import';
import { getSerieDetailPath } from '../../../../routes';
import { ImportHistory } from './ImportHistory';

export const ImportHistoryContainer: React.FC = () => {
  const navigate = useNavigate();
  const [stav, setStav] = useState<ImportStav>();
  const history = useImportList(stav);

  return (
    <ImportHistory
      stav={stav}
      result={history.data}
      hasLoadError={history.isError}
      onStavChange={setStav}
      onOpenSerie={(serieId) => void navigate(getSerieDetailPath(serieId))}
    />
  );
};
