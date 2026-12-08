import { scope } from '../../../theme/scope';
import { IconButton } from '../../primitives/icon-button/icon-button';
import { Tabs } from '../../primitives/tabs/tabs';
import { editorGroupTabsStyles } from './editor-group-tabs.css';

export const EditorGroupTabs = () => {
  return (
    <div {...scope} className={editorGroupTabsStyles}>
      <Tabs
        items={[
          {
            name: 'tab1',
            content: <div>Content1</div>,
            trigger: {
              text: 'OperationName',
              actionButton: {
                action: () => alert('Hi from Tab1'),
                ghost: true,
                label: 'X',
                name: 'X',
                size: 'mini',
              },
            },
          },
          {
            name: 'tab2',
            content: <div>Content2</div>,
            trigger: {
              text: 'Untitled',
              actionButton: {
                action: () => alert('Hi from Tab2'),
                ghost: true,
                label: 'X',
                name: 'X',
                size: 'mini',
              },
            },
          },
          {
            name: 'tab3',
            content: <div>Content3</div>,
            trigger: {
              text: 'MyQuery',
              actionButton: {
                action: () => alert('Hi from Tab3'),
                ghost: true,
                label: 'X',
                name: 'X',
                size: 'mini',
              },
            },
          },
        ]}
        label="Demo Tabs"
        defaultActiveTab="trigger1"
      />
      <IconButton name="Plus" label="Add Tab" size="mini" ghost />
    </div>
  );
};
