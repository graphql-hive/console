import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { DenseTable, ScrollArea } from '@graphql-hive/honeycomb-primitives';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Data/DenseTable';

export const Playground = createPreview({
  controls: defineControls({
    label: { type: 'text', default: 'product' },
    nameWidth: { type: 'number', default: 172 },
  }),
  render: ({ label, nameWidth }) => (
    <div className={foundationsStyles.page}>
      <div className={foundationsStyles.wide}>
        <DenseTable
          label={label}
          columns={[
            { key: 'field', header: 'Field', width: nameWidth },
            { key: 'value', header: 'Value' },
          ]}
          rows={[
            { key: 'upc', cells: { field: 'upc', value: { kind: 'string', value: '"top-1"' } } },
            { key: 'name', cells: { field: 'name', value: { kind: 'string', value: '"Table"' } } },
            { key: 'price', cells: { field: 'price', value: { kind: 'number', value: '899' } } },
            {
              key: 'inStock',
              cells: { field: 'inStock', value: { kind: 'keyword', value: 'true' } },
            },
            {
              key: 'discount',
              cells: { field: 'discount', value: { kind: 'keyword', value: 'null' } },
            },
          ]}
        />
      </div>
    </div>
  ),
});

export const Log = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.wide}>
      <DenseTable
        label="Preflight log"
        columns={[
          { key: 'time', header: 'Time', width: 86 },
          { key: 'message', header: 'Message' },
        ]}
        rows={[
          { key: '1', cells: { time: '14:02:30', message: 'Preflight started' } },
          { key: '2', cells: { time: '14:02:31', message: 'Signed in as user@example.com' } },
          { key: '3', cells: { time: '14:02:31', message: 'Set the Authorization header' } },
          {
            key: '4',
            cells: {
              time: '14:02:31',
              message: { kind: 'error', value: 'TypeError: token is undefined (line 12)' },
            },
          },
        ]}
      />
    </div>
  </div>
));

export const Events = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.wide}>
      <DenseTable
        label="Events"
        columns={[
          { key: 'received', header: 'Received', width: 86 },
          { key: 'status', header: 'status', width: 112 },
          { key: 'updatedAt', header: 'updatedAt' },
        ]}
        rows={[
          {
            key: '1',
            cells: {
              received: '14:02:41',
              status: { kind: 'string', value: '"SHIPPED"' },
              updatedAt: { kind: 'string', value: '"2026-12-10T14:02:41Z"' },
            },
          },
          {
            key: '2',
            cells: {
              received: '14:02:08',
              status: { kind: 'string', value: '"PACKED"' },
              updatedAt: { kind: 'string', value: '"2026-12-10T14:02:08Z"' },
            },
          },
        ]}
      />
    </div>
  </div>
));

export const LongContent = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <DenseTable
        label="Response headers"
        columns={[
          { key: 'name', header: 'Name', width: 120 },
          { key: 'value', header: 'Value' },
        ]}
        rows={[
          {
            key: 'content-type',
            cells: {
              name: 'content-type',
              value: { kind: 'string', value: 'application/json; charset=utf-8' },
            },
          },
          {
            key: 'policy',
            cells: {
              name: 'access-control-expose-headers',
              value: { kind: 'string', value: 'content-length, content-type, x-request-id' },
            },
          },
          { key: 'missing', cells: { name: 'x-request-id' } },
        ]}
      />
    </div>
  </div>
));

const manyRows = Array.from({ length: 2000 }, (_, index) => ({
  key: String(index),
  cells: {
    name: { kind: 'string' as const, value: `"Table ${index + 1}"` },
    amount: { kind: 'number' as const, value: String(899 - (index % 400)) },
    description: {
      kind: 'string' as const,
      value: '"A solid oak piece that is longer than the column it sits in."',
    },
  },
}));

// 2,000 rows in a box that scrolls: only the rows on screen are in the page.
export const Windowed = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div className={foundationsStyles.narrow}>
      <ScrollArea maxHeight={420}>
        <DenseTable
          windowed
          label="search"
          columns={[
            { key: 'name', header: 'name', width: 140 },
            { key: 'amount', header: 'price.amount', width: 100 },
            { key: 'description', header: 'description' },
          ]}
          rows={manyRows}
        />
      </ScrollArea>
    </div>
  </div>
));
