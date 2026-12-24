import { describe, expect, it } from 'vitest';
import {
  mergeEnvironment,
  parseEnvironment,
  withEnvironment,
  withEnvironmentDeep,
} from './environment';

describe('environment', () => {
  it('reads name=value lines and fills {{name}} where the name is known', () => {
    const values = parseEnvironment('# staging\ntoken = abc=def\n\nregion=eu\nnot a line');

    expect(values).toEqual({ token: 'abc=def', region: 'eu' });
    expect(withEnvironment('Bearer {{token}} {{ region }} {{missing}}', values)).toBe(
      'Bearer abc=def eu {{missing}}',
    );
    expect(withEnvironmentDeep({ a: ['{{region}}', 1], b: { c: '{{token}}' } }, values)).toEqual({
      a: ['eu', 1],
      b: { c: 'abc=def' },
    });
  });

  it('writes changed values back in place, drops removed names and adds new ones', () => {
    expect(
      mergeEnvironment('# staging\ntoken=old\nregion=eu\ngone=1', {
        token: 'new',
        region: 'eu',
        id: '7',
      }),
    ).toBe('# staging\ntoken=new\nregion=eu\nid=7');
  });
});
