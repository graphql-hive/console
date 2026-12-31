import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { accessTokens } from '../../../fixtures/access-tokens';
import { tokenKinds, type TokenKind } from '../../../fixtures/use-token-form';
import { TokenKindField } from './token-kind-field';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/TokenKindField';

const words = accessTokens.form.kind;
const places: Record<TokenKind, string | undefined> = {
  organization: 'acme',
  project: 'storefront-api',
  personal: undefined,
  cdn: 'production',
};

type Values = { mode: 'choose' | 'preset'; kind: TokenKind; onlyOwn: boolean };

function Held({ mode: started, kind: page, onlyOwn }: Values): ReactElement {
  const [mode, setMode] = useState(started);
  const [kind, setKind] = useState(page);
  const place = places[kind];
  return (
    <TokenKindField
      label={words.label}
      mode={mode}
      value={kind}
      onValueChange={setKind}
      options={tokenKinds.map(entry => {
        const makeable = !onlyOwn || entry === page;
        return {
          value: entry,
          label: words.names[entry],
          description: makeable ? words.uses[entry] : words.elsewhere[entry],
          disabled: !makeable,
        };
      })}
      presetLabel={place ? words.inPlace(words.names[kind], place) : undefined}
      help={words.help}
      onChange={() => setMode('choose')}
      labels={{ change: words.change }}
    />
  );
}

/**
 * `preset` is how New token opens: the page's own kind, with Change kind. `choose` lays out every
 * kind. `onlyOwn` turns off the kinds that are made on another page.
 */
export const Playground = createPreview({
  controls: defineControls({
    mode: { type: 'radio', options: ['preset', 'choose'], default: 'preset' },
    kind: { type: 'radio', options: tokenKinds, default: 'organization' },
    onlyOwn: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div style={{ width: '27.75rem' }}>
        <Held key={`${values.mode} ${values.kind} ${values.onlyOwn}`} {...values} />
      </div>
    </div>
  ),
});
