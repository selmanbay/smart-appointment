import type { MantineColorsTuple } from '@mantine/core';

type Ramps = Readonly<Record<string, MantineColorsTuple>>;

// Step numbers are roles, not lightness: 0-2 backgrounds, 4-5 marks, 7-9 text. Both ramps use the
// same numbers for the same job, so a screen written once works in light and dark.

/** Plum for actions and choices, neutrals for everything else, the rest only for statuses. */
export const LIGHT_RAMPS = {
  accent: [
    '#faf2f6',
    '#f5e4ed',
    '#edcbdd',
    '#dfa5c5',
    '#c474a2',
    '#a24c80',
    '#823564',
    '#63234b',
    '#4a1937',
    '#2e0e22',
  ],
  green: [
    '#e9faec',
    '#d2f4d9',
    '#a9e7b9',
    '#75d291',
    '#43b16a',
    '#328d52',
    '#1f6f3d',
    '#16542d',
    '#0b3d1f',
    '#062612',
  ],
  yellow: [
    '#fff5e1',
    '#ffebc3',
    '#ffdb93',
    '#fdc649',
    '#e4ae28',
    '#b98e27',
    '#916e1b',
    '#6e5314',
    '#523d0e',
    '#362808',
  ],
  orange: [
    '#fff1ec',
    '#ffe3d8',
    '#fec8b3',
    '#fca07c',
    '#e77140',
    '#c74c09',
    '#9c3a06',
    '#772a02',
    '#591c00',
    '#391101',
  ],
  red: [
    '#fff1f0',
    '#ffe2df',
    '#ffc6c1',
    '#fe9b95',
    '#ef6663',
    '#d2383d',
    '#aa1d27',
    '#83131b',
    '#610e13',
    '#3d090b',
  ],
  gray: [
    '#f6f7f6',
    '#eeefed',
    '#e4e5e2',
    '#d5d7d3',
    '#bcbfba',
    '#8d908b',
    '#6d6f6b',
    '#565855',
    '#3c3e3b',
    '#1d1f1d',
  ],
} as const satisfies Ramps;

export const DARK_RAMPS = {
  accent: [
    '#38222f',
    '#46293a',
    '#5f354e',
    '#814568',
    '#b05c8e',
    '#cc79a9',
    '#db97bd',
    '#e8b4d0',
    '#f2cfe2',
    '#f7e8f0',
  ],
  green: [
    '#1d2f21',
    '#223b29',
    '#2b4e35',
    '#366945',
    '#478f5e',
    '#60ac76',
    '#7ec290',
    '#9fd5ac',
    '#c1e6c9',
    '#dff3e3',
  ],
  yellow: [
    '#352b18',
    '#42351a',
    '#57451f',
    '#7a5f22',
    '#b68f36',
    '#d6aa49',
    '#e9bd63',
    '#f3cf86',
    '#f9e0ae',
    '#fdefd2',
  ],
  orange: [
    '#3b231a',
    '#4a2b1f',
    '#643726',
    '#8a472c',
    '#c05c32',
    '#da7b55',
    '#e69a7d',
    '#f1b6a0',
    '#f9d1c1',
    '#fde8e0',
  ],
  red: [
    '#3e2121',
    '#4d2828',
    '#693233',
    '#903f42',
    '#c75157',
    '#e17174',
    '#ed9392',
    '#f6b1b0',
    '#facecd',
    '#fde7e6',
  ],
  gray: [
    '#212221',
    '#2a2b2a',
    '#353735',
    '#444644',
    '#5a5d5a',
    '#858885',
    '#a6a9a6',
    '#c0c3c0',
    '#d8dad8',
    '#ecedec',
  ],
} as const satisfies Ramps;

/** Mantine's own dark steps: 0 text, 2 dimmed text, 4 borders, 6 controls, 7 surfaces. */
export const DARK_SURFACES: MantineColorsTuple = [
  '#ebeceb',
  '#d3d5d3',
  '#acafac',
  '#7f827f',
  '#3e403e',
  '#333533',
  '#282a28',
  '#181918',
  '#101110',
  '#090a09',
];

/** Mantine derives these from fixed steps that do not follow the roles above. */
export function toVariantVariables(names: readonly string[]): Record<string, string> {
  return Object.fromEntries(
    names.flatMap((name) => {
      const prefix = `--mantine-color-${name}`;
      return [
        [`${prefix}-text`, `var(${prefix}-7)`],
        [`${prefix}-light`, `var(${prefix}-1)`],
        [`${prefix}-light-hover`, `var(${prefix}-2)`],
        [`${prefix}-light-color`, `var(${prefix}-8)`],
        [`${prefix}-outline`, `var(${prefix}-6)`],
      ];
    }),
  );
}

/** Rewrites every numbered step, because Mantine keeps them equal in both schemes. */
export function toRampVariables(ramps: Ramps): Record<string, string> {
  return Object.fromEntries(
    Object.entries(ramps).flatMap(([name, steps]) =>
      steps.map((step, index) => [`--mantine-color-${name}-${String(index)}`, step]),
    ),
  );
}
