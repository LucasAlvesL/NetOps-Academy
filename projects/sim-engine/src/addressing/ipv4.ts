import { SimError } from '../errors';

/** IPv4 address as an unsigned 32-bit integer (0 .. 2^32-1). */
export type Ipv4 = number;

/** An address together with its prefix length, e.g. 10.0.0.10/24. */
export interface Ipv4Cidr {
  readonly address: Ipv4;
  readonly prefix: number;
}

// Decimal octet without leading zeros ("010" is ambiguous: some tools read it as octal).
const OCTET = /^(0|[1-9]\d{0,2})$/;

export function parseIpv4(text: string): Ipv4 {
  const parts = text.trim().split('.');
  if (parts.length !== 4) throw invalidAddress(text);
  let value = 0;
  for (const part of parts) {
    if (!OCTET.test(part)) throw invalidAddress(text);
    const octet = Number(part);
    if (octet > 255) throw invalidAddress(text);
    value = value * 256 + octet;
  }
  return value;
}

export function isIpv4(text: string): boolean {
  try {
    parseIpv4(text);
    return true;
  } catch {
    return false;
  }
}

export function formatIpv4(ip: Ipv4): string {
  return [ip >>> 24, (ip >>> 16) & 255, (ip >>> 8) & 255, ip & 255].join('.');
}

export function prefixToMask(prefix: number): Ipv4 {
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    throw new SimError('invalid-address', `/${prefix} is not a valid prefix length (0-32)`);
  }
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}

/** Converts a dotted mask (255.255.255.0) to a prefix length; rejects non-contiguous masks. */
export function maskToPrefix(mask: Ipv4): number {
  let prefix = 0;
  while (prefix < 32 && ((mask >>> (31 - prefix)) & 1) === 1) prefix++;
  if (prefixToMask(prefix) !== mask >>> 0) {
    throw new SimError(
      'invalid-address',
      `${formatIpv4(mask)} is not a valid subnet mask (its 1-bits must be contiguous)`,
    );
  }
  return prefix;
}

export function parseCidr(text: string): Ipv4Cidr {
  const parts = text.trim().split('/');
  const [address, length] = parts;
  if (
    parts.length !== 2 ||
    address === undefined ||
    length === undefined ||
    !/^\d{1,2}$/.test(length)
  ) {
    throw new SimError(
      'invalid-address',
      `"${text}" is not a valid address/prefix (e.g. 10.0.0.10/24)`,
    );
  }
  const prefix = Number(length);
  prefixToMask(prefix);
  return { address: parseIpv4(address), prefix };
}

export function formatCidr(cidr: Ipv4Cidr): string {
  return `${formatIpv4(cidr.address)}/${cidr.prefix}`;
}

export function networkAddress(ip: Ipv4, prefix: number): Ipv4 {
  return (ip & prefixToMask(prefix)) >>> 0;
}

export function broadcastAddress(ip: Ipv4, prefix: number): Ipv4 {
  return (networkAddress(ip, prefix) | ~prefixToMask(prefix)) >>> 0;
}

/** True when `ip` is inside the subnet that `cidr` belongs to. */
export function inSubnet(ip: Ipv4, cidr: Ipv4Cidr): boolean {
  return networkAddress(ip, cidr.prefix) === networkAddress(cidr.address, cidr.prefix);
}

function invalidAddress(text: string): SimError {
  return new SimError('invalid-address', `"${text}" is not a valid IPv4 address`);
}
