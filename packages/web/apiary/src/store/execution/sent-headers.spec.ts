import { describe, expect, it } from 'vitest';
import { sentHeaders } from './sent-headers';

describe('sentHeaders', () => {
  it("sends what is on, with the person's header in place of a provided one of the same name", () => {
    expect(
      sentHeaders({
        providedHeaders: { 'X-Debug': 'false', 'x-client': 'lab', 'x-version': '1' },
        providedHeadersOff: ['x-version'],
        customHeaders: [
          { name: 'x-debug', value: 'true', enabled: true },
          { name: 'x-flag', value: 'new', enabled: false },
          { name: ' ', value: 'no name', enabled: true },
        ],
      }),
    ).toEqual({ 'x-client': 'lab', 'x-debug': 'true' });
  });

  it("sends the provided header again once the person's is off", () => {
    expect(
      sentHeaders({
        providedHeaders: { 'x-debug': 'false' },
        providedHeadersOff: [],
        customHeaders: [{ name: 'x-debug', value: 'true', enabled: false }],
      }),
    ).toEqual({ 'x-debug': 'false' });
  });

  it("sends the document's header in place of one for every document", () => {
    expect(
      sentHeaders(
        {
          providedHeaders: { 'x-debug': 'false' },
          providedHeadersOff: [],
          customHeaders: [{ name: 'x-debug', value: 'true', enabled: true }],
        },
        [{ name: 'X-Debug', value: 'verbose', enabled: true }],
      ),
    ).toEqual({ 'X-Debug': 'verbose' });
  });
});
