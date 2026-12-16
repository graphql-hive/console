import type { Client, Operation } from '../types';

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
