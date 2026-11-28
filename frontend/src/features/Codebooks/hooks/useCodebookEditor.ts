import { useState } from 'react';
import type { CodebookEntry } from '../utils/codebookEntry';

type EditorTarget = {
  entry: CodebookEntry | undefined;
};

export type CodebookEditor = {
  isOpen: boolean;
  entry: CodebookEntry | undefined;
  create: () => void;
  edit: (entry: CodebookEntry) => void;
  close: () => void;
};

export function useCodebookEditor(onOpen: () => void): CodebookEditor {
  const [target, setTarget] = useState<EditorTarget>();

  const open = (entry: CodebookEntry | undefined): void => {
    onOpen();
    setTarget({ entry });
  };

  return {
    isOpen: target !== undefined,
    entry: target?.entry,
    create: () => open(undefined),
    edit: open,
    close: () => setTarget(undefined),
  };
}
