import {
  broadcastAddress,
  formatIpv4,
  networkAddress,
  parseIpv4,
  prefixToMask,
} from '@netops/sim-engine/addressing/ipv4';
import { ExplainWidget } from './mission.model';

/** Place values of one octet, most significant first. */
export const BIT_VALUES: readonly number[] = [128, 64, 32, 16, 8, 4, 2, 1];

export function bitsOf(value: number): readonly boolean[] {
  return BIT_VALUES.map((v) => (value & v) !== 0);
}

export function valueOf(bits: readonly boolean[]): number {
  return bits.reduce((sum, on, i) => sum + (on ? (BIT_VALUES[i] ?? 0) : 0), 0);
}

export interface SubnetFacts {
  readonly address: string;
  readonly prefix: number;
  readonly mask: string;
  readonly network: string;
  readonly broadcast: string;
  /** Usable host addresses (/31 and /32 have no network/broadcast split here: 0 usable). */
  readonly hosts: number;
  /** 32 characters, '1' for network bits. */
  readonly maskBits: string;
  /** The address in binary, dotted per octet. */
  readonly addressBinary: string;
}

export function subnetFacts(address: string, prefix: number): SubnetFacts {
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    throw new RangeError(`Prefix must be 0-32, got ${prefix}`);
  }
  const ip = parseIpv4(address);
  const binary = (ip >>> 0).toString(2).padStart(32, '0');
  return {
    address,
    prefix,
    mask: formatIpv4(prefixToMask(prefix)),
    network: formatIpv4(networkAddress(ip, prefix)),
    broadcast: formatIpv4(broadcastAddress(ip, prefix)),
    hosts: prefix >= 31 ? 0 : 2 ** (32 - prefix) - 2,
    maskBits: '1'.repeat(prefix) + '0'.repeat(32 - prefix),
    addressBinary: [0, 8, 16, 24].map((i) => binary.slice(i, i + 8)).join('.'),
  };
}

/** Whether the student must interact with a widget before moving on. */
export function needsInteraction(widget: ExplainWidget | undefined): boolean {
  if (!widget) return false;
  switch (widget.kind) {
    case 'scenario':
      return widget.beats.length > 0;
    case 'bits':
    case 'subnet':
      return widget.target !== undefined;
    case 'packet-walk':
      return widget.hops.length > 1;
    case 'header':
      return widget.fields.length > 0;
    case 'table':
      return widget.rows.length > 0;
  }
}
