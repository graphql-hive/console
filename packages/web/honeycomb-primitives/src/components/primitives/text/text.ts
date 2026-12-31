import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { resetStyles } from '../../../styles/reset.css';
import { textStyles } from './text.css';

type Kebab<S extends string> = S extends `${infer Head}${infer Tail}`
  ? Tail extends Uncapitalize<Tail>
    ? `${Head}${Kebab<Tail>}`
    : `${Head}-${Kebab<Uncapitalize<Tail>>}`
  : S;

/** The Figma text style names: `body`, `body-dense`, `voice-lede` and so on. */
export type TextVariant = Kebab<keyof typeof textStyles.variant>;

export type TextTone = keyof typeof textStyles.tone;

export type TextProps = {
  variant?: TextVariant;
  /** Leave it out to inherit the color of the surrounding text. */
  tone?: TextTone;
  /** The element to render, a `span` by default: `render={<h2 />}`, `render={<p />}`. */
  render?: useRender.RenderProp;
  children?: ReactNode;
};

const camel = (name: string) => name.replace(/-([a-z])/g, (_, char: string) => char.toUpperCase());

export function Text({ variant = 'body', tone, render, children }: TextProps): ReactElement {
  const className = [
    resetStyles.box,
    textStyles.variant[camel(variant) as keyof typeof textStyles.variant],
    tone && textStyles.tone[tone],
  ]
    .filter(Boolean)
    .join(' ');

  return useRender({ defaultTagName: 'span', render, props: { className, children } });
}
