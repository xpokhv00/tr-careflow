const COURSE_SEPARATOR = '.';

export function getSerieNameFromCourseId(courseId: string): string {
  const separatorIndex = courseId.indexOf(COURSE_SEPARATOR);
  return separatorIndex > 0 ? courseId.slice(0, separatorIndex) : courseId;
}
