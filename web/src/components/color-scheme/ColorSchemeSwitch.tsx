import { Switch, useComputedColorScheme, useMantineColorScheme } from '@mantine/core';
import { IconMoon, IconSun } from '@tabler/icons-react';

/** Light or dark for this browser; Mantine remembers the choice. */
export function ColorSchemeSwitch(): React.JSX.Element {
  const isDark = useComputedColorScheme('light') === 'dark';
  const { setColorScheme } = useMantineColorScheme();
  return (
    <Switch
      size="md"
      flex="none"
      withThumbIndicator={false}
      onLabel={<IconMoon size={15} aria-hidden />}
      offLabel={<IconSun size={15} aria-hidden />}
      checked={isDark}
      onChange={() => {
        setColorScheme(isDark ? 'light' : 'dark');
      }}
      aria-label="Dark mode"
    />
  );
}
