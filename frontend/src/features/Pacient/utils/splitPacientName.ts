const NAME_SEPARATOR = /\s+/;

type PacientName = {
  lastName: string;
  firstName: string;
};

export function splitPacientName(fullName: string): PacientName {
  const [lastName = '', ...firstNames] = fullName.trim().split(NAME_SEPARATOR);
  return { lastName, firstName: firstNames.join(' ') };
}
