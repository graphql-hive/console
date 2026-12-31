import { hash } from './ids';
import type { Billing } from './types';
import type { OrganizationNode } from './world';

/** What Pro costs in dollars: a base price, and a price for each million operations bought. */
export const proPrice = { base: 10, perMillion: 10 };

const million = 1_000_000;

export const proTotal = (operations: number) =>
  proPrice.base + proPrice.perMillion * Math.floor(operations / million);

const held = new WeakMap<OrganizationNode, Billing | null>();

/** How an organization pays, after any change of plan in the session. */
export function billingOf(organization: OrganizationNode): Billing | null {
  const changed = held.get(organization);
  return changed === undefined ? (organization.data.billing ?? null) : changed;
}

export const setBilling = (organization: OrganizationNode, billing: Billing | null): void => {
  held.set(organization, billing);
};

export type InvoiceNode = {
  id: string;
  amount: number;
  date: string;
  periodStart: string;
  periodEnd: string;
  pdfLink: string | null;
  status: 'DRAFT' | 'PAID' | 'OPEN';
};

const firstOfMonth = (now: Date, months: number) =>
  new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + months, 1)).toISOString();

/** A month is invoiced on the first day of the next, newest first. */
export function invoicesOf(organization: OrganizationNode, now: Date): InvoiceNode[] {
  const billing = billingOf(organization);
  return (billing?.invoiced ?? []).map((operations, index) => {
    const date = firstOfMonth(now, -index);
    const id = `in_${hash(`${organization.data.slug}/${date}`).toString(36)}`;
    return {
      id,
      amount: proTotal(operations),
      date,
      periodStart: firstOfMonth(now, -index - 1),
      periodEnd: date,
      pdfLink: `https://example.com/invoices/${id}.pdf`,
      status: billing?.failing && index === 0 ? 'OPEN' : 'PAID',
    };
  });
}

/** The invoice the month in progress will end in. */
export const upcomingInvoiceOf = (organization: OrganizationNode, now: Date): InvoiceNode => ({
  id: 'upcoming',
  amount: proTotal(organization.data.operations ?? 0),
  date: firstOfMonth(now, 1),
  periodStart: firstOfMonth(now, 0),
  periodEnd: firstOfMonth(now, 1),
  pdfLink: null,
  status: 'DRAFT',
});
