import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { Tabs, Text } from '@graphql-hive/honeycomb-primitives';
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

const operations = ['productPage', 'orderUpdated', 'checkout'];

export const Document = createPreview(() => {
  const [open, setOpen] = useState(operations);
  const [active, setActive] = useState('productPage');
  const [added, setAdded] = useState(1);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const title = (name: string) => titles[name] ?? name;

  const close = (name: string) => {
    const rest = open.filter(other => other !== name);
    setOpen(rest);
    if (name === active) {
      setActive(rest[0] ?? '');
    }
  };

  return (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.wide}>
        <Tabs
          variant="document"
          aria-label="Open operations"
          value={active}
          onValueChange={value => setActive(value as string)}
          add={{
            label: 'New operation',
            onClick: () => {
              const name = `untitled${added}`;
              setAdded(added + 1);
              setOpen([...open, name]);
              setActive(name);
            },
          }}
          all={{
            label: 'All operations',
            items: open.map(name => ({ label: title(name), onSelect: () => setActive(name) })),
          }}
          tabs={open.map(name => ({
            value: name,
            label: title(name),
            unsaved: name === 'checkout' ? { label: 'Unsaved changes' } : undefined,
            close: {
              label: `Close ${title(name)}`,
              onClick: () => close(name),
              // A tab with unsaved changes asks before it closes.
              confirm:
                name === 'checkout'
                  ? {
                      title: `${title(name)} has unsaved changes`,
                      body: 'Closing the tab loses them unless you save first.',
                      cancel: 'Cancel',
                      discard: 'Discard',
                      save: { label: 'Save and close', onClick: () => close(name) },
                    }
                  : undefined,
            },
            rename: {
              label: 'Operation name',
              value: title(name),
              onRename: next => setTitles({ ...titles, [name]: next || name }),
            },
            content: view(name),
          }))}
        />
      </div>
    </div>
  );
});

// A button before the tabs names the open document and opens a way to find another.
export const DocumentWithPicker = createPreview(() => {
  const [open, setOpen] = useState(operations);
  const [active, setActive] = useState('productPage');
  const [added, setAdded] = useState(1);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const title = (name: string) => titles[name] ?? name;

  const close = (name: string) => {
    const rest = open.filter(other => other !== name);
    setOpen(rest);
    if (name === active) {
      setActive(rest[0] ?? '');
    }
  };

  return (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.wide}>
        <Tabs
          variant="document"
          picker={{
            label: 'Find an operation',
            title: title(active),
            detail: 'in Storefront',
            content: view('saved operations'),
          }}
          aria-label="Open operations"
          value={active}
          onValueChange={value => setActive(value as string)}
          add={{
            label: 'New operation',
            onClick: () => {
              const name = `untitled${added}`;
              setAdded(added + 1);
              setOpen([...open, name]);
              setActive(name);
            },
          }}
          all={{
            label: 'All operations',
            items: open.map(name => ({ label: title(name), onSelect: () => setActive(name) })),
          }}
          tabs={open.map(name => ({
            value: name,
            label: title(name),
            unsaved: name === 'checkout' ? { label: 'Unsaved changes' } : undefined,
            close: { label: `Close ${title(name)}`, onClick: () => close(name) },
            rename: {
              label: 'Operation name',
              value: title(name),
              onRename: next => setTitles({ ...titles, [name]: next || name }),
            },
            content: view(name),
          }))}
        />
      </div>
    </div>
  );
});

export const Icons = createPreview(() => (
  <div className={foundationsStyles.page}>
    <Tabs
      variant="icon"
      aria-label="Response views"
      defaultValue="table"
      tabs={[
        { value: 'table', label: 'Table', icon: 'table', content: view('Table') },
        { value: 'json', label: 'JSON', icon: 'brackets-curly', content: view('JSON') },
        { value: 'events', label: 'Events', icon: 'list-dashes', content: view('Events') },
        { value: 'plan', label: 'Query plan', icon: 'tree-structure', content: view('Query plan') },
      ]}
    />
  </div>
));
