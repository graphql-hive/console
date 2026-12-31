/**
 * What a resolver may hand on for a type nectar has no world object for: any part of it. Whatever
 * is left out gets a placeholder answer, so a resolver only writes the fields it knows.
 */
export type Parent<T> =
  T extends ReadonlyArray<infer Item>
    ? ReadonlyArray<Parent<Item>>
    : T extends object
      ? { [Key in keyof T]?: Parent<T[Key]> }
      : T;
