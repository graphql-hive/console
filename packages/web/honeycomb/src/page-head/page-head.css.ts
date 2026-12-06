import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';
import { skeletonStyles } from '../styles/skeleton.css';

const head = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: vars.space[4],
    // The width the head is drawn at: a headline in a wider column still breaks like a headline.
    maxWidth: '47.5rem',
  }),
]);

const overline = style([
  resetStyles.box,
  layered({ ...typography.overline, color: vars.text.tertiary }),
]);

const text = style([
  resetStyles.box,
  layered({ display: 'flex', flexDirection: 'column', alignSelf: 'stretch' }),
]);

const textSize = styleVariants({
  report: [text, layered({ gap: vars.space[3] })],
  hero: [text, layered({ gap: vars.space[5] })],
});

const title = style([resetStyles.box, layered({ color: vars.text.primary })]);

const titleStyle = styleVariants({
  'report-name': [title, layered(typography.display)],
  'report-statement': [title, layered(typography.voiceDisplay)],
  'hero-name': [title, layered(typography.displayHero)],
  'hero-statement': [title, layered(typography.voiceHero)],
});

const body = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: vars.space[2],
  }),
]);

const bodySize = styleVariants({
  report: [body, layered({ maxWidth: '42.5rem' })],
  hero: [body, layered({ maxWidth: '45rem' })],
});

const lede = style([resetStyles.box, layered({ color: vars.text.secondary })]);

const ledeSize = styleVariants({
  report: [lede, layered(typography.voiceLede)],
  hero: [lede, layered(typography.voiceTitle)],
});

const line = style([resetStyles.box, layered({ display: 'flex', alignItems: 'center' })]);

/** As tall as one line of the text it stands in for, so the head doesn't jump when the text arrives. */
const titleLine = styleVariants({
  'report-name': [line, layered({ height: typography.display.lineHeight })],
  'report-statement': [line, layered({ height: typography.voiceDisplay.lineHeight })],
  'hero-name': [line, layered({ height: typography.displayHero.lineHeight })],
  'hero-statement': [line, layered({ height: typography.voiceHero.lineHeight })],
});

const ledeLine = styleVariants({
  report: [line, layered({ height: typography.voiceLede.lineHeight })],
  hero: [line, layered({ height: typography.voiceTitle.lineHeight })],
});

const titleBar = style([
  skeletonStyles.bar,
  layered({ width: '26.25rem', maxWidth: '100%', height: '0.875rem' }),
]);

const ledeBar = style([
  skeletonStyles.bar,
  layered({ width: '35rem', maxWidth: '100%', height: '0.625rem' }),
]);

export const pageHeadStyles = {
  head,
  overline,
  textSize,
  titleStyle,
  bodySize,
  ledeSize,
  titleLine,
  ledeLine,
  titleBar,
  ledeBar,
};
