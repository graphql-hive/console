import { createPreview, type NavPath } from 'react-foundry';
import { Text } from '../text/text';
import { Tabs } from './tabs';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Primitives/Tabs';

const view = (name: string) => <Text tone="secondary">The {name} view.</Text>;

export const Underline = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.wide}>
      <Tabs
        aria-label="Insights"
        defaultValue="operations"
        tabs={[
          { value: 'operations', label: 'Operations', content: view('Operations') },
          { value: 'clients', label: 'Clients', count: 12, content: view('Clients') },
          { value: 'fields', label: 'Fields', content: view('Fields') },
          { value: 'traces', label: 'Traces', disabled: true },
        ]}
      />
    </div>
  </div>
));

export const Track = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Tabs
      variant="track"
      aria-label="Target"
      defaultValue="insights"
      tabs={[
        { value: 'insights', label: 'Insights', content: view('Insights') },
        { value: 'checks', label: 'Checks', count: 3, content: view('Checks') },
        { value: 'history', label: 'History', content: view('History') },
        { value: 'traces', label: 'Traces', content: view('Traces') },
      ]}
    />
  </div>
));

export const Routes = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.wide}>
      <Tabs
        aria-label="Checks"
        value="checks"
        tabs={[
          { value: 'checks', label: 'Checks', href: '#checks' },
          { value: 'rules', label: 'Rules', href: '#rules' },
        ]}
      />
    </div>
  </div>
));
