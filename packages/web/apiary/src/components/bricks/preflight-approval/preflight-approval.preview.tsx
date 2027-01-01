import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { ApiaryProvider, useAppPick } from '../../../state';
import { LOCAL_ENDPOINT } from '../../../store';
import { demoOperation, demoSchema } from '../../../testing/demo';
import { PreflightApproval } from './preflight-approval';

export const nav: NavPath = 'Bricks/Preflight Approval';

const script = `const email = await lab.prompt("Email");
lab.environment.set("email", email);
console.info("Signed in as", email);
`;

const Switch = () => {
  const { preflightEnabled, setPreflightEnabled } = useAppPick(
    'preflightEnabled',
    'setPreflightEnabled',
  );
  return (
    <Button variant="secondary" onClick={() => setPreflightEnabled(!preflightEnabled)}>
      {preflightEnabled ? 'Preflight is on. Turn it off' : 'Turn preflight on'}
    </Button>
  );
};

// Turning preflight on asks for the review. `approvedBefore` is a person who approved an earlier
// version of the script, so the dialog says it has changed.
export const Playground = createPreview({
  controls: defineControls({
    approvedBefore: { type: 'boolean', default: false },
  }),
  render: ({ approvedBefore }) => (
    <ApiaryProvider
      key={String(approvedBefore)}
      connection={{ endpoint: LOCAL_ENDPOINT, schema: demoSchema }}
      defaults={{
        query: demoOperation.query,
        preflightScript: script,
        preflightApprovedScript: approvedBefore ? 'console.info("An earlier version")' : undefined,
      }}
      data={{ preflight: { sharedWith: 'production', requireApproval: true } }}
    >
      <Switch />
      <PreflightApproval />
    </ApiaryProvider>
  ),
});
