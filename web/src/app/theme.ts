import { createTheme, type CSSVariablesResolver } from '@mantine/core';
import {
  DARK_RAMPS,
  DARK_SURFACES,
  LIGHT_RAMPS,
  toRampVariables,
  toVariantVariables,
} from './palette';
import classes from './theme.module.css';

// The only place for visual values (docs/design/UI_GUIDELINES.md, ADR-0013).
const FONT_FAMILY = '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, system-ui, sans-serif';

/** Panels open and close at once. */
const NO_TRANSITION = { duration: 0 };

export const theme = createTheme({
  primaryColor: 'accent',
  primaryShade: { light: 7, dark: 5 },
  colors: { ...LIGHT_RAMPS, dark: DARK_SURFACES },
  black: '#1d1f1d',
  fontFamily: FONT_FAMILY,
  fontFamilyMonospace: FONT_FAMILY,
  // Corners grow with the size of the element: controls sm, rows md, blocks lg, buttons are pills.
  radius: { xs: '4px', sm: '8px', md: '12px', lg: '16px', xl: '100px' },
  defaultRadius: 'sm',
  cursorType: 'pointer',
  respectReducedMotion: true,
  activeClassName: classes.pressable,
  fontSizes: { xs: '12px', sm: '14px', md: '16px', lg: '19px', xl: '26px' },
  headings: {
    fontFamily: FONT_FAMILY,
    fontWeight: '600',
    textWrap: 'balance',
    sizes: {
      h1: { fontSize: '32px', lineHeight: '1.15' },
      h2: { fontSize: '20px', lineHeight: '1.3' },
      h3: { fontSize: '16px', lineHeight: '1.4' },
    },
  },
  components: {
    ActionIcon: { defaultProps: { radius: 'xl' }, classNames: { root: classes.actionIcon } },
    Badge: {
      defaultProps: { radius: 'xl', variant: 'light' },
      classNames: { root: classes.badge },
    },
    Button: {
      defaultProps: { radius: 'xl' },
      classNames: { root: classes.button, label: classes.buttonLabel },
    },
    Chip: {
      defaultProps: { radius: 'xl', variant: 'filled' },
      classNames: {
        root: classes.chipRoot,
        label: classes.chipLabel,
        iconWrapper: classes.chipIcon,
      },
    },
    Collapse: { defaultProps: { transitionDuration: 0 } },
    Menu: { defaultProps: { radius: 'md', shadow: 'md', transitionProps: NO_TRANSITION } },
    Modal: {
      defaultProps: {
        radius: 'lg',
        overlayProps: { backgroundOpacity: 0.45 },
        transitionProps: NO_TRANSITION,
      },
      classNames: { title: classes.modalTitle },
    },
    Paper: { defaultProps: { radius: 'md' } },
    PasswordInput: { defaultProps: { size: 'md' } },
    Rating: { defaultProps: { color: 'gray.7' } },
    Popover: { defaultProps: { transitionProps: NO_TRANSITION } },
    SegmentedControl: {
      defaultProps: { radius: 'xl', withItemsBorders: false, transitionDuration: 0 },
      classNames: { label: classes.segmentLabel },
    },
    Tabs: {
      defaultProps: { variant: 'none' },
      classNames: { list: classes.tabList, tab: classes.tab },
    },
    TextInput: { classNames: { input: classes.tabularInput } },
    UnstyledButton: { classNames: { root: classes.surfaceButton } },
  },
});

const COLOR_NAMES = Object.keys(LIGHT_RAMPS);

/** Page colours per scheme. Mantine's own dimmed grey is below the 4.5:1 contrast minimum. */
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    ...toVariantVariables(COLOR_NAMES),
    '--app-line': LIGHT_RAMPS.gray[3],
    '--app-line-strong': LIGHT_RAMPS.gray[5],
    '--mantine-color-dimmed': LIGHT_RAMPS.gray[7],
    '--mantine-color-default-border': LIGHT_RAMPS.gray[3],
  },
  dark: {
    ...toRampVariables(DARK_RAMPS),
    ...toVariantVariables(COLOR_NAMES),
    '--app-line': DARK_RAMPS.gray[3],
    '--app-line-strong': DARK_RAMPS.gray[5],
    '--mantine-color-dimmed': DARK_SURFACES[2],
    '--mantine-color-default-border': DARK_RAMPS.gray[3],
    '--mantine-color-anchor': DARK_RAMPS.accent[7],
    '--mantine-primary-color-filled': '#9e4f7e',
    '--mantine-primary-color-filled-hover': '#ad5a8b',
    '--mantine-color-accent-filled': '#9e4f7e',
    '--mantine-color-accent-filled-hover': '#ad5a8b',
    '--mantine-color-red-filled': '#a43a41',
    '--mantine-color-red-filled-hover': '#b4474e',
  },
});
