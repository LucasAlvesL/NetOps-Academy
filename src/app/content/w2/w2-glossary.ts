import type { GlossaryEntry } from '../../learning/mission.model';

/** Plain-language definitions for the terms linked with [[term]] in World 2. */
export const W2_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'subnet',
    short:
      'A smaller network made by cutting a bigger range of addresses into pieces. Hosts in the same subnet talk directly; between subnets you need a router.',
    analogy: 'Like one street inside a town.',
  },
  {
    term: 'subnet mask',
    short:
      'Another way to write the prefix length: 1s for network bits, 0s for host bits, written like an address. /24 is `255.255.255.0`.',
  },
  {
    term: 'network address',
    short:
      'The first address of a subnet (all host bits 0). It names the subnet itself and is not given to a host.',
    analogy: 'Like the name of a street, not a house on it.',
  },
  {
    term: 'broadcast address',
    short:
      'The last address of a subnet (all host bits 1). A packet sent there reaches every host in the subnet.',
  },
  {
    term: 'default gateway',
    short:
      'The router address a host sends everything to when the destination is not in its own subnet.',
    analogy: 'Like the post box at the end of your street.',
  },
  {
    term: 'routing table',
    short:
      'The list a router (or host) keeps of networks it can reach and where to send packets for each one.',
    analogy: 'Like the signs at a road junction.',
  },
  {
    term: 'private address',
    short:
      'An address from 10.0.0.0/8, 172.16.0.0/12 or 192.168.0.0/16. Anyone can use them inside their own network, but they are not carried on the internet.',
    analogy: 'Like room numbers in a hotel: many hotels have a room 12.',
  },
  {
    term: 'public address',
    short: 'An address that is unique on the whole internet and can be reached from anywhere.',
    analogy: 'Like a full postal address with country and city.',
  },
  {
    term: 'nat',
    short:
      'Network Address Translation: a router swaps private addresses for its public address on the way out, and swaps them back for the replies.',
    analogy: 'Like a hotel reception that sends letters out under the hotel’s address.',
  },
  {
    term: 'ipv6',
    short: 'The newer version of IP, with 128-bit addresses written in hex, like `2001:db8::1`.',
  },
];
