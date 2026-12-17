const counts = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export const labText = {
  /** A field's requests in the last 30 days, as the note at the end of its row. */
  requests: (total: number) =>
    total > 0 ? `${counts.format(total).toLowerCase()} requests` : 'no requests in 30d',
  preflightViewOnly: 'Your role cannot change the preflight script.',
  // Figma draws no such state for Lab: a stand-in, since a page is never hidden for a permission.
  noAccess: {
    title: 'Lab',
    message:
      'You need the View laboratory permission on this target to open Lab. An organization admin can add it to your role.',
  },
  viewOnly: 'You can run this operation. Your role cannot save changes to it.',
  saveNote: 'Everyone who can open this target sees the collection.',
  preflightSharedWith: 'production',
  preflightScript: `const email = await lab.prompt("Email", "", { placeholder: "user@example.com" });
lab.environment.set("email", email);
console.info("Signed in as", email);
`,
};
