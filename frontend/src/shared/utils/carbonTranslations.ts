import { tCommon } from '../../i18n/tFunctions';

type SortDescriptionArgs = {
  isSortHeader?: boolean;
  sortDirection?: 'NONE' | 'ASC' | 'DESC';
};

export function translateSortDescription(
  _messageId: string,
  args?: SortDescriptionArgs
): string {
  if (!args?.isSortHeader || args.sortDirection === 'NONE') {
    return tCommon('SortAscending');
  }
  return args.sortDirection === 'ASC'
    ? tCommon('SortDescending')
    : tCommon('SortReset');
}

export function translateListBox(messageId: string): string {
  const labels: Record<string, string> = {
    'open.menu': tCommon('ListBoxOpen'),
    'close.menu': tCommon('ListBoxClose'),
    'clear.selection': tCommon('ListBoxClearSelection'),
    'clear.all': tCommon('ListBoxClearSelection'),
  };
  return labels[messageId] ?? '';
}

export function translateProgressStep(messageId: string): string {
  const labels: Record<string, string> = {
    'carbon.progress-step.complete': tCommon('ProgressStepComplete'),
    'carbon.progress-step.incomplete': tCommon('ProgressStepIncomplete'),
    'carbon.progress-step.current': tCommon('ProgressStepCurrent'),
    'carbon.progress-step.invalid': tCommon('ProgressStepInvalid'),
  };
  return labels[messageId] ?? '';
}

export function translateNumberInput(messageId: string): string {
  const labels: Record<string, string> = {
    'increment.number': tCommon('NumberIncrement'),
    'decrement.number': tCommon('NumberDecrement'),
  };
  return labels[messageId] ?? '';
}
