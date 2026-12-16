export const isBracketed = (address: string): boolean =>
  address.startsWith("[") && address.endsWith("]");

export const unwrapIpv6 = (address: string): string =>
  isBracketed(address) ? address.slice(1, -1) : address;

export const wrapIpv6 = (address: string): string =>
  address.includes(":") && !isBracketed(address) ? `[${address}]` : address;
