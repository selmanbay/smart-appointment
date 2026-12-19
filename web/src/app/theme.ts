import { createTheme, type MantineColorsTuple } from '@mantine/core';
import classes from './theme.module.css';

// Monochrome charcoal/black accent palette (docs/design/UI_GUIDELINES.md, ADR-0013).
const accent: MantineColorsTuple = [
  '#f2f3f5',
  '#e3e5e8',
  '#c8ccd1',
  '#a5abb3',
  '#7e8691',
  '#5a616b',
  '#3c424a',
  '#14171a',
  '#0d0f12',
  '#050607',
];

export const theme = createTheme({
  primaryColor: 'accent',
  primaryShade: 7,
  colors: { accent },
  black: '#111315',
  fontFamily: '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
  fontFamilyMonospace: '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
  defaultRadius: 'sm',
  fontSizes: { xs: '12px', sm: '13px', md: '15px', lg: '18px', xl: '24px' },
  headings: {
    fontFamily: '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
    fontWeight: '600',
    sizes: {
      h1: { fontSize: '24px', lineHeight: '1.25' },
      h2: { fontSize: '18px', lineHeight: '1.35' },
      h3: { fontSize: '15px', lineHeight: '1.4' },
    },
  },
  other: { canvas: '#f7f7f8', line: '#e4e6e8', dimmed: '#606770' },
  components: {
    Button: { defaultProps: { radius: 'sm' } },
    Paper: { defaultProps: { radius: 'sm' } },
    Badge: { defaultProps: { radius: 'sm', variant: 'light' } },
    TextInput: { classNames: { input: classes.tabularInput } },
    RadioCard: { classNames: { card: classes.radioCard } },
    Chip: { classNames: { root: classes.chipRoot, label: classes.chipLabel } },
  },
});
