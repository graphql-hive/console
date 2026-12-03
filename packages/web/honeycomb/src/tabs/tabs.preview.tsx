import { createPreview, type NavPath } from 'react-foundry';
import { Stack } from '../stack/stack';
import { Text } from '../text/text';
import { Tab, TabList, TabPanel, Tabs } from './tabs';
import * as foundations from '../foundations/foundations.css';

export const nav: NavPath = 'Navigation/Tabs';

export const Underline = createPreview(() => (
  <div className={foundations.page}>
    <div className={foundations.wide}>
      <Tabs defaultValue="operations">
        <Stack gap={4}>
          <TabList aria-label="Insights">
            <Tab value="operations">Operations</Tab>
            <Tab value="clients" count={12}>
              Clients
            </Tab>
            <Tab value="fields">Fields</Tab>
            <Tab value="traces" disabled>
              Traces
            </Tab>
          </TabList>
          <TabPanel value="operations">
            <Text tone="secondary">The Operations view.</Text>
          </TabPanel>
          <TabPanel value="clients">
            <Text tone="secondary">The Clients view.</Text>
          </TabPanel>
          <TabPanel value="fields">
            <Text tone="secondary">The Fields view.</Text>
          </TabPanel>
        </Stack>
      </Tabs>
    </div>
  </div>
));

export const Track = createPreview(() => (
  <div className={foundations.page}>
    <Tabs defaultValue="insights">
      <Stack gap={4}>
        <div>
          <TabList variant="track" aria-label="Target">
            <Tab value="insights">Insights</Tab>
            <Tab value="checks" count={3}>
              Checks
            </Tab>
            <Tab value="history">History</Tab>
            <Tab value="traces">Traces</Tab>
          </TabList>
        </div>
        <TabPanel value="insights">
          <Text tone="secondary">The Insights view.</Text>
        </TabPanel>
        <TabPanel value="checks">
          <Text tone="secondary">The Checks view.</Text>
        </TabPanel>
        <TabPanel value="history">
          <Text tone="secondary">The History view.</Text>
        </TabPanel>
        <TabPanel value="traces">
          <Text tone="secondary">The Traces view.</Text>
        </TabPanel>
      </Stack>
    </Tabs>
  </div>
));
