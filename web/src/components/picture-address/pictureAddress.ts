/** The addresses the API accepts: https, or a path on this site (api/openapi.yaml). */
const PICTURE_ADDRESS_PATTERN = /^https:\/\/\S+$|^\/[^/\s]\S*$/;
const MAX_PICTURE_ADDRESS_LENGTH = 500;

/** Empty is fine too: it means no picture. */
export function isPictureAddressValid(address: string): boolean {
  return (
    address === '' ||
    (address.length <= MAX_PICTURE_ADDRESS_LENGTH && PICTURE_ADDRESS_PATTERN.test(address))
  );
}
