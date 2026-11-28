import { useState } from 'react';
import { getApiErrorMessages } from '../../../api/apiError';
import { useZamitnoutImport, useZpracovatImport } from '../../../api/import';
import type {
  ImportZaznam,
  ImportZpracovaniVysledek,
} from '../../../api/import';

export type ImportActionKind = 'zpracovat' | 'zamitnout';

export type ImportActionResult = {
  kind: ImportActionKind;
  zaznamy: Array<ImportZaznam>;
  vysledky: Array<ImportZpracovaniVysledek>;
};

type ImportAction = {
  result: ImportActionResult | undefined;
  pendingKind: ImportActionKind | undefined;
  errorMessages: Array<string> | undefined;
  run: (kind: ImportActionKind, zaznamy: Array<ImportZaznam>) => void;
  closeResult: () => void;
};

export function useImportAction(): ImportAction {
  const [result, setResult] = useState<ImportActionResult>();
  const zpracovat = useZpracovatImport();
  const zamitnout = useZamitnoutImport();
  const failed = [zpracovat, zamitnout].find((mutation) => mutation.isError);

  return {
    result,
    pendingKind: getPendingKind(zpracovat.isPending, zamitnout.isPending),
    errorMessages: failed ? getApiErrorMessages(failed.error) : undefined,
    run: (kind, zaznamy) => {
      if (zaznamy.length === 0 || zpracovat.isPending || zamitnout.isPending) {
        return;
      }
      zpracovat.reset();
      zamitnout.reset();
      const mutation = kind === 'zpracovat' ? zpracovat : zamitnout;
      mutation.mutate(
        zaznamy.map(({ importZaznamID }) => importZaznamID),
        { onSuccess: (vysledky) => setResult({ kind, zaznamy, vysledky }) }
      );
    },
    closeResult: () => setResult(undefined),
  };
}

function getPendingKind(
  isConfirming: boolean,
  isRejecting: boolean
): ImportActionKind | undefined {
  if (isConfirming) {
    return 'zpracovat';
  }
  return isRejecting ? 'zamitnout' : undefined;
}
