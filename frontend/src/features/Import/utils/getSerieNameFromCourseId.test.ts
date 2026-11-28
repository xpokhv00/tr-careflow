import { describe, expect, it } from 'vitest';
import { getSerieNameFromCourseId } from './getSerieNameFromCourseId';

describe('getSerieNameFromCourseId', () => {
  it.each([
    ['C2.1', 'C2'],
    ['C2.1.3', 'C2'],
    ['C2', 'C2'],
    ['.1', '.1'],
  ])(
    'should derive the series name of course "%s" as "%s"',
    (courseId, name) => {
      expect(getSerieNameFromCourseId(courseId)).toBe(name);
    }
  );
});
