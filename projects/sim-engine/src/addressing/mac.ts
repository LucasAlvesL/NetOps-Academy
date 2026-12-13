import { SimError } from '../errors';
import { Rng } from '../rng';

/** MAC address in canonical form: lower-case, colon-separated ("02:1a:2b:3c:4d:5e"). */
export type Mac = string & { readonly __brand: 'Mac' };

export const BROADCAST_MAC = 'ff:ff:ff:ff:ff:ff' as Mac;
export const ZERO_MAC = '00:00:00:00:00:00' as Mac;

const SEPARATED = /^[0-9a-f]{2}([:-])[0-9a-f]{2}(\1[0-9a-f]{2}){4}$/;
const CISCO_DOTTED = /^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/;

/** Accepts 02:1a:2b:3c:4d:5e, 02-1A-2B-3C-4D-5E and Cisco 021a.2b3c.4d5e. */
export function parseMac(text: string): Mac {
  const value = text.trim().toLowerCase();
  if (!SEPARATED.test(value) && !CISCO_DOTTED.test(value)) {
    throw new SimError('invalid-address', `"${text}" is not a valid MAC address`);
  }
  return fromHex(value.replace(/[:.-]/g, ''));
}

export function macFromOctets(octets: readonly number[]): Mac {
  if (octets.length !== 6 || octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) {
    throw new SimError('invalid-address', 'A MAC address needs exactly 6 octets (0-255)');
  }
  return fromHex(octets.map((o) => o.toString(16).padStart(2, '0')).join(''));
}

/** Group bit set: broadcast and multicast frames are flooded by switches. */
export function isMulticastMac(mac: Mac): boolean {
  return (parseInt(mac.slice(0, 2), 16) & 1) === 1;
}

/** Random locally administered unicast MAC (02:xx:...), reproducible from the seed. */
export function randomMac(rng: Rng): Mac {
  const octets = Array.from({ length: 6 }, () => rng.int(0, 255));
  octets[0] = ((octets[0] ?? 0) & 0xfc) | 0x02;
  return macFromOctets(octets);
}

/** Cisco IOS notation, as printed by `show mac address-table`. */
export function formatMacCisco(mac: Mac): string {
  const hex = mac.replaceAll(':', '');
  return `${hex.slice(0, 4)}.${hex.slice(4, 8)}.${hex.slice(8)}`;
}

function fromHex(hex: string): Mac {
  const pairs: string[] = [];
  for (let i = 0; i < 12; i += 2) pairs.push(hex.slice(i, i + 2));
  return pairs.join(':') as Mac;
}
