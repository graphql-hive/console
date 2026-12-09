import type { ReactElement } from 'react';
import { DataBlock } from '../../../components/blocks/block/data-block';
import { TimeSeries, type TimeSeriesProps } from '../../../components/data/time-series/time-series';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { ChannelForm } from '../../../components/forms/channel-form/channel-form';
import { dataBlockLabels, sheetLabels } from '../../../fixtures/labels';
import { channelsText } from '../../../fixtures/notifications';
import { useChannelForm, type ChannelFormPreset } from '../../../fixtures/use-channel-form';

// Pieces the Notifications screens share, on fixture data. Not components to ship.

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
  onSaved: (name: string) => void;
};

function ChannelFields({
  onOpenChange,
  preset,
  slackConnected,
  onSaved,
}: ChannelSheetProps): ReactElement {
  const form = useChannelForm({
    preset,
    slackConnected,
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
      title={edit ? text.edit.title : text.title}
      description={edit ? text.edit.description : text.description}
      labels={sheetLabels}
    >
      {props.open ? <ChannelFields {...props} /> : null}
    </Sheet>
  );
}
