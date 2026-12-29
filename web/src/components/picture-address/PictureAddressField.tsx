import { Button, Group, Stack, TextInput } from '@mantine/core';
import type { ReactNode } from 'react';
import { isPictureAddressValid } from './pictureAddress';

interface PictureAddressFieldProps {
  /** What the picture is: "Photo", "Logo". */
  name: string;
  /** Empty for no picture. */
  address: string;
  onChange: (address: string) => void;
  /** Draws the picture; null while there is none or its address is not valid. */
  renderPreview: (address: string | null) => ReactNode;
}

/** The address of a picture with a preview of it. */
export function PictureAddressField({
  name,
  address,
  onChange,
  renderPreview,
}: Readonly<PictureAddressFieldProps>): React.JSX.Element {
  const isValid = isPictureAddressValid(address);
  return (
    <Group align="flex-start" wrap="nowrap" gap="md">
      {renderPreview(isValid && address !== '' ? address : null)}
      <Stack gap="xs" flex={1} align="flex-start">
        <TextInput
          w="100%"
          label={`${name} address`}
          placeholder="https://"
          value={address}
          error={isValid ? undefined : 'Enter an address that starts with https://'}
          onChange={(event) => {
            onChange(event.currentTarget.value.trim());
          }}
        />
        <Button
          variant="default"
          size="sm"
          aria-label={`Remove ${name.toLowerCase()}`}
          disabled={address === ''}
          onClick={() => {
            onChange('');
          }}
        >
          Remove
        </Button>
      </Stack>
    </Group>
  );
}
