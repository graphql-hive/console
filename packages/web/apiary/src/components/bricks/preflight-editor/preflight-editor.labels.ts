export type PreflightEditorLabels = {
  /** The switch that turns the script on for every run. */
  enabled: string;
  test: string;
  stop: string;
  /** Before the sharing note, in bold. */
  sharedLead: string;
  /** Who can read the script, given the host's `sharedWith`, and where it runs. */
  shared: (sharedWith: string | undefined) => string;
  /** In the empty editor: what a script can do. */
  placeholder: string;
  /** Under a line that does not parse, when the browser gives no words of its own. */
  syntaxError: string;
  /** Names the editor for assistive technology. */
  editorLabel: string;
};

export const defaultPreflightEditorLabels: PreflightEditorLabels = {
  enabled: 'Run before every operation',
  test: 'Test',
  stop: 'Stop',
  sharedLead: 'Shared script:',
  shared: sharedWith =>
    `${sharedWith ? `everyone with access to ${sharedWith}` : 'everyone who can open Lab here'} can read it, so don’t write secrets in it. It runs in each person’s own browser, never on Hive, and it can send what it reads or asks for to any server, so only run a script you trust.`,
  placeholder: `// Runs before each operation in Lab
// lab.environment.set("token", "...") writes an env variable
// lab.request.headers.set("authorization", "...") sets a header
// await lab.prompt("Email") asks for a value`,
  syntaxError: 'Syntax error',
  editorLabel: 'Preflight script',
};
