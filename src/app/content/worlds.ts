/**
 * Campaign curriculum: ten worlds, from bits on a wire to multi-stage incident response.
 * Content is data, not code — later phases attach missions/labs to these world ids.
 */
export const WORLD_IDS = ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9'] as const;
export type WorldId = (typeof WORLD_IDS)[number];

/** Minimum mastery (0..1) in a world before the next one unlocks. */
export const MASTERY_THRESHOLD = 0.8;

export interface World {
  readonly id: WorldId;
  readonly index: number;
  readonly title: string;
  readonly tagline: string;
  readonly briefing: string;
  readonly topics: readonly string[];
  readonly boss: string;
}

export const WORLDS: readonly World[] = [
  {
    id: 'w0',
    index: 0,
    title: 'Bootcamp: Signals & Bits',
    tagline: 'Before packets, there are bits. Learn to read them like an engineer.',
    briefing:
      'Every investigation ends at raw bytes. Here you learn binary, hex and the layered models that let you reason about any network.',
    topics: [
      'Binary and hexadecimal',
      'Bits, bytes and encoding',
      'What a network is',
      'OSI and TCP/IP models',
      'Encapsulation',
    ],
    boss: 'Decode a raw Ethernet frame by hand',
  },
  {
    id: 'w1',
    index: 1,
    title: 'The Link Layer',
    tagline: 'Frames, MAC addresses and the switches that move them.',
    briefing:
      'Most attacks inside a building start at Layer 2. Understand how switches learn and forward, and you will see why ARP is so easy to abuse.',
    topics: [
      'Ethernet frames',
      'MAC addresses',
      'Switching and CAM tables',
      'ARP',
      'VLANs and trunks',
      'Spanning Tree',
    ],
    boss: 'Stop a broadcast storm',
  },
  {
    id: 'w2',
    index: 2,
    title: 'Addressing',
    tagline: 'IPv4, subnetting and IPv6 — the grammar of every network.',
    briefing:
      'Bad addressing plans create flat networks, and flat networks let intruders walk anywhere. Design it right from the start.',
    topics: [
      'IPv4 addressing',
      'Subnetting and CIDR',
      'VLSM',
      'Private ranges',
      'IPv6 fundamentals',
    ],
    boss: 'Design the addressing plan for a 5-site company',
  },
  {
    id: 'w3',
    index: 3,
    title: 'Routing',
    tagline: 'How packets find their way between networks.',
    briefing:
      'Routing tables decide who can reach whom. A single wrong route can black-hole a company — or leak it to the internet.',
    topics: ['Routing tables', 'Static and default routes', 'OSPF concepts', 'BGP basics'],
    boss: 'Hunt down a routing loop and a black hole',
  },
  {
    id: 'w4',
    index: 4,
    title: 'Transport',
    tagline: 'TCP, UDP and ports: the conversations on top of IP.',
    briefing:
      'Scanners, floods and hijacks all play with TCP state. Learn the state machine and you will recognise them on sight.',
    topics: [
      'TCP handshake and states',
      'UDP',
      'Ports and sockets',
      'Windowing and retransmission',
    ],
    boss: 'Diagnose the mystery connection resets',
  },
  {
    id: 'w5',
    index: 5,
    title: 'Core Services',
    tagline: 'DHCP, DNS, NAT, HTTP and TLS — the services everyone trusts.',
    briefing:
      'Users trust whatever DHCP and DNS tell them. That trust is exactly what attackers target.',
    topics: ['DHCP', 'DNS', 'NAT and PAT', 'HTTP', 'TLS'],
    boss: 'Rebuild a broken branch office',
  },
  {
    id: 'w6',
    index: 6,
    title: 'Traffic Analysis',
    tagline: 'Read packet captures and spot what does not belong.',
    briefing:
      'You cannot defend what you cannot see. Learn to dissect captures, build baselines and spot anomalies.',
    topics: ['Packet captures', 'Protocol dissection', 'Flows and baselines', 'Spotting anomalies'],
    boss: 'Find the abnormal traffic in the capture',
  },
  {
    id: 'w7',
    index: 7,
    title: 'Defensive Architecture',
    tagline: 'Firewalls, segmentation and zero trust.',
    briefing:
      'Good architecture limits blast radius. Turn a flat, trusting network into one that contains intruders.',
    topics: ['ACLs and firewalls', 'Segmentation and DMZ', 'Zero trust', 'VPNs', 'IDS rules'],
    boss: 'Harden a flat network',
  },
  {
    id: 'w8',
    index: 8,
    title: 'Attack Anatomy',
    tagline: 'Simulated attacks: detect, trace to the root misconfiguration, mitigate.',
    briefing:
      'Every attack here exploits a networking mistake you have already studied. Identify it, analyse it, fix it and verify the fix — inside the simulator.',
    topics: [
      'Reconnaissance and scanning',
      'ARP spoofing',
      'Rogue DHCP',
      'DNS poisoning',
      'VLAN hopping',
      'SYN floods',
      'DNS tunnelling',
      'Lateral movement',
    ],
    boss: 'Detect, trace and contain a simulated intrusion',
  },
  {
    id: 'w9',
    index: 9,
    title: 'Incident Response',
    tagline: 'Real-world scale: timelines, containment and root cause.',
    briefing:
      'The final world combines everything. Reconstruct a multi-stage breach, contain it and write the report that stops it happening again.',
    topics: ['Kill chain', 'Building timelines', 'Containment', 'Root-cause reports'],
    boss: 'Investigate a multi-stage breach that began with an exposed service',
  },
];

export function findWorld(id: string | null | undefined): World | undefined {
  return WORLDS.find((world) => world.id === id);
}
