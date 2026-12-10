const UUID_VERSION_BYTE = 6;
const UUID_VARIANT_BYTE = 8;
const UUID_GROUPS = [4, 2, 2, 2, 6];

function withUuidBits(byte: number, index: number): number {
  if (index === UUID_VERSION_BYTE) {
    return (byte & 0x0f) | 0x40;
  }
  if (index === UUID_VARIANT_BYTE) {
    return (byte & 0x3f) | 0x80;
  }
  return byte;
}

export function newClientId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = Uint8Array.from(crypto.getRandomValues(new Uint8Array(16)), withUuidBits);
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'));
  let offset = 0;
  return UUID_GROUPS.map((size) => {
    const group = hex.slice(offset, offset + size).join('');
    offset += size;
    return group;
  }).join('-');
}
