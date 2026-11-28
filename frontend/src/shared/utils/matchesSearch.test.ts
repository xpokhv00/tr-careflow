import { describe, expect, it } from 'vitest';
import { matchesSearch } from './matchesSearch';

describe('matchesSearch', () => {
  it.each([
    ['Černá Eva', 'čer'],
    ['Černá Eva', 'cerna'],
    ['Černá Eva', 'EVA'],
    ['Černá Eva', ' eva '],
    ['Černá Eva', ''],
  ])('should find "%s" when searching for "%s"', (text, search) => {
    expect(matchesSearch(text, search)).toBe(true);
  });

  it('should not find a text that does not contain the search', () => {
    expect(matchesSearch('Černá Eva', 'Svoboda')).toBe(false);
  });
});
