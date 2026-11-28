import { describe, expect, it } from 'vitest';
import {
  translateListBox,
  translateNumberInput,
  translateProgressStep,
  translateSortDescription,
} from './carbonTranslations';

describe('carbonTranslations', () => {
  describe('translateSortDescription', () => {
    it.each([
      [{ isSortHeader: false }, 'Seřadit vzestupně'],
      [{ isSortHeader: true, sortDirection: 'NONE' }, 'Seřadit vzestupně'],
      [{ isSortHeader: true, sortDirection: 'ASC' }, 'Seřadit sestupně'],
      [{ isSortHeader: true, sortDirection: 'DESC' }, 'Zrušit řazení'],
    ] as const)(
      'should describe the next sort action for %o',
      (sortState, expected) => {
        expect(
          translateSortDescription(
            'carbon.table.header.icon.description',
            sortState
          )
        ).toBe(expected);
      }
    );
  });

  describe('translateListBox', () => {
    it.each([
      ['open.menu', 'Otevřít nabídku'],
      ['close.menu', 'Zavřít nabídku'],
      ['clear.selection', 'Zrušit výběr'],
      ['unknown.id', ''],
    ])('should translate "%s" as "%s"', (messageId, expected) => {
      expect(translateListBox(messageId)).toBe(expected);
    });
  });

  describe('translateProgressStep', () => {
    it.each([
      ['carbon.progress-step.complete', 'Hotovo'],
      ['carbon.progress-step.incomplete', 'Nedokončeno'],
      ['carbon.progress-step.current', 'Aktuální krok'],
      ['carbon.progress-step.invalid', 'Chybí'],
      ['unknown.id', ''],
    ])('should translate "%s" as "%s"', (messageId, expected) => {
      expect(translateProgressStep(messageId)).toBe(expected);
    });
  });

  describe('translateNumberInput', () => {
    it.each([
      ['increment.number', 'Zvýšit hodnotu'],
      ['decrement.number', 'Snížit hodnotu'],
      ['unknown.id', ''],
    ])('should translate "%s" as "%s"', (messageId, expected) => {
      expect(translateNumberInput(messageId)).toBe(expected);
    });
  });
});
