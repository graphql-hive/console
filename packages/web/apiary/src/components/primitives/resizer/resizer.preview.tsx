import { useState } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { vars } from '../../../theme';
import { DemoGrid, DemoGridItem } from '../../utility-components/previews/components';
import { Resizer } from './resizer';

export const nav: NavPath = 'Primitives/Resizer';

// Theme-aware demo panes so the preview reads correctly in light and dark.
const paneBase: React.CSSProperties = {
  padding: '20px',
  height: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: vars.text.primary,
};
const firstPane: React.CSSProperties = {
  ...paneBase,
  backgroundColor: vars.bg.inset,
};
const secondPane: React.CSSProperties = {
  ...paneBase,
  backgroundColor: vars.bg.hover,
};

export const HorizontalResizer = createPreview(() => (
  <DemoGrid>
    <DemoGridItem>
      <div style={{ height: '400px' }}>
        <Resizer
          orientation="horizontal"
          firstPane={<div style={firstPane}>First Pane (Horizontal)</div>}
          secondPane={<div style={secondPane}>Second Pane (Horizontal)</div>}
        />
      </div>
    </DemoGridItem>
  </DemoGrid>
));

export const VerticalResizer = createPreview(() => (
  <DemoGrid>
    <DemoGridItem>
      <div style={{ height: '400px' }}>
        <Resizer
          orientation="vertical"
          firstPane={<div style={firstPane}>First Pane (Vertical)</div>}
          secondPane={<div style={secondPane}>Second Pane (Vertical)</div>}
        />
      </div>
    </DemoGridItem>
  </DemoGrid>
));

export const CustomSizeLimits = createPreview(() => (
  <DemoGrid>
    <DemoGridItem>
      <div style={{ height: '400px' }}>
        <Resizer
          orientation="horizontal"
          defaultSizePercent={30}
          minSizePercent={20}
          maxSizePercent={60}
          firstPane={
            <div style={{ ...firstPane, flexDirection: 'column' }}>
              <div>First Pane</div>
              <div style={{ fontSize: '12px', marginTop: '10px', opacity: 0.7 }}>
                Min: 20%, Max: 60%
              </div>
            </div>
          }
          secondPane={<div style={secondPane}>Second Pane</div>}
        />
      </div>
    </DemoGridItem>
  </DemoGrid>
));

const OnlySecondDemo = () => {
  const [only, setOnly] = useState(false);
  return (
    <DemoGrid>
      <DemoGridItem>
        <label style={{ display: 'flex', gap: 8, marginBottom: 12, color: vars.text.primary }}>
          <input type="checkbox" checked={only} onChange={event => setOnly(event.target.checked)} />
          Only the second pane
        </label>
        <div style={{ height: '400px' }}>
          <Resizer
            orientation="horizontal"
            only={only ? 'second' : undefined}
            firstPane={
              <div style={firstPane}>
                <input aria-label="Kept while hidden" placeholder="Type, hide, show again" />
              </div>
            }
            secondPane={<div style={secondPane}>Second Pane</div>}
          />
        </div>
      </DemoGridItem>
    </DemoGrid>
  );
};

export const OnlySecond = createPreview({
  label: 'Only the second pane',
  render: () => <OnlySecondDemo />,
});
