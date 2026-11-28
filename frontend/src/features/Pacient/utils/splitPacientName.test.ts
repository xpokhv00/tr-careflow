import { describe, expect, it } from 'vitest';
import { splitPacientName } from './splitPacientName';

describe('splitPacientName', () => {
  it.each([
    ['Svoboda Petr', { lastName: 'Svoboda', firstName: 'Petr' }],
    ['Al-Ahmad Taťána', { lastName: 'Al-Ahmad', firstName: 'Taťána' }],
    ['Nováková Anna Marie', { lastName: 'Nováková', firstName: 'Anna Marie' }],
    ['  Svoboda   Petr ', { lastName: 'Svoboda', firstName: 'Petr' }],
    ['Svoboda', { lastName: 'Svoboda', firstName: '' }],
    ['', { lastName: '', firstName: '' }],
  ])(
    'should split "%s" into the surname and the first name',
    (fullName, name) => {
      expect(splitPacientName(fullName)).toEqual(name);
    }
  );
});
