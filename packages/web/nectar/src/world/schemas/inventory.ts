import type { Check, Client, Operation, Publish } from '../types';

/** One schema developed as a monolith: what is in stock, and where. */
export const inventorySdl = /* GraphQL */ `
  """
  A building that holds stock.
  """
  type Warehouse {
    id: ID!
    name: String!
    region: Region!
    "Everything on its shelves."
    stock(lowOnly: Boolean = false): [StockLevel!]!
  }

  """
  How many units of one product a warehouse holds.
  """
  type StockLevel {
    sku: ID!
    warehouse: Warehouse!
    onHand: Int!
    reserved: Int!
    "Below this, more is ordered."
    reorderAt: Int!
    updatedAt: String!
  }

  type Shipment {
    id: ID!
    sku: ID!
    quantity: Int!
    arrivesAt: String
    status: ShipmentStatus!
  }

  enum Region {
    EU_WEST
    US_EAST
    AP_SOUTH
  }

  enum ShipmentStatus {
    ORDERED
    IN_TRANSIT
    RECEIVED
  }

  input AdjustStockInput {
    sku: ID!
    warehouseId: ID!
    change: Int!
    reason: String
  }

  type Query {
    warehouse(id: ID!): Warehouse
    warehouses(region: Region): [Warehouse!]!
    stockLevel(sku: ID!, warehouseId: ID!): StockLevel
    incomingShipments(warehouseId: ID!): [Shipment!]!
  }

  type Mutation {
    adjustStock(input: AdjustStockInput!): StockLevel!
  }
`;

export const inventoryOperations: Operation[] = [
  {
    name: 'warehouseStock',
    document: /* GraphQL */ `
      query warehouseStock($id: ID!, $lowOnly: Boolean) {
        warehouse(id: $id) {
          id
          name
          stock(lowOnly: $lowOnly) {
            sku
            onHand
            reserved
            reorderAt
          }
        }
      }
    `,
  },
  {
    name: 'incomingShipments',
    document: /* GraphQL */ `
      query incomingShipments($warehouseId: ID!) {
        incomingShipments(warehouseId: $warehouseId) {
          id
          sku
          quantity
          arrivesAt
          status
        }
      }
    `,
  },
  {
    name: 'adjustStock',
    document: /* GraphQL */ `
      mutation adjustStock($input: AdjustStockInput!) {
        adjustStock(input: $input) {
          sku
          onHand
          updatedAt
        }
      }
    `,
  },
];

export const inventoryClients: Client[] = [
  { name: 'warehouse-scanner', versions: ['2.3.0', '2.2.1'] },
  { name: 'back-office', versions: ['2.0.3'] },
];

/** Production's publishes, newest first, with one that was not a valid schema. */
export const inventoryHistory: Publish[] = [
  { ago: { hours: 1 }, by: 'mira', commit: '5f02ad9', was: [['    arrivesAt: String\n', '']] },
  {
    ago: { days: 3 },
    by: 'mira',
    commit: '77a09d3',
    broke: [['    status: ShipmentStatus!', '    status: ShipmentState!']],
  },
  { ago: { weeks: 3 }, by: 'nadia', commit: '1c5e8f4' },
];

/** One failing check: it removes a field the warehouse scanner reads. */
export const inventoryChecks: Check[] = [
  {
    ago: { minutes: 25 },
    by: 'tomas',
    commit: 'f03e6d9',
    context: 'acme/inventory#88',
    change: [['    reserved: Int!\n', '']],
  },
];
