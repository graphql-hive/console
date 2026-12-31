import type { Person, Provisioned } from './types';

const person = (key: string, fullName: string): Person => ({
  key,
  fullName,
  displayName: fullName,
  email: `${key}@example.com`,
});

// Northwind's people have its addresses, and its identity provider keeps most of their accounts.
const northwinder = (
  key: string,
  fullName: string,
  provisioned?: Omit<Provisioned, 'by'>,
): Person => ({
  ...person(key, fullName),
  email: `${key}@northwind.example`,
  provisioned: provisioned && { by: 'northwind', ...provisioned },
});

const given = ['Maximiliana', 'Bartholomew', 'Wilhelmina', 'Oluwaseun', 'Anastasia', 'Thaddeus'];
const family = [
  'Featherstonehaugh-Cholmondeley',
  'Papadimitriou',
  'van der Westhuizen',
  'Ng',
  'Oyelaran-Oyeyinka',
  'Wolfeschlegelsteinhausen',
  'Li',
  'de la Fuente y Hernandez',
];

/** The stress organization's members: names as long, and as short, as names get. */
export const stressPeople: readonly Person[] = Array.from({ length: 48 }, (_, index) =>
  person(`stress-${index + 1}`, `${given[index % given.length]} ${family[index % family.length]}`),
);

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
  northwinder('ines', 'Ines Carvalho'),
  northwinder('rafael', 'Rafael Dominguez', { externalId: '00u1f3rafael' }),
  northwinder('yuki', 'Yuki Tanabe', { externalId: '00u1f3yuki' }),
  northwinder('omar', 'Omar Haddad', { externalId: '00u1f4omar' }),
  northwinder('greta', 'Greta Lindahl', { externalId: '00u1f5greta' }),
  northwinder('chidi', 'Chidi Eze', { externalId: '00u1f6chidi', pending: true }),
  northwinder('petra', 'Petra Vasile', { externalId: '00u1f7petra', disabled: true }),
  ...stressPeople,
];
