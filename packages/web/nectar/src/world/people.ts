import type { Person } from './types';

const person = (key: string, fullName: string): Person => ({
  key,
  fullName,
  displayName: fullName,
  email: `${key}@example.com`,
});

/** Everyone in the world. An organization's members point here by `key`. */
export const people: readonly Person[] = [
  person('sam', 'Sam Rivera'),
  person('nadia', 'Nadia Okafor'),
  person('mira', 'Mira Patel'),
  person('kai', 'Kai Lindqvist'),
  person('lena', 'Lena Moreau'),
  person('alex', 'Alex Chen'),
  person('tomas', 'Tomas Novak'),
  person('kim', 'Kim Larsen'),
];
