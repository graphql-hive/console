const saved = `directive @auth(role: Role!) on FIELD_DEFINITION
directive @cost(value: Int!) on FIELD_DEFINITION

scalar DateTime
scalar Money

enum Role {
  ADMIN
  CUSTOMER
}`;

/** The text each drawn state of the Base schema page opens on. */
export const baseSchemaSdl = {
  saved,
  unsaved: saved.replace('scalar Money', 'scalar Money\nscalar URL'),
  syntaxError: saved.replace('scalar Money', 'scalar Money\nscalar'),
  unknownType: saved
    .replace('scalar Money', 'scalar Money\nscalar URL')
    .replace('@auth(role: Role!)', '@auth(role: Roles!)'),
};

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const baseSchema = {
  overline: 'Schema',
  title: 'Base schema',
  lede: 'SDL that is merged into your published schema before it is checked and validated.',
  editor: { editor: 'Base schema' },
  save: 'Save',
  reset: 'Reset',
  status: {
    saved: 'All changes saved',
    unsaved: 'Unsaved changes',
    errors: (n: number) => `Fix ${count(n, 'error')} to save`,
    warnings: (n: number) => `${count(n, 'warning')}. You can still save.`,
    // Figma draws no save in progress.
    saving: 'Saving…',
  },
  viewOnly:
    'You can see the base schema but not change it. Ask someone who can modify this target’s settings.',
  notes: [
    {
      title: 'What belongs here',
      body: 'Directives, scalars and types that every service or your gateway expects, but that nobody publishes.',
      link: { children: 'Schema extensions', href: 'https://example.com/docs/schema-extensions' },
    },
    {
      title: 'When it takes effect',
      body: 'From the next check and the next publish. Versions already published stay as they are.',
    },
  ],
  // Figma draws none of these.
  done: 'Base schema saved',
  failedSave: 'The base schema couldn’t be saved. Try again.',
  failed: 'The base schema couldn’t be loaded. Nothing was changed.',
  retry: 'Retry',
};
