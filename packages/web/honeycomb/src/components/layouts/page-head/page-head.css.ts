import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { skeletonStyles } from '@graphql-hive/honeycomb-primitives/styles/skeleton.css';
import { style, styleVariants } from '@vanilla-extract/css';

const text = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', alignSelf: 'stretch' }),
]);

const title = style([resetStyles.box, layered({ color: vars.text.primary })]);

const body = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: vars.space[2],
  }),
]);

const lede = style([resetStyles.box, layered({ color: vars.text.secondary })]);

const line = style([resetStyles.box, layered({ display: 'flex', alignItems: 'center' })]);

export const pageHeadStyles = {
  head: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[4],
      // The width the head is drawn at: a headline in a wider column still breaks like a headline.
      maxWidth: '47.5rem',
    }),
  ]),

  overline: style([
    resetStyles.box,
    layered({ ...typography.overline, color: vars.text.tertiary }),
  ]),

  textSize: styleVariants({
    report: [text, layered({ gap: vars.space[3] })],
    hero: [text, layered({ gap: vars.space[5] })],
  }),

  titleStyle: styleVariants({
    'report-name': [title, layered(typography.display)],
    'report-statement': [title, layered(typography.voiceDisplay)],
    'hero-name': [title, layered(typography.displayHero)],
    'hero-statement': [title, layered(typography.voiceHero)],
  }),

  // As tall as the line, so the highlighter sits on the line's bottom edge as Figma draws it.
  highlight: style([
    resetStyles.box,
    layered({
      display: 'inline-block',
      color: 'inherit',
      backgroundColor: 'transparent',
      backgroundImage: `linear-gradient(${vars.fill.primary}, ${vars.fill.primary})`,
      backgroundRepeat: 'no-repeat',
      backgroundSize: '100% 0.25rem',
      backgroundPosition: '0 100%',
    }),
  ]),

  bodySize: styleVariants({
    report: [body, layered({ maxWidth: '42.5rem' })],
    hero: [body, layered({ maxWidth: '45rem' })],
  }),

  ledeSize: styleVariants({
    report: [lede, layered(typography.voiceLede)],
    hero: [lede, layered(typography.voiceTitle)],
  }),

  /** As tall as one line of the text it stands in for, so the head doesn't jump when the text arrives. */
  titleLine: styleVariants({
    'report-name': [line, layered({ height: typography.display.lineHeight })],
    'report-statement': [line, layered({ height: typography.voiceDisplay.lineHeight })],
    'hero-name': [line, layered({ height: typography.displayHero.lineHeight })],
    'hero-statement': [line, layered({ height: typography.voiceHero.lineHeight })],
  }),

  ledeLine: styleVariants({
    report: [line, layered({ height: typography.voiceLede.lineHeight })],
    hero: [line, layered({ height: typography.voiceTitle.lineHeight })],
  }),

  titleBar: style([
    skeletonStyles.bar,
    layered({ width: '26.25rem', maxWidth: '100%', height: '0.875rem' }),
  ]),

  ledeBar: style([
    skeletonStyles.bar,
    layered({ width: '35rem', maxWidth: '100%', height: '0.625rem' }),
  ]),
};
