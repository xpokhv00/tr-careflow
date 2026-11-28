export const ACCEPTED_FILE_EXTENSIONS = ['.accdb', '.mdb', '.sql', '.txt'];

export function mergeFiles(
  current: Array<File>,
  added: Array<File>
): Array<File> {
  const addedNames = new Set(added.map(({ name }) => name));
  return [...current.filter(({ name }) => !addedNames.has(name)), ...added];
}
