import type { ReactElement } from 'react';
import { DataBlock } from '../../../components/blocks/block/data-block';
import { TimeSeries, type TimeSeriesProps } from '../../../components/data/time-series/time-series';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { ChannelForm } from '../../../components/forms/channel-form/channel-form';
import { dataBlockLabels, sheetLabels } from '../../../fixtures/labels';
import { channelsText } from '../../../fixtures/notifications';
import type { ChannelType } from '../../../fixtures/notifications';
import {
  useChannelForm,
  type ChannelFormPreset,
  type ChannelFormStart,
} from '../../../fixtures/use-channel-form';

// Pieces the Notifications screens share. Not components to ship.

const text = channelsText.form;

type ChartBlockProps = { title: string; loading: boolean; chart: TimeSeriesProps };

/** Figma's Calls over time and Emails over time: an open block holding the bars. */
export function ChartBlock({ title, loading, chart }: ChartBlockProps): ReactElement {
  return (
    <DataBlock
      variant="open"
      label={title}
      state={loading ? 'loading' : 'populated'}
      labels={dataBlockLabels(title)}
      skeleton="chart"
    >
      <TimeSeries {...chart} />
    </DataBlock>
  );
}

type ChannelSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preset?: ChannelFormPreset;
  slackConnected?: boolean;
  /** The channel being edited, to start from and to name in the title. */
  start?: ChannelFormStart;
  /** The organization's projects, to offer. */
  projects?: readonly { value: string; label: string }[];
  /** Given the channel as filled in. Answers with why it wasn't saved, if it wasn't. */
  onSaved: (
    name: string,
    channel: { type: ChannelType; destination: string; projects: readonly string[] },
  ) => string | void;
};

function ChannelFields({
  onOpenChange,
  preset,
  slackConnected,
  start,
  projects,
  onSaved,
}: ChannelSheetProps): ReactElement {
  const form = useChannelForm({
    preset,
    slackConnected,
    start,
    projectOptions: projects,
    onCancel: () => onOpenChange(false),
    onSaved,
  });
  return <ChannelForm {...form} />;
}

/** Figma's New channel and Edit: one sheet, with `preset: 'edit'` for a channel that exists. */
export function ChannelSheet(props: ChannelSheetProps): ReactElement {
  const edit = props.preset === 'edit';
  return (
    <Sheet
      fill
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={edit ? (props.start?.name ? `Edit ${props.start.name}` : text.edit.title) : text.title}
      description={edit ? text.edit.description : text.description}
      labels={sheetLabels}
    >
      {props.open ? <ChannelFields {...props} /> : null}
    </Sheet>
  );
}
