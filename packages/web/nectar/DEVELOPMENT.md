# Developing `@graphql-hive/nectar`

Nectar stands in for the GraphQL API, in the browser. It holds the API's real schema and one demo
world, and answers the same queries and mutations the API does, without a network.

It is there for two things:

- **Foundry previews now.** Honeycomb's and Apiary's previews ask nectar for their data, so every
  screen shows the same organizations, projects and numbers.
- **The demo app later.** The redesigned console runs with nectar answering its GraphQL in place of
  the API. What is not GraphQL (sign-in, the payment and connect links, the Lab's mock endpoint) is
  for the console to switch off in the demo.

The console itself uses the real API in development. It does not read nectar.

```
design-tokens  ->  honeycomb-primitives  ->  apiary  ->  honeycomb
                                              |             |
                                              +-- nectar ---+     previews and specs only
```

Nectar has no React and imports none of the packages above. Lint holds both directions.

## Commands

```sh
# from the repo root
pnpm --filter @graphql-hive/nectar typecheck
pnpm exec vitest run packages/web/nectar
```

## Using it

```ts
import { createNectar } from '@graphql-hive/nectar'

const nectar = createNectar()
const { data, errors } = nectar.query(document, variables)
nectar.mutate(document, variables)
const stop = nectar.subscribe(() => {
  /* a mutation ran: ask again */
})
```

`query` and `mutate` answer straight away, not as a promise. Specs, screenshot runs and small
previews use them. `query` refuses a mutation, so a change is never made without subscribers hearing
of it.

`request` takes either kind and answers later, as a server does. Screens and the demo app use it, so
their loading states are real. How long it takes is the `network` option:

| `network`   | `request` answers                                                             |
| ----------- | ----------------------------------------------------------------------------- |
| `instant`   | on the next tick (the default)                                                |
| `realistic` | after a random wait: short for a lookup, longer for a list, longest for usage |
| `slow`      | the same, four times longer                                                   |
| `stalled`   | never, so a screen stays loading                                              |
| `offline`   | with a rejected promise, as a dropped connection does                         |

The waits are picked to feel like a hosted API. They are not measured from one.

`createNectar({ network })` sets it for every request, and
`request(document, variables, { network })` for one, which is how a preview's network control works.

`createNectar({ now })` fixes the clock. Only specs and screenshot runs do that; everywhere else
dates are counted back from the real now.

`createNectar({ viewer })` and `nectar.viewAs(person)` answer as another person, by the key the
world gives them, as if they had signed in: `me`, the organizations listed, the projects shown and
every `viewerCan` field follow. `viewAs` tells subscribers. `nectar.viewers(organizationSlug)` lists
the members an organization names as worth viewing it as (`viewAs` on the organization), one for
each case: the owner, view only, no project, some projects, managed by SCIM.

## What the visitor changed

`createNectar({ store })` keeps the mutations the visitor made and makes them again on the next
visit. `browserStore()` is localStorage; `memoryStore()` is for specs. Nothing is kept without one.

- What is kept is the list of mutations that ran, each with who the session was viewing as. One that
  answered with an error is kept too, since it may have changed something before it failed. A world
  is never written back: on a visit the world is built from what is written in `src/world`, and the
  list is replayed over it in order.
- A mutation that no longer fits (its target is gone, its field was removed) is passed over and the
  rest are still made.
- The list is for the world it was made in. A hash of the written world is kept with it, and a list
  for another world is dropped. So is one whose last change is a week old (`keptDays`) by the real
  clock, whatever `now` the session was given.
- `nectar.reset()` forgets the list and starts from the written world again.
- Ids of things made in a session count up in runs (`nextOf` in `world/ids.ts`) that each nectar
  holds for itself and starts over before a replay, so a thing gets the same id on every visit and
  later changes still find it. Give a new kind of session-made thing its own run, never a
  module-level counter and never its place in a list.
- With `browserStore`, a change made in another tab is heard: the world is built again from the list
  and subscribers are told, so two tabs never overwrite each other. `viewAs` is not kept; a host
  that wants it to outlast a reload keeps it itself.
- A replayed change is dated at the moment of the visit, not when it was first made.

## How an answer is made

1. **The schema** is the API's, written by the root `codegen.mts` into `src/__generated__/`
   (gitignored) together with the resolver types. Do not edit or commit those files. The dev watcher
   and CI write them. Do not run `pnpm graphql:generate` by hand to refresh them: it can overwrite
   hand-written resolver files in the API.
2. **A field with a resolver** in `src/resolvers/` is answered from the world.
3. **Any other field** gets a placeholder of the right type: `0`, `false`, an empty list, or the
   field's own name in brackets, such as `[Project.buildUrl]`. A nullable error is `null`. So every
   valid operation gets an answer, and a missing one is easy to see.

`nectar.placeholders()` lists the fields answered with a placeholder so far, as `Type.field`. Use it
to see what a screen still needs.

`src/nectar.spec.ts` runs every operation today's app sends and fails if one errors. It must keep
passing as resolvers are added. It invents its variables, so it does not show that an answer is
real: many lookups find nothing and many mutations take their error branch.

## What the API does not have yet

The redesign draws things the API cannot answer. Nectar adds them to the schema in
`src/schema/extensions.graphql.ts`, one block per feature, and `src/features.ts` names each feature
as `in-flight`. A block is also the proposal for the backend, so it is written as the API would
write it: the same connections, result shapes and permissions.

- Every field a block adds to a type the API has, `Query` and `Mutation` included, is marked
  `@inFlight(feature: "...")`. Types a block adds need no mark; they are only reached through one.
- `createNectar({ features })` says which in-flight features are on. Every one by default, which is
  what foundry wants. The public demo gives an empty list, and a document that asks for a marked
  field is then refused whole, before anything runs, in the API's words for a field it does not
  know. So an operation the demo sends must not select an in-flight field.
- A marked field must have a written answer; nectar does not start without one.
- When the API ships a feature, delete its block, move nectar's answers onto the API's own fields
  and set the feature to `shipped`. `src/schema/extensions.spec.ts` fails as soon as the API has a
  field or a type a block still adds, since codegen would otherwise merge the two without a word.
- `codegen.mts` adds the extensions to nectar's and honeycomb's outputs only. Nothing else in the
  repo sees them.

## Keeping up with the API

The schema and the resolver types are generated from the API, so a field the API drops or retypes
fails nectar's typecheck. Three specs cover what types cannot:

- `src/nectar.spec.ts` runs every operation today's app sends.
- `src/parity.spec.ts` reads the API's own source and compares the rules nectar copies by hand (the
  permission list, the project slug rules). A rule copied into nectar gets a case there.
- Honeycomb's `src/fixtures/queries/queries.spec.ts` runs every query a preview sends and fails if
  one reads a field nectar only answers with a placeholder.

## The world

`src/world/` is the demo data, written by hand.

- **One object per organization** in `world/orgs/`, nested the way the product is. `world/index.ts`
  lists the organizations and names the viewer.
- **No ids are written.** `createWorld` gives each thing an id made from where it is, so it is the
  same on every load. Things point at each other by name (a member's `person` and `role`), and
  `createWorld` throws on a name that is not there.
- **No dates are written.** A moment is a duration before now (`created: { weeks: 86 }`), turned
  into a date when it is answered.
- **A project's schema, operations and clients** are in `world/schemas/`: the storefront in full
  (five subgraphs), inventory as a monolith, search as two stitched services, and a short generated
  one for every other project. `schemas.spec.ts` composes each the way its project type does and
  checks that every operation is valid against the result.
- **Versions and checks are worked out, not written.** A target has its publishes and checks
  (`history`, `checks`), each as edits to the project's schema. `world/history.ts` walks back from
  the schema as it is now, composes every version with the library the API uses and diffs it with
  the API's own diff, so validity, composition errors and change lists are never typed in. A
  breaking change counts as in use when one of the project's operations touches what it changes.
- **Proposals** are written on a target with their checks and reviews. A review mutation can comment
  and move the stage. `schemaCheck` runs a check of a whole SDL in the session: with a
  `schemaProposalId` it is the proposal's newest check for that service, which is how a proposal
  gets and changes its schemas, and without one it joins the target's checks. `schemaPublish` puts a
  new version on top of a target, and an approved proposal whose change it is becomes implemented,
  the only way to that stage.
- **No usage numbers are written.** A project has a weekly request total and a trend (`traffic`);
  its operations and clients have a share of it, and each operation a usual response time and
  failure rate. `world/traffic.ts` works out a target's usage once a session, as hourly counts per
  operation, client and version. Every total, chart, percentage and percentile is summed from those
  counts, so the parts always add up, and an hour that has passed reads the same later that day.
  Percentiles come from response-time buckets, merged over whatever is asked for.
- **Retention and the monthly limit follow the plan.** A usage read that starts before the plan's
  retention gets the API's `PERIOD_OUTSIDE_RETENTION` error. An organization's month is counted from
  its projects' usual hours, not bound by retention; a Pro organization writes the operations it has
  bought (`operations`). Once a month passes the limit, nothing is counted until the month ends,
  which shows as a hole in every chart.
- **Traces are a sample of that usage.** An organization has tracing on or off (`tracing`), and a
  project traces a share of its requests (`traffic.traced`); without one it has no traces yet.
  `world/traces.ts` samples each hour's counts, so the traces' operations, clients, failures and
  durations follow the usage. A federation trace calls the subgraphs that own the fields its
  operation asks for. A trace ID carries its hour, so one trace is found without sampling the rest.
- **Members, roles and invitations are an organization's.** A member has a role and may be assigned
  to some projects and targets; without an assignment the role reaches everything. The permission
  groups a role is built from are a copy of the API's (`world/permission-groups.ts`), held in step
  by `parity.spec.ts`.
- **What the viewer may do is worked out the way the API's session does it** (`answer/can.ts`). The
  owner may do everything. A member SCIM manages gets the roles their groups are mapped to, each on
  what its mapping was given, and their own role counts for nothing; one still awaiting confirmation
  keeps their own role, and one the identity provider turned off gets nothing. Everyone else gets
  their role on what they were assigned. An organization permission needs no assignment; a project
  permission needs the project; a target, service or app deployment permission needs the target. So
  `can` and `allowed` take the project or target the question is about, never its organization. A
  project the viewer lacks `project:describe` on is not listed and not found; its targets are not
  filtered further, as in the API.
- **The audit log is mostly read off the world** (`world/events.ts`). Publishes, check approvals,
  invitations and new projects are in it because the world already says they happened; an
  organization writes only what nothing else tells of (`audit`), such as a role that was edited. A
  mutation that the API records calls `record`, so a change made in the session is in the log. The
  event types are the API's, held in step by `parity.spec.ts`, and the log goes back a year as the
  API's does. Reading it a page at a time is in flight (`auditLog`); the export is the API's and
  mails a link.
- **Activity and attention are derived, never written** (`world/activity.ts`, in flight as
  `activity`). The feed tells an organization's last 30 days from its history, its alert rules and
  its audit log: publishes that follow one another on a day are told as one, a failed check or
  publish needs attention while it is still the newest for its service, and an alert while it is
  firing. Attention is what is wrong right now: those, plus failing channels, the usage limit,
  tokens about to run out and members SCIM is waiting on. Both show only what the viewer may see.
  What a person has seen is kept for the session; a session starts three hours after the last look.
  The 30 days, the 7 days of warning for a token and the three hours are nectar's own numbers.
- **Notification channels are the organization's** (`channelsOf` in `world/alerts.ts`). Each is for
  every project or for chosen ones. A channel is still written under a project, which may say who
  else uses it (`projects`). Today's API reads channels a project at a time, and nectar answers that
  from the same list: `Project.alertChannels` is the organization's channels that reach the project,
  and deleting a project's channel only takes it from that project while others use it. The
  organization's own view of them is in flight (`organizationChannels`): it wraps the API's channel,
  so name, endpoint, pausing, testing and deliveries stay the API's fields and mutations. A channel
  is changed by whoever may change alerts in one of its projects, and taken from a project only by
  someone who may change alerts there.
- **Pins are a person's, kept per organization** (`world/pins.ts`, in flight as `pins`). A pin is an
  address, a type and a label, loose or in one named group, in the order its owner left it. The
  world's viewer writes theirs by naming what each points at (`viewer.pins`), and nectar works out
  the address in the shape today's app gives that page; everyone else starts with none. A pin
  remembers its project, so it is left out once its owner can no longer see the project. Deleting a
  group deletes its pins.
- **A dashboard is the default layout until its owner changes it** (`world/dashboard.ts`, in flight
  as `dashboard`). A block is a `kind` from the app's catalogue, a size, a card style and, for a
  block that reads one target, that target. Nectar does not know the catalogue; it only holds the
  layout and insists Needs attention stays. `Organization.usageSummary` adds up the usage of every
  project the viewer can see, from the same hourly counts Insights reads, so its numbers agree with
  the projects' own.
- **Preferences are a person's, whichever organization they are in** (`world/preferences.ts`, in
  flight as `viewerPreferences`). The bell counts only what needs attention until the person turns
  that off, and a kind of activity they turned off leaves their feed, except for what needs
  attention. A hidden item is Getting started for one organization or a named banner for one target;
  the world's viewer writes theirs as `viewer.hidden`.
- **Composition versions are Hive's, and every organization is at the same point**
  (`world/composition.ts`, in flight as `compositionVersions`): Composition 2 is out and Composition
  1 is still Hive's default, with dates a whole number of days ahead of now. A project writes the
  version its targets follow (`compositionVersion`, Hive's default when left out) and a target the
  one it is set to. Only federation projects Hive composes have them, and choosing another method
  forgets what was chosen.
  - What the newest version finds on a target is written, not composed: `upgrade` on the target
    holds its errors, the pieces of the supergraph that come out differently and what happens to
    each contract. Left out, the target is ready with the same output. Nectar has one composition
    library, so it cannot work these out; a spec checks they name real supergraph text and real
    contracts.
  - Moving a target, or the project default under it, recomposes it at once: a new version in its
    history when it goes together on the version it lands on, and none when it does not.
- **The small in-flight fields are answered in `resolvers/extensions.ts`**, each from data the world
  already holds: the pending ownership transfer (the owner's to see and cancel, for `transferDays`),
  latency as bands and as a heatmap (the buckets percentiles are read from, scaled so the bands add
  up to the requests), who opened a ticket and wrote a reply (`by`; nobody for Hive's support),
  editing a contract, `total` on the lists the redesign counts, a target's creation date, a
  project's check summary, why an invitation code is refused, and the retire verdict of an active
  app deployment.
- **Access tokens are an organization's, a project's or a member's own** (`tokens` on each). A token
  says what it may do and where; a personal token is held to what its member's role may do and
  reach, and a member whose role lacks `personalAccessToken:modify` has none that work. A key is
  shown only by the mutation that makes the token.
- **Single sign-on, SCIM and groups are written, not run.** An organization writes its identity
  provider (`sso`) and its groups, and a person says which organization provisioned them
  (`provisioned`). Nobody signs in through nectar, and it has no DNS: verifying a domain always
  finds the record.
- **A schema policy is an organization's, and a project may have its own.** The rules it can turn on
  are a copy of the policy service's list (`world/policy-rules.ts`), held in step by
  `parity.spec.ts`. A rule's options are kept as given and not checked against its JSON schema.
- **Billing is written, not charged.** A Pro organization writes how it pays and the operations it
  had bought in each invoiced month (`billing`); invoices and the upcoming one are worked out from
  that and `proPrice`. Changing plan changes the retention and the limit everything else reads.
- **Support tickets are an organization's**, with what was said in each. Nobody answers a new one.
- **App deployments are a target's**, and follow the project's clients: a deployment whose name and
  version a client reports was used a moment ago and has that version's share of the requests; any
  other says when it last was. Its documents are the project's operations that name its app.
  Retiring is held back by the target's protection settings, by the API's rules.
- **The Lab's collections, its preflight script and CDN tokens are a target's.** A CDN token's key
  is shown only by the mutation that makes it, and the CDN address is one nothing answers at.
- **A rename is kept beside the world, not in it.** `data.slug` is the key an organization's,
  project's or target's usage, history and ids are worked out from, so it never changes. Read
  `slugOf(node)` (`world/slugs.ts`) wherever a slug is answered or looked up, and `data.slug` only
  as that key. A target made in a session has no usage and no schema.
- **Each organization is there to show one thing**, said in the comment above it: `acme` the full
  tour, `acme-labs` nothing yet, `northwind` single sign-on and provisioned members seen by an
  ordinary member, `tidewater` a spent monthly limit, `stress-test` the longest names and lists.
  `stress-test` is `previewOnly`, which the public demo will leave out. `orgs/orgs.spec.ts` holds
  each to its purpose.
- **An organization made in a session is the viewer's**, on Hobby with the two roles every one
  starts with. An invitation's code lets in only the address it was sent to, for seven days, and a
  `transfer` is answered by the member it names. What an organization has connected is its
  `integrations`. Getting started is worked out from what the organization shows, not kept.
- **Settings start at the API's defaults.** A target's `settings` writes only what differs
  (`world/settings.ts`), and its contracts and registry tokens are lists a mutation changes.
  Changing how breaking changes are judged does not re-run the checks already written.
- **No delivery is written.** `world/deliveries.ts` works out what the API would have recorded: a
  channel gets one attempt for each schema change of a target that names it in `notify` and each
  time one of its rules starts or stops firing; an organization's emails are its waiting invitations
  and the notices at nine tenths and all of its monthly limit. A channel written as `failing`
  refuses everything from then on and is retried on the worker's backoff, so its health reads as
  failing by the API's own rule. Write `failing.since` at a publish it is told about, and a channel
  the API turned off as `disabled` two days after that. A test notification is never recorded.
  Attempts older than 75 days are gone, as in the API.
- **The explorer reads a version's composed schema**, and counts a field's usage from the operations
  that ask for it, over the same usage Insights reads. An operation also uses the scalars and enums
  its fields return, the unions its types are in, and the whole of every input type and enum it
  takes. The unused and deprecated views follow the API's rules for what to list.
- **Saved filters and channels are a project's; alert rules are a target's.** A rule names the
  channels it sends to and may name one shared filter. No incident is written: `world/alerts.ts`
  runs each rule over the target's usage with the API evaluator's state machine, so a rule fires
  when the charts show why. Rules are run over the last 14 days, from when they were made.
- **A mutation changes the world** the nectar holds, and its subscribers ask again. With a store it
  is kept for the next visit (see "What the visitor changed").
- **Only resolvers read the world.** Nothing outside nectar imports it.

Demo data names no real person, customer or Hive product.

## Adding an answer

1. Add what is missing to the world's types (`world/types.ts`) and to the organizations that should
   have it.
2. Write the resolver in `src/resolvers/`, typed by `Resolvers` from the generated types, and list
   its file in `schema/schema.ts`.
3. If the type is one the world holds as its own object, map it in `codegen.mts` (`mappers`), so its
   resolvers get that object as their parent. Every other type takes any part of its fields, and
   placeholders fill in the rest.
4. Ask `allowed(world, place, permission)` before a change and `can(...)` for a `viewerCan` field,
   with the permission the API's resolver asks for and the narrowest place it is about.
5. Add a case to a spec when the answer has logic that can break. Reading a field off the world does
   not need one.

A resolver returns its value, never a promise. The generated types hold it to that.

## What nectar does not do

- **Signing in.** The API's sign-in is not GraphQL. Nectar is always signed in as the world's viewer
  and never answers "unauthenticated".
- **Subscriptions.**
