# Patched dependencies

Each file here is applied by pnpm at install time (`pnpm.patchedDependencies` in `package.json`).
Every key is pinned to an exact version and `ignorePatchFailures: false` is set in
`pnpm-workspace.yaml`, so bumping a patched package fails the install until the patch is re-cut.
That is deliberate: a patch keyed by name only is skipped silently when it stops applying.

Last full audit: 2026-10-01. Keep this list in sync when a patch is added, re-cut or removed.

## `@apollo__federation@0.38.1.patch`

Apollo Federation v1 composition, used by the schema service for projects that have not moved to
native composition. The patch moves fields whose type only exists as an `extend type` into an
extension node so composition does not throw, and de-duplicates repeated errors (#1407).

It also treats a missing `fields` or `values` list on a type extension as empty. The package
supports graphql 15 and 16 only and runs on graphql 17 here, whose parser leaves those lists
`undefined` where 16 returned `[]`. Upstream then left its loop over the subgraph's definitions, so
everything declared after a root type without fields, or after an extension without a body, was
missing from the composed schema while composition still succeeded.

Two more hunks cover graphql 17 API changes. The supergraph printer reads default values from
`default` (17 keeps the SDL literal there and leaves `defaultValue` undefined) and only falls back
to `defaultValue` on 16; without it every argument, input field and directive argument default was
missing from the supergraph. `errorWithCode` builds its `GraphQLError` with the options object,
because 17 dropped the positional constructor and the error code and locations were lost. Other
`new GraphQLError(message, nodes)` calls in the validation rules still lose their locations on 17;
we only read the message, so they are left alone.

`parseFieldSet` rejects empty selection sets in `@key`, `@requires` and `@provides` field sets.
graphql 17.1 accepts `{}` (graphql-js#4852), so `fields: ""` became an internal exception instead of
a composition error, and a nested empty selection such as `fields: "id b { }"` composed and was
written into the supergraph, which graphql 16 based gateways cannot parse. The new error uses the
`Invalid FieldSet provided:` prefix that the schema service reports as a composition error.

Retire when Federation v1 support is dropped. The package is frozen at 0.38.1 upstream.

## `@slonik__pg-driver@48.19.0.patch`

Returns the last result instead of throwing when one query string holds several statements. Roughly
60 of the 130 migrations bundle statements this way. Upstream refused a configuration flag for it
(gajus/slonik#769).

Kept on purpose. The hunk is one line and has needed one re-cut since the slonik 46 upgrade (#7897).
The only way to retire it is rewriting those 60 migrations, which costs more than the patch ever
will.

## `@whatwg-node__fetch@0.12.1.patch`

Re-adds the `crypto` export, as `globalThis.crypto`, to every entry point (node, global and ESM
ponyfills, the `createFetch()` result, and the typings). 0.12.0 removed it, but the
`@whatwg-node/fetch` override in `package.json` moves every consumer to 0.12.x, and several still
read it: `@graphql-tools/executor-http`, `@envelop/response-cache`, `@graphql-hive/gateway-runtime`,
`@graphql-mesh/transport-http-callback`, `@graphql-mesh/hmac-upstream-signature` (through
`fetchAPI.crypto`), plus our own `@graphql-hive/core` and one migration. Without it, ESM consumers
fail to load (`Named export 'crypto' not found`) and CJS consumers throw on first use.

Retire once nothing in the tree reads `crypto` from `@whatwg-node/fetch` or from a `fetchAPI`. Check
with `grep -rE "\bcrypto\b" node_modules/.pnpm/*/node_modules/<pkg>` for each package that depends
on fetch.

## `eslint-plugin-import@2.31.0.patch` and `eslint-plugin-react@7.37.4.patch`

ESLint itself is removed from the tree by the `eslint: "-"` override in `package.json`: nothing runs
it, oxlint only loads these plugins as `jsPlugins`. Both plugins require ESLint while loading, so
oxlint fails with `Cannot find module 'eslint'` without these patches.

- `eslint-plugin-import`: moves `require('eslint')` in `lib/exportMap/visitor.js` into
  `makeSourceCode`. Only the export map needs it, and none of the rules we enable use the export
  map.
- `eslint-plugin-react`: `lib/util/message.js` read `eslint/package.json` to check for ESLint
  > = 4.15 before using `messageId`. Every linter we run supports `messageId`, so it now always uses
  > it.

Re-cut on every bump of either plugin. If a newly enabled rule needs ESLint at runtime, lint fails
with the same error: drop the override instead.

## `got@14.4.7.patch`

Copies `types` out of `exports` into a top-level `types` field. The services' tsconfig uses
`moduleResolution: node`, which ignores `exports`, so without the patch got is untyped. got 15 and
16 keep `types` inside `exports`.

Retire by moving the services to `moduleResolution: bundler`, which reads `exports` and fits how
tsup bundles them. Until then re-cut on every got bump.

## `mjml-core@5.4.1.patch`

Removes the requires of `htmlnano`, `cssnano-preset-lite` (`lib/index.js`) and `js-beautify`
(`lib/helpers/formatHtml.js`); the `minify` and `beautify` options now throw instead. We render
emails with neither, so the `mjml-core@5.4.1>…: "-"` overrides in `package.json` drop those packages
and their postcss/svgo/posthtml trees (about 55 packages) from the install. The requires are removed
rather than made lazy because the services bundle `mjml-core` with esbuild, which resolves every
`require()` at build time, including the ones in `api` and `commerce` that import
`@hive/workflows/tasks/*`.

`@hive/workflows` depends on `mjml-core`, `mjml-preset-core` and `mjml-validator` instead of the
`mjml` package, which only adds `mjml-cli` (glob, chokidar, yargs) for its command line tool;
`lib/emails/components.ts` does the component registration `mjml` would do.

Re-cut on every mjml bump, and update the version in the overrides with it.

## `oclif@4.24.0.patch`

The CLI build and release tool (`oclif pack`, `upload`, `promote`), not the runtime. Three changes:

1. Drops the git SHA from tarball names and S3 paths, so
   `cli.graphql-hive.com/versions/<v>/hive-v<v>-<platform>-<arch>.tar.gz` and
   `channels/stable/hive-<platform>-<arch>.tar.gz` exist at the paths `install.sh` downloads. oclif
   6 still bakes the SHA in, so this hunk has no upstream replacement.
2. Rewrites the launcher scripts inside the tarball to always run the bundled Node binary.
3. Lets `oclif pack` run without a `package-lock.json` or `npm-shrinkwrap.json`.

Re-cut on every oclif bump; the release workflow depends on 1. Open question from the 2026-10-01
audit: because of 2 the launcher never redirects to the directory `hive update` installs into, so
self-update on tarball installs probably downloads a version that never runs. Unverified.

## `p-cancelable@4.0.1.patch`

A got dependency. Logs instead of throwing when an `onCancel` handler is attached after the promise
settled, a Sentry-noise workaround (#6230).

Retire with got 15 or later, which dropped p-cancelable entirely.
