import { useEffect, useRef } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { pinButtonLabels } from '../../../fixtures/labels';
import { usePins } from '../../../fixtures/pins';
import { PinButton } from './pin-button';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { pinButtonPreviewStyles } from './pin-button.preview.css';

export const nav: NavPath = 'Navigation/PinButton';

const page = 'page:insights';

type StageProps = {
  noGroups?: boolean;
  long?: boolean;
  startPinned?: boolean;
};

function Stage({ noGroups = false, long = false, startPinned = false }: StageProps) {
  const pins = usePins('acme', noGroups);
  const { setPinned } = pins;
  const started = useRef(false);
  useEffect(() => {
    if (startPinned && !started.current) {
      started.current = true;
      setPinned(page, true);
    }
  }, [startPinned, setPinned]);

  return (
    <div className={`${foundationsStyles.page} ${pinButtonPreviewStyles.stage}`}>
      <PinButton
        labels={pinButtonLabels}
        pinned={pins.ids.includes(page)}
        page={long ? 'Schema checks and composition history' : 'Insights'}
        place={
          long ? 'storefront-api-gateway-and-federation / production-eu-west' : 'acme / production'
        }
        groups={pins.groups}
        group={pins.groupOf(page)}
        onPinnedChange={next => pins.setPinned(page, next)}
        onGroupChange={group => pins.move(page, group)}
        onCreateGroup={name => pins.createGroupWith(name, page)}
      />
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    groups: { type: 'boolean', default: true },
    longNames: { type: 'boolean', default: false },
  }),
  render: values => (
    <Stage
      key={`${values.groups} ${values.longNames}`}
      noGroups={!values.groups}
      long={values.longNames}
    />
  ),
});

export const Pinned = createPreview(() => <Stage startPinned />);
