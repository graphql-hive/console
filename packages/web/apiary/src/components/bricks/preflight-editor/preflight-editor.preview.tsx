import { createPreview, type NavPath } from 'react-foundry';
import { ApiaryProvider } from '../../../state';
import { createApiaryStore, type ApiaryData } from '../../../store';
import { PreflightEditor } from './preflight-editor';

export const nav: NavPath = 'Bricks/Preflight Editor';

const script = `// Runs before each operation in Lab
const email = await lab.prompt("Email");

const response = await fetch(
  "https://auth.example.com/token",
  {
    method: "POST",
    body: JSON.stringify({ email }),
  },
);

const { token } = await response.json();
lab.environment.set("token", token);
console.info("Signed in as", email);
`;

type FramedProps = NonNullable<ApiaryData['preflight']> & { script: string };

const Framed = ({ script, ...preflight }: FramedProps) => (
  <div style={{ width: 506, height: 480 }}>
    <ApiaryProvider
      store={createApiaryStore({
        persist: false,
        initialState: { preflightScript: script },
        data: { preflight },
      })}
    >
      <PreflightEditor />
    </ApiaryProvider>
  </div>
);

export const WithScript = createPreview({
  label: 'With a script',
  render: () => <Framed script={script} sharedWith="production" />,
});

// Test is disabled until there is something to run.
export const Empty = createPreview(() => <Framed script="" sharedWith="production" />);

// The message sits under the line that does not parse.
export const SyntaxError = createPreview({
  label: 'Syntax error',
  render: () => (
    <Framed script={'const token = lab.environment.get("token";\nconsole.log(token);\n'} />
  ),
});

export const ReadOnly = createPreview({
  label: 'View only',
  render: () => (
    <Framed
      script={script}
      sharedWith="production"
      readOnly="You can read and test this script. Changing it needs the laboratory:modifyPreflightScript permission."
    />
  ),
});
