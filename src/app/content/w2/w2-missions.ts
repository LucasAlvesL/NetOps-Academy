import { Concept, Mission } from '../../learning/mission.model';

/**
 * World 2 — Addressing: IPv4 structure, subnetting, the local-or-remote decision, private ranges,
 * IPv6 basics, and a boss mission that brings a new subnet online through a router.
 */

export const W2_CONCEPTS: readonly Concept[] = [
  {
    id: 'w2-ipv4',
    worldId: 'w2',
    title: 'IPv4 addresses and masks',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w2-ipv4-r1',
        conceptId: 'w2-ipv4',
        prompt: 'What is the network address of 172.16.40.9/24?',
        answer: {
          type: 'text',
          accept: ['172.16.40.0'],
          misconceptions: [
            { match: ['172.16.0.0'], feedback: 'That would be a /16. A /24 keeps three octets.' },
          ],
          placeholder: 'a.b.c.d',
        },
        hints: [
          'A /24 means the first 24 bits are the network part.',
          '24 bits is three whole octets.',
          'Keep the network octets and set the host octet to zero.',
        ],
        explanation: 'The first three octets are the network; host bits zero: 172.16.40.0.',
      },
      {
        kind: 'question',
        id: 'w2-ipv4-r2',
        conceptId: 'w2-ipv4',
        prompt: 'How many addresses in a /24 can be assigned to hosts?',
        answer: {
          type: 'number',
          value: 254,
          misconceptions: [
            { match: ['256'], feedback: 'Two addresses in every subnet are reserved.' },
            { match: ['255'], feedback: 'Two addresses are reserved, not one.' },
          ],
        },
        hints: [
          'How many host bits does a /24 leave?',
          '8 host bits give 2⁸ addresses.',
          'Subtract the network address and the broadcast address.',
        ],
        explanation: '2⁸ = 256 addresses, minus the network and broadcast addresses: 254.',
      },
    ],
  },
  {
    id: 'w2-subnetting',
    worldId: 'w2',
    title: 'Subnetting',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w2-subnetting-r1',
        conceptId: 'w2-subnetting',
        prompt: 'How many usable host addresses does a /28 subnet have?',
        answer: {
          type: 'number',
          value: 14,
          misconceptions: [{ match: ['16'], feedback: 'Remember the two reserved addresses.' }],
        },
        hints: [
          'How many host bits are left after 28 network bits?',
          '4 host bits give 2⁴ addresses.',
          'Subtract the network and broadcast addresses.',
        ],
        explanation: '32 − 28 = 4 host bits, 2⁴ = 16 addresses, 16 − 2 = 14 usable.',
      },
      {
        kind: 'question',
        id: 'w2-subnetting-r2',
        conceptId: 'w2-subnetting',
        prompt: 'Which subnet mask in dotted decimal is a /27?',
        answer: {
          type: 'text',
          accept: ['255.255.255.224'],
          misconceptions: [
            { match: ['255.255.255.240'], feedback: 'That is a /28: one bit too many.' },
            { match: ['255.255.255.192'], feedback: 'That is a /26: one bit too few.' },
          ],
          placeholder: 'a.b.c.d',
        },
        hints: [
          'The first three octets are all ones. How many bits are left for the last octet?',
          'The last octet has 3 network bits: 1110 0000.',
          'Add the place values of those three bits: 128 + 64 + ...',
        ],
        explanation: '27 − 24 = 3 bits in the last octet: 128 + 64 + 32 = 224.',
      },
    ],
  },
  {
    id: 'w2-local-remote',
    worldId: 'w2',
    title: 'Local or remote: masks and gateways',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w2-local-remote-r1',
        conceptId: 'w2-local-remote',
        prompt:
          'A host 10.5.1.20/24 sends to 10.5.2.40. Does it send directly on the LAN or to its default gateway?',
        answer: {
          type: 'choice',
          correct: 'gateway',
          options: [
            {
              id: 'direct',
              text: 'Directly on the LAN',
              feedback: 'Compare the first three octets. With a /24 they must all match.',
            },
            { id: 'gateway', text: 'To its default gateway' },
          ],
        },
        hints: [
          'The host compares the network part of both addresses.',
          'With a /24 the network part is the first three octets.',
          'Is the third octet the same?',
        ],
        explanation:
          '10.5.1.0/24 and 10.5.2.0/24 are different networks, so the host sends the packet to its gateway.',
      },
      {
        kind: 'question',
        id: 'w2-local-remote-r2',
        conceptId: 'w2-local-remote',
        prompt:
          'A host has an IP address and mask but no default gateway. What happens when it pings an address on another network?',
        answer: {
          type: 'choice',
          correct: 'unreachable',
          options: [
            { id: 'unreachable', text: 'It fails at once: Network is unreachable' },
            {
              id: 'arp',
              text: 'It ARPs for the remote address directly',
              feedback: 'Hosts only ARP for addresses they consider local.',
            },
            {
              id: 'switch',
              text: 'The switch routes it',
              feedback: 'A plain switch has no idea what IP addresses are.',
            },
          ],
        },
        hints: [
          'The destination is not local. Who would the host hand the packet to?',
          'Without a gateway, the routing table has no entry that matches.',
          'The host does not even send a frame.',
        ],
        explanation:
          'No route matches, so the host refuses to send: “connect: Network is unreachable”.',
      },
    ],
  },
  {
    id: 'w2-ranges',
    worldId: 'w2',
    title: 'Private ranges and IPv6',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w2-ranges-r1',
        conceptId: 'w2-ranges',
        prompt: 'Which of these addresses is private (RFC 1918)?',
        answer: {
          type: 'choice',
          correct: 'b',
          options: [
            {
              id: 'a',
              text: '172.32.0.5',
              feedback: 'The private 172 block ends at 172.31.255.255.',
            },
            { id: 'b', text: '172.20.14.3' },
            {
              id: 'c',
              text: '192.169.1.1',
              feedback: 'Only 192.168.0.0/16 is private. 192.169 is public.',
            },
          ],
        },
        hints: [
          'There are three private blocks: one starts with 10, one with 172, one with 192.168.',
          'The 172 block is a /12.',
          'It covers 172.16.0.0 to 172.31.255.255.',
        ],
        explanation:
          'The RFC 1918 ranges are 10.0.0.0/8, 172.16.0.0/12 (172.16–172.31) and 192.168.0.0/16.',
      },
      {
        kind: 'question',
        id: 'w2-ranges-r2',
        conceptId: 'w2-ranges',
        prompt: 'How many bits long is an IPv6 address?',
        answer: {
          type: 'number',
          value: 128,
          misconceptions: [{ match: ['64'], feedback: '64 bits is the usual host part of one.' }],
        },
        hints: [
          'An IPv6 address is written as 8 groups.',
          'Each group is 4 hex digits.',
          '8 groups × 16 bits.',
        ],
        explanation: '8 groups of 16 bits = 128 bits.',
      },
    ],
  },
];

export const W2_MISSIONS: readonly Mission[] = [
  {
    id: 'w2-m1-ipv4',
    worldId: 'w2',
    title: 'Anatomy of an Address',
    summary: 'Network part, host part, the mask that divides them, and the reserved addresses.',
    minutes: 12,
    goals: [
      'You will be able to split an address like `192.168.10.77/24` into its network part and its host part.',
      'You will be able to turn a prefix like /24 into a subnet mask like `255.255.255.0`.',
      'You will be able to find the network address and the broadcast address of a subnet.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-ipv4',
        conceptId: 'w2-ipv4',
        title: 'Inside an IPv4 address',
        cards: [
          {
            text: 'Why this matters: your laptop says “connected”, but some websites or printers do not work. Very often the cause is the address settings. To read them, you must understand what the numbers in an address mean. That is this mission.',
          },
          {
            text: 'An [[ip address]] (version 4, called IPv4) is 32 bits. We write it as four normal numbers with dots between them, like `192.168.10.77`. Each number is one byte (an [[octet]]), so it runs from 0 to 255. Build the last one, 77, in binary.',
            widget: {
              kind: 'bits',
              target: 77,
            },
          },
          {
            text: 'An address has two parts, like a street name and a house number. The first part names the network. The rest names the host inside it. The [[prefix length]], such as /24, says how many bits from the left belong to the network part.',
            widget: {
              kind: 'subnet',
              address: '192.168.10.77',
              prefix: 24,
            },
          },
          {
            text: 'The same split can be written as a [[subnet mask]]: 1s for network bits, 0s for host bits, written like an address. /24 is `255.255.255.0`: 24 ones, then 8 zeros. Move the slider to /26 and watch the mask, the network and the number of hosts change.',
            widget: {
              kind: 'subnet',
              address: '192.168.10.77',
              prefix: 24,
              target: 26,
            },
          },
          {
            text: 'Two addresses in every [[subnet]] are kept aside. The [[network address]] (all host bits 0) is the name of the subnet itself. The [[broadcast address]] (all host bits 1) reaches every host in it. Everything in between can be given to hosts.',
            check: {
              prompt: 'In `192.168.10.0/24`, what is the broadcast address?',
              options: [
                {
                  id: 'b255',
                  text: '192.168.10.255',
                },
                {
                  id: 'b0',
                  text: '192.168.10.0',
                  feedback: 'All host bits 0 gives the subnet’s own name, not its broadcast.',
                },
                {
                  id: 'b254',
                  text: '192.168.10.254',
                  feedback:
                    'That is the last address you can give to a host. One more address is reserved after it.',
                },
              ],
              correct: 'b255',
              why: 'With 8 host bits all set to 1, the last octet is 255.',
            },
          },
          {
            text: 'Watch the network part at work. hosta (`172.16.5.40/24`) pings hostb (`172.16.5.9`), which has the same network part, 172.16.5. Then it pings hostc (`172.16.6.9`), which does not. Same switch, same cables: only the addresses differ. Watch which ping gets an answer.',
            widget: {
              kind: 'scenario',
              title: 'Same network or not?',
              scenario: {
                seed: 201,
                devices: [
                  { kind: 'switch', id: 'sw1', name: 'SW-LAB' },
                  { kind: 'host', id: 'hosta', ip: '172.16.5.40/24' },
                  { kind: 'host', id: 'hostb', ip: '172.16.5.9/24' },
                  { kind: 'host', id: 'hostc', ip: '172.16.6.9/24' },
                ],
                links: [
                  { a: 'hosta:eth0', b: 'sw1:Fa0/1' },
                  { a: 'hostb:eth0', b: 'sw1:Fa0/2' },
                  { a: 'hostc:eth0', b: 'sw1:Fa0/3' },
                ],
              },
              beats: [
                {
                  device: 'hosta',
                  command: 'ping -c 1 172.16.5.9',
                  caption:
                    '172.16.5.9 has the same network part, so hosta delivers it directly: an ARP request to find hostb, its reply, then the echo request and the echo reply.',
                },
                {
                  device: 'hosta',
                  command: 'ping -c 1 172.16.6.9',
                  caption:
                    '172.16.6.9 is in a different network. hosta has no gateway, so it refuses to send anything at all: no frame leaves, even though hostc is on the same switch.',
                },
                {
                  device: 'hosta',
                  command: 'ip neigh',
                  caption:
                    'hosta only ever learned hostb’s MAC address. The address, not the cabling, decides who is a neighbour.',
                },
              ],
              watch: [{ device: 'hosta', table: 'arp' }],
            },
          },
          {
            text: 'Recap. An IPv4 address is 4 bytes, and the prefix (or mask) splits it into a network part and a host part. In each subnet, the first address names the network and the last one is the broadcast. Get the split wrong and hosts make the wrong delivery decisions, as you will see later in this world.',
            check: {
              prompt:
                'A /24 subnet has 8 host bits. How many hosts can you actually configure in it?',
              options: [
                {
                  id: 'o256',
                  text: '256',
                  feedback: 'That counts every address, including the two reserved ones.',
                },
                {
                  id: 'o255',
                  text: '255',
                  feedback: 'Only one reserved address is removed here. How many are there?',
                },
                { id: 'o254', text: '254' },
                {
                  id: 'o253',
                  text: '253',
                  feedback:
                    'The router’s own address is a normal host address: it does not count as reserved.',
                },
              ],
              correct: 'o254',
              why: '8 host bits give 2⁸ = 256 addresses. The network address and the broadcast address are reserved, leaving 254 for hosts, usually including the router.',
            },
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-read-address',
        conceptId: 'w2-ipv4',
        title: 'Try it: read a host’s address',
        objective:
          'Use the Linux tools on hosta to see its address, prefix, broadcast address and network, then prove a neighbour is local.',
        scenario: {
          seed: 202,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-LAB' },
            { kind: 'host', id: 'hosta', ip: '172.16.5.40/24' },
            { kind: 'host', id: 'hostb', ip: '172.16.5.9/24' },
          ],
          links: [
            { a: 'hosta:eth0', b: 'sw1:Fa0/1' },
            { a: 'hostb:eth0', b: 'sw1:Fa0/2' },
          ],
        },
        consoles: ['hosta', 'hostb'],
        tasks: [
          {
            device: 'hosta',
            command: 'ip addr',
            why: '`ip addr` lists the host’s interfaces and their addresses. It is always the first command when you want to know who a machine thinks it is.',
            explain:
              'Look at the `inet` line: `172.16.5.40/24` is the address and its prefix length, and `brd 172.16.5.255` is the broadcast address, all host bits set to 1.',
            accept: ['ip a', 'ip address', 'ip addr show', 'ip address show'],
          },
          {
            device: 'hosta',
            command: 'ip route',
            why: 'The routing table shows which networks the host believes it can reach directly.',
            explain:
              'The line `172.16.5.0/24 dev eth0 ...` is the network address the host worked out from its own address and prefix: all host bits 0. Anything in that range is local.',
            accept: ['ip r', 'ip route show'],
          },
          {
            device: 'hosta',
            command: 'ping -c 1 172.16.5.9',
            why: '172.16.5.9 has the same network part, so hosta should reach it directly, without any router.',
            explain:
              '`1 received` means hostb answered. `-c 1` sends a single echo request instead of four.',
          },
          {
            device: 'hosta',
            command: 'ip neigh',
            why: 'For a local destination the host must learn its MAC address first, with ARP.',
            explain:
              'The ARP cache now holds 172.16.5.9 with hostb’s MAC address: proof that hosta treated it as a neighbour on its own network.',
            accept: ['arp -n', 'ip n', 'ip neigh show'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-network-addr',
        conceptId: 'w2-ipv4',
        prompt: 'What is the network address of 192.168.10.77/24?',
        answer: {
          type: 'text',
          accept: ['192.168.10.0'],
          misconceptions: [
            {
              match: ['192.168.0.0'],
              feedback: 'That is a /16 network. A /24 keeps the first three octets.',
            },
          ],
          placeholder: 'a.b.c.d',
        },
        hints: [
          'Which octets belong to the network in a /24?',
          'The network address has every host bit set to 0.',
          'Keep three octets and zero the last one.',
        ],
        explanation: 'Keep the network octets, zero the host octet.',
      },
      {
        kind: 'question',
        id: 'q-broadcast-addr',
        missionOnly: true,
        conceptId: 'w2-ipv4',
        prompt: 'And its broadcast address?',
        answer: {
          type: 'text',
          accept: ['192.168.10.255'],
          misconceptions: [
            {
              match: ['255.255.255.255'],
              feedback: 'That is the limited broadcast. The subnet has its own directed broadcast.',
            },
          ],
          placeholder: 'a.b.c.d',
        },
        hints: [
          'The broadcast address has every host bit set to 1.',
          'In a /24 the host part is the whole last octet.',
          'Eight 1-bits in one octet is the largest byte value.',
        ],
        explanation: 'All host bits 1 in the last octet gives 255.',
      },
      {
        kind: 'question',
        id: 'q-mask',
        conceptId: 'w2-ipv4',
        prompt: 'Write a /24 prefix as a dotted-decimal subnet mask.',
        answer: {
          type: 'text',
          accept: ['255.255.255.0'],
          placeholder: 'a.b.c.d',
        },
        hints: [
          'A mask has a 1 for every network bit and a 0 for every host bit.',
          '24 ones fill three octets completely.',
          'An octet of all ones is the largest byte value; all zeros is 0.',
        ],
        explanation: '24 ones then 8 zeros: 255.255.255.0.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain how a prefix length splits an IPv4 address, and which two addresses in a subnet cannot be given to hosts.',
        rubric: [
          {
            idea: 'The prefix or mask says how many bits are the network part',
            keywords: ['network part', 'network bits', 'prefix', 'mask'],
          },
          { idea: 'The remaining bits identify the host', keywords: ['host'] },
          { idea: 'The network address has all host bits 0', keywords: ['network address'] },
          { idea: 'The broadcast address has all host bits 1', keywords: ['broadcast'] },
        ],
        modelAnswer:
          'The prefix length, or the equivalent mask, says how many of the 32 bits are the network part; the remaining bits identify the host. In 192.168.10.77/24 the network is 192.168.10 and the host is 77. The network address (all host bits 0, 192.168.10.0) and the broadcast address (all host bits 1, 192.168.10.255) are reserved, leaving 254 usable addresses.',
      },
    ],
  },
  {
    id: 'w2-m2-subnetting',
    worldId: 'w2',
    title: 'Cutting the Cake',
    summary: 'Split one network into equal subnets, and size subnets for real needs.',
    minutes: 15,
    goals: [
      'You will be able to explain why companies cut one network into smaller subnets.',
      'You will be able to find which /26 subnet an address belongs to, using the block size.',
      'You will be able to put a host into a chosen subnet with `ip addr add`.',
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-renumber',
        conceptId: 'w2-subnetting',
        title: 'Renumber the office',
        objective:
          'Finish moving the office to 10.22.8.0/22: pc1 gets a lease in the new subnet with R1 as gateway and dns1 as name server, dns1 keeps host number .53 in the new subnet, and pc1 can load www.example. Several things still use the old plan.',
        scenario: {
          seed: 222,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-OFFICE' },
            { kind: 'host', id: 'pc1' },
            {
              kind: 'host',
              id: 'dns1',
              ip: '192.168.1.53/24',
              gateway: '192.168.1.1',
              services: [{ kind: 'dns', records: { 'www.example': '203.0.113.80' } }],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.22.8.1/22' }, 'Gi0/1': { ip: '203.0.113.1/24' } },
              config: [
                'ip dhcp excluded-address 192.168.1.1 192.168.1.99',
                'ip dhcp pool OFFICE',
                'network 192.168.1.0 255.255.255.0',
                'default-router 192.168.1.1',
                'dns-server 192.168.1.53',
              ],
            },
            {
              kind: 'host',
              id: 'web',
              ip: '203.0.113.80/24',
              gateway: '203.0.113.1',
              services: [{ kind: 'http', body: '<h1>Example Domain</h1>' }],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'dns1:eth0', b: 'sw1:Fa0/2' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'r1:Gi0/1', b: 'web:eth0' },
          ],
        },
        consoles: ['pc1', 'dns1', 'r1'],
        checks: [
          {
            type: 'host-address',
            host: 'dns1',
            cidr: '10.22.8.53/22',
            description: 'dns1 lives in the new subnet, keeping host number .53',
          },
          {
            type: 'dhcp-leased',
            host: 'pc1',
            subnet: '10.22.8.0/22',
            description: 'pc1 leases an address in the new subnet',
          },
          {
            type: 'host-gateway',
            host: 'pc1',
            gateway: '10.22.8.1',
            description: 'pc1 learns R1 as its gateway',
          },
          {
            type: 'dns-resolves',
            host: 'pc1',
            name: 'www.example',
            ip: '203.0.113.80',
            description: 'pc1 resolves www.example through dns1',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '203.0.113.80',
            contains: 'Example',
            description: 'pc1 loads the www.example page',
          },
        ],
        hints: [
          'List everything that still carries the old 192.168.1.x plan: check dns1’s own settings, then every line of the DHCP pool on R1. What mask does a /22 have?',
          'A /22 is 255.255.252.0, so 10.22.8.0/22 runs from 10.22.8.0 to 10.22.11.255. dns1 needs its new address and a gateway in that range. The pool needs the new network, gateway and DNS server, and the reserved .1 to .99 range must move too.',
          'On dns1: remove the old address and route, add 10.22.8.53/22 and a default route via 10.22.8.1. On R1: exclude 10.22.8.1 to 10.22.8.99, and in pool OFFICE set the network to 10.22.8.0 with mask 255.255.252.0, the default router to 10.22.8.1 and the DNS server to 10.22.8.53. Then renew pc1’s lease.',
        ],
        solution: [
          { device: 'dns1', command: 'ip route del default' },
          { device: 'dns1', command: 'ip addr del 192.168.1.53/24 dev eth0' },
          { device: 'dns1', command: 'ip addr add 10.22.8.53/22 dev eth0' },
          { device: 'dns1', command: 'ip route add default via 10.22.8.1' },
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'ip dhcp excluded-address 10.22.8.1 10.22.8.99' },
          { device: 'r1', command: 'ip dhcp pool OFFICE' },
          { device: 'r1', command: 'network 10.22.8.0 255.255.252.0' },
          { device: 'r1', command: 'default-router 10.22.8.1' },
          { device: 'r1', command: 'dns-server 10.22.8.53' },
          { device: 'pc1', command: 'dhclient' },
        ],
        difficulty: 'hard',
        tags: ['subnetting', 'dhcp', 'dns', 'addressing'],
        minutes: 30,
        story:
          'Project NET-212: the office /24 is full. The new plan is 10.22.8.0/22 with R1 at .1, and addresses up to .99 stay reserved for servers and printers. The network team already moved R1’s LAN interface and then went home. Everything else still follows the old plan.',
        start:
          'Write the new plan down first: network, mask in dotted decimal, first and last address, router, DNS server. Then compare it with dns1’s settings and R1’s DHCP pool.',
        writeup:
          'Renumbering touches every place an address is written down. Here: dns1 still had 192.168.1.53/24 and the old gateway, and R1’s pool still served 192.168.1.0/24 with the old router and DNS addresses, so pc1 could not get a lease at all. The fix: dns1 moved to 10.22.8.53/22 (mask 255.255.252.0) with gateway 10.22.8.1; the pool got `network 10.22.8.0 255.255.252.0`, the new `default-router` and `dns-server`; and 10.22.8.1–.99 were excluded so no laptop could take a server address. Lesson: a /22 is four /24s glued together, and a migration plan is a checklist of every device that stores an address.',
      },
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-subnetting',
        conceptId: 'w2-subnetting',
        title: 'Cutting a network into pieces',
        cards: [
          {
            text: 'Why this matters: imagine one big network for a whole company. Every broadcast reaches every device, and an infected laptop can talk straight to every server. Cutting the network into smaller subnets, with a [[router]] or firewall between them, lets you control what may pass, like doors between rooms.',
          },
          {
            text: 'The whole trick is to move bits. Each bit you move from the host part to the network part doubles the number of subnets and halves their size, like cutting a cake into more, smaller pieces. Slide from /24 to /25 and watch the network shrink around the address.',
            widget: {
              kind: 'subnet',
              address: '192.168.1.130',
              prefix: 24,
              target: 25,
            },
          },
          {
            text: 'Build the pattern for one /24, row by row.',
            widget: {
              kind: 'table',
              title: 'Splitting 192.168.1.0/24',
              columns: ['Prefix', 'Subnets', 'Block size', 'Usable hosts'],
              rows: [
                {
                  cells: ['/24', '1', '256', '254'],
                  text: 'The whole /24: 256 addresses, minus network and broadcast.',
                },
                {
                  cells: ['/25', '2', '128', '126'],
                  text: 'One bit borrowed: two halves, .0 and .128.',
                },
                {
                  cells: ['/26', '4', '64', '62'],
                  text: 'Two bits: four quarters starting at .0, .64, .128 and .192.',
                },
                {
                  cells: ['/27', '8', '32', '30'],
                  text: 'Each extra bit doubles the subnets and halves the block.',
                },
                {
                  cells: ['/28', '16', '16', '14'],
                  text: 'Small blocks like this suit a handful of servers or a point-to-point link.',
                },
              ],
            },
          },
          {
            text: 'A fast shortcut is the block size: 256 minus the last mask number that is not 255. For /26 the mask is `255.255.255.192`, so the block is 256 − 192 = 64. Subnets start at multiples of 64: .0, .64, .128, .192.',
            check: {
              prompt: 'Which /26 subnet holds `192.168.1.100`?',
              options: [
                {
                  id: 's0',
                  text: '192.168.1.0/26',
                  feedback: 'That block runs from .0 to .63, and 100 lies beyond it.',
                },
                {
                  id: 's64',
                  text: '192.168.1.64/26',
                },
                {
                  id: 's96',
                  text: '192.168.1.96/26',
                  feedback: 'A /26 can only start at a multiple of its block size, 64.',
                },
              ],
              correct: 's64',
              why: '100 lies between 64 and 127, so its network is 192.168.1.64 and its broadcast 192.168.1.127.',
            },
          },
          {
            text: 'Check it with the slider: at /26, `192.168.1.100` sits in 192.168.1.64 to 192.168.1.127. Try /27 and /28 to watch the block shrink around the same address.',
            widget: {
              kind: 'subnet',
              address: '192.168.1.100',
              prefix: 26,
            },
          },
          {
            text: 'Subnets are real borders. Three hosts share one switch, but with /26 masks hosta (`192.168.1.10`) and hostb (`192.168.1.20`) are in 192.168.1.0/26, while hostc (`192.168.1.70`) is in 192.168.1.64/26. Watch which pings get an answer.',
            widget: {
              kind: 'scenario',
              title: 'Two /26 subnets on one switch',
              scenario: {
                seed: 211,
                devices: [
                  { kind: 'switch', id: 'sw1', name: 'SW-SPLIT' },
                  { kind: 'host', id: 'hosta', ip: '192.168.1.10/26' },
                  { kind: 'host', id: 'hostb', ip: '192.168.1.20/26' },
                  { kind: 'host', id: 'hostc', ip: '192.168.1.70/26' },
                ],
                links: [
                  { a: 'hosta:eth0', b: 'sw1:Fa0/1' },
                  { a: 'hostb:eth0', b: 'sw1:Fa0/2' },
                  { a: 'hostc:eth0', b: 'sw1:Fa0/3' },
                ],
              },
              beats: [
                {
                  device: 'hosta',
                  command: 'ping -c 1 192.168.1.20',
                  caption:
                    '.20 falls in hosta’s block, 0 to 63, so the ARP request, the reply and the echo all flow directly.',
                },
                {
                  device: 'hosta',
                  command: 'ping -c 1 192.168.1.70',
                  caption:
                    '.70 is in the next block, 64 to 127: another subnet. With no router, hosta sends nothing, so the two subnets are isolated even on the same switch.',
                },
              ],
              watch: [
                { device: 'hosta', table: 'arp' },
                { device: 'sw1', table: 'mac' },
              ],
            },
            check: {
              prompt: 'hostc wants to reach hosta. What must the network have?',
              options: [
                {
                  id: 'switch',
                  text: 'A second switch for the 192.168.1.64/26 subnet',
                  feedback:
                    'Switches never look at IP addresses: another switch changes nothing about the hosts’ decision.',
                },
                {
                  id: 'router',
                  text: 'A router with an address in each /26, set as their gateways',
                },
                {
                  id: 'arp',
                  text: 'A static ARP entry for hosta on hostc',
                  feedback:
                    'hostc refuses to send before ARP is even consulted: it has no route to another network.',
                },
              ],
              correct: 'router',
              why: 'Traffic between subnets always goes through a router, which has one interface in each subnet. That is what makes subnets useful for control.',
            },
          },
          {
            text: 'Recap. Moving one bit from the host part to the network part doubles the number of subnets and halves their size. The block size is 256 minus the last mask number that is not 255, and subnets start at its multiples. Hosts in different subnets need a router between them, even on the same switch.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-subnets',
        conceptId: 'w2-subnetting',
        title: 'Try it: put a host in a subnet',
        objective:
          'Give hostb an address in hosta’s /26, prove they talk, then move it to the next /26 and see the boundary.',
        scenario: {
          seed: 212,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-SPLIT' },
            { kind: 'host', id: 'hosta', ip: '192.168.1.10/26' },
            { kind: 'host', id: 'hostb' },
          ],
          links: [
            { a: 'hosta:eth0', b: 'sw1:Fa0/1' },
            { a: 'hostb:eth0', b: 'sw1:Fa0/2' },
          ],
        },
        consoles: ['hosta', 'hostb'],
        tasks: [
          {
            device: 'hosta',
            command: 'ip addr',
            why: 'Start from the facts: which subnet is hosta in?',
            explain:
              '`192.168.1.10/26` with `brd 192.168.1.63`: hosta’s block runs from .0 to .63, so .1 to .62 are usable.',
            accept: ['ip a', 'ip address', 'ip addr show'],
          },
          {
            device: 'hostb',
            command: 'ip addr add 192.168.1.20/26 dev eth0',
            why: 'Pick a free address inside the same block, with the same prefix length.',
            explain:
              'hostb is now in 192.168.1.0/26. Run `ip addr` any time to check: its broadcast is .63 too.',
          },
          {
            device: 'hostb',
            command: 'ping -c 1 192.168.1.10',
            why: 'Same subnet means direct delivery: this should work with no router.',
            explain:
              '`1 received`: both hosts agree they share a subnet, so ARP and the echo work.',
          },
          {
            device: 'hostb',
            command: 'ip addr del 192.168.1.20/26 dev eth0',
            why: 'A host here holds one address. Remove it before moving hostb to another block.',
            explain: 'hostb has no address now. `ip addr` would show no `inet` line.',
          },
          {
            device: 'hostb',
            command: 'ip addr add 192.168.1.70/26 dev eth0',
            why: '.70 is in the next block, 64 to 127: a different subnet on the same switch.',
            explain: 'hostb is now in 192.168.1.64/26, with broadcast 192.168.1.127.',
          },
          {
            device: 'hostb',
            command: 'ping -c 1 192.168.1.10',
            why: 'Same cable, same switch, different subnet. What will hostb do?',
            explain:
              '`Network is unreachable`: hostb sees .10 as another network and has no gateway, so it sends nothing. Subnets only talk through a router.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-which-subnet',
        missionOnly: true,
        conceptId: 'w2-subnetting',
        prompt: 'In that split, which subnet does the host 192.168.1.100 belong to?',
        answer: {
          type: 'choice',
          correct: 's64',
          options: [
            { id: 's0', text: '192.168.1.0/26', feedback: 'That subnet ends at .63.' },
            { id: 's64', text: '192.168.1.64/26' },
            {
              id: 's128',
              text: '192.168.1.128/26',
              feedback: 'That subnet starts at .128, which is above .100.',
            },
          ],
        },
        hints: [
          'List where each subnet starts: multiples of the block size.',
          'Each subnet ends one address before the next one starts.',
          'Which range contains 100?',
        ],
        explanation: '192.168.1.64/26 covers .64 to .127, which includes .100.',
      },
      {
        kind: 'question',
        id: 'q-size-subnet',
        conceptId: 'w2-subnetting',
        prompt:
          'A server room needs 25 addresses (servers plus the router). What is the longest prefix (the smallest subnet) that fits?',
        answer: {
          type: 'number',
          value: 27,
          misconceptions: [
            { match: ['28'], feedback: 'A /28 has only 14 usable addresses.' },
            { match: ['26'], feedback: 'A /26 fits, but wastes addresses. Can you go smaller?' },
          ],
          placeholder: 'prefix length, e.g. 24',
        },
        hints: [
          'Find the smallest power of two that holds 25 hosts plus the two reserved addresses.',
          '32 addresses gives 30 usable, which is enough. 16 is not.',
          '32 addresses need 5 host bits. Subtract from 32.',
        ],
        explanation: '27 addresses needed → 32-address block → 5 host bits → /27 (30 usable).',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain to a junior admin how to split a /24 into equal subnets, and why splitting a network helps security.',
        rubric: [
          {
            idea: 'Borrow host bits: each bit doubles the subnets',
            keywords: ['borrow', 'double', 'bits'],
          },
          { idea: 'Block size = 256 minus the mask octet', keywords: ['block size', '256'] },
          {
            idea: 'Subtract two reserved addresses per subnet',
            keywords: ['network address', 'broadcast', 'minus 2', 'minus two', 'reserved'],
          },
          {
            idea: 'Smaller segments limit who can reach what (filter between them)',
            keywords: ['segment', 'filter', 'firewall', 'limit', 'lateral', 'isolat'],
          },
        ],
        modelAnswer:
          'Decide how many subnets you need and borrow that many host bits: 2 bits give 4 subnets, so a /24 becomes /26. The block size is 256 minus the last mask octet (256 − 192 = 64), so subnets start at .0, .64, .128 and .192, each with 64 − 2 = 62 usable hosts. Smaller subnets mean smaller broadcast domains, and traffic between them passes a router or firewall where it can be filtered, which limits how far an intruder can move.',
      },
    ],
  },
  {
    id: 'w2-m3-wrong-mask',
    worldId: 'w2',
    title: 'The Wrong Mask',
    summary: 'One typo in a prefix length, one very confusing outage.',
    minutes: 15,
    goals: [
      'You will be able to explain how a host decides if a destination is local or remote.',
      'You will be able to explain what a default gateway is for.',
      'You will be able to find and fix a wrong mask by comparing `ip addr` on both hosts.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-local-remote',
        conceptId: 'w2-local-remote',
        title: 'Local or remote?',
        cards: [
          {
            text: 'Why this matters: “I can reach the file server, but it cannot reach me” is a real and confusing ticket. One wrong number in a mask can cause it. In this mission you learn how a host decides where to send things, so you can spot the wrong number.',
          },
          {
            text: 'Before sending anything, a host asks itself: is the destination in my own subnet? It compares the network part of the destination with its own network part, using its own mask. It asks nobody else.',
          },
          {
            text: 'A host set to `192.168.50.200/25` thinks its network runs from 192.168.50.128 to 192.168.50.255, so it sees 192.168.50.10 as remote. Slide to /24 and watch the network grow to include .10.',
            widget: {
              kind: 'subnet',
              address: '192.168.50.200',
              prefix: 25,
              target: 24,
            },
          },
          {
            text: 'Local destinations get an ARP question and a direct frame. Remote destinations are sent to the [[default gateway]]: the router’s address in the local subnet, like the post box at the end of your street. With no gateway set, the host cannot send to remote addresses at all.',
            check: {
              prompt:
                'A host is `192.168.1.20/24` with gateway `192.168.1.1`. It pings `8.8.8.8`. Where does the first frame go?',
              options: [
                {
                  id: 'gw',
                  text: 'To the gateway’s MAC address (after an ARP for 192.168.1.1 if needed)',
                },
                {
                  id: 'arp',
                  text: 'An ARP request for 8.8.8.8',
                  feedback:
                    'ARP only works on the local link, and 8.8.8.8 is far outside this /24.',
                },
                {
                  id: 'bcast',
                  text: 'To the broadcast MAC, so 8.8.8.8 can answer',
                  feedback:
                    'Broadcasts never leave the local network, so they cannot reach a distant server.',
                },
              ],
              correct: 'gw',
              why: '8.8.8.8 is remote, so the packet goes to the gateway: the frame carries the router’s MAC while the IP header still says 8.8.8.8.',
            },
          },
          {
            text: 'Watch both decisions on a real network. hosta (`192.168.50.10/24`, gateway `.1`) pings a local neighbour, then a server in another subnet behind router r1.',
            widget: {
              kind: 'scenario',
              title: 'Local versus remote',
              scenario: {
                seed: 221,
                devices: [
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: {
                      'Gi0/0': { ip: '192.168.50.1/24' },
                      'Gi0/1': { ip: '192.168.60.1/24' },
                    },
                  },
                  { kind: 'switch', id: 'sw1', name: 'SW-LAN' },
                  { kind: 'host', id: 'hosta', ip: '192.168.50.10/24', gateway: '192.168.50.1' },
                  { kind: 'host', id: 'hostl', ip: '192.168.50.30/24', gateway: '192.168.50.1' },
                  { kind: 'host', id: 'srv', ip: '192.168.60.20/24', gateway: '192.168.60.1' },
                ],
                links: [
                  { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
                  { a: 'hosta:eth0', b: 'sw1:Fa0/1' },
                  { a: 'hostl:eth0', b: 'sw1:Fa0/2' },
                  { a: 'srv:eth0', b: 'r1:Gi0/1' },
                ],
              },
              beats: [
                {
                  device: 'hosta',
                  command: 'ping -c 1 192.168.50.30',
                  caption:
                    'Local: hosta ARPs for 192.168.50.30 itself and sends the echo straight to hostl.',
                },
                {
                  device: 'hosta',
                  command: 'ping -c 1 192.168.60.20',
                  caption:
                    'Remote: hosta ARPs for its gateway, 192.168.50.1, not for the server. The frame goes to the router, which forwards the packet into 192.168.60.0/24.',
                },
              ],
              watch: [{ device: 'hosta', table: 'arp' }],
            },
            check: {
              prompt: 'After both pings, which addresses are in hosta’s ARP cache?',
              options: [
                {
                  id: 'all',
                  text: '192.168.50.30, 192.168.50.1 and 192.168.60.20',
                  feedback:
                    'ARP only works on the local link. Did hosta ever ask for the server’s MAC?',
                },
                { id: 'local', text: '192.168.50.30 and 192.168.50.1' },
                {
                  id: 'neighbour',
                  text: 'Only 192.168.50.30',
                  feedback:
                    'To reach the server, hosta needed a MAC for the next hop. Whose address was that?',
                },
              ],
              correct: 'local',
              why: 'Local destinations are ARPed directly; remote ones only need the gateway’s MAC. The server’s address never appears.',
            },
          },
          {
            text: 'Two hosts on the same cable can disagree if their masks differ. Build the table: each host judges the other with its own mask.',
            check: {
              prompt:
                'hostB is `192.168.50.200/25` with no gateway. It pings hostA at `192.168.50.10`. What happens?',
              options: [
                {
                  id: 'works',
                  text: 'It works: they are on the same switch',
                  feedback:
                    'The switch is not consulted. hostB first decides, with its own mask, whether .10 is local.',
                },
                { id: 'unreach', text: 'An immediate “Network is unreachable” error' },
                {
                  id: 'timeout',
                  text: 'The pings time out after a few seconds',
                  feedback:
                    'A timeout means something was sent and nothing came back. Would hostB send anything here?',
                },
              ],
              correct: 'unreach',
              why: 'With a /25, hostB’s network is .128 to .255, so .10 is remote, and with no gateway it has no route: it refuses to send anything.',
            },
            widget: {
              kind: 'table',
              title: 'Same cable, two masks',
              columns: ['Host', 'Address', 'Its view of the other'],
              rows: [
                {
                  cells: ['hostA', '192.168.50.10/24', '192.168.50.200 is local'],
                  text: 'hostA’s /24 covers .0 to .255, so it ARPs for hostB directly.',
                },
                {
                  cells: ['hostB', '192.168.50.200/25', '192.168.50.10 is remote'],
                  text: 'hostB’s /25 only covers .128 to .255, so it would send replies to a gateway, or refuse with none.',
                },
              ],
            },
          },
          {
            text: 'Recap. A host uses its own mask to decide if a destination is local (ARP and send directly) or remote (send to the default gateway). Two hosts with different masks can disagree, so a ping may work one way and fail the other. The evidence is on each host: compare `ip addr` on both.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-wrong-mask',
        conceptId: 'w2-local-remote',
        title: 'Try it: find and fix a wrong mask',
        objective:
          'The LAN is 192.168.50.0/24 but hostb was given a /25. Read the symptoms from both sides, find the mismatch, and correct hostb’s prefix.',
        scenario: {
          seed: 222,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-LAN' },
            { kind: 'host', id: 'hosta', ip: '192.168.50.10/24' },
            { kind: 'host', id: 'hostb', ip: '192.168.50.200/25' },
          ],
          links: [
            { a: 'hosta:eth0', b: 'sw1:Fa0/1' },
            { a: 'hostb:eth0', b: 'sw1:Fa0/2' },
          ],
        },
        consoles: ['hosta', 'hostb'],
        tasks: [
          {
            device: 'hosta',
            command: 'ping -c 1 192.168.50.200',
            why: 'Start with the user’s view: does hosta get an answer from hostb?',
            explain:
              'No reply, and it took a moment: hosta sent the request (it thinks .200 is local), but nothing came back.',
          },
          {
            device: 'hostb',
            command: 'ping -c 1 192.168.50.10',
            why: 'Always test the other direction too. Symptoms that differ are a clue.',
            explain:
              '`Network is unreachable`, instantly: hostb did not even try to send. It thinks .10 is on another network and has no gateway.',
          },
          {
            device: 'hostb',
            command: 'ip addr',
            why: 'The disagreement must come from the hosts’ own settings. Compare the prefix lengths.',
            explain:
              '`192.168.50.200/25`: hostb’s network is only .128 to .255. hosta uses /24. That is the mismatch.',
            accept: ['ip a', 'ip address', 'ip addr show'],
          },
          {
            device: 'hostb',
            command: 'ip addr del 192.168.50.200/25 dev eth0',
            why: 'The address is right, the prefix is wrong. Remove the wrong entry first: give it exactly as it is now.',
            explain: 'hostb has no address for the moment.',
          },
          {
            device: 'hostb',
            command: 'ip addr add 192.168.50.200/24 dev eth0',
            why: 'Add the same address with the LAN’s real prefix length.',
            explain: 'Now both hosts agree that 192.168.50.0/24 is their shared network.',
          },
          {
            device: 'hostb',
            command: 'ping -c 1 192.168.50.10',
            why: 'Verify the fix from the side that was failing.',
            explain:
              '`1 received`. Test from hosta too: a fix is only done when both directions work.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-asymmetric',
        missionOnly: true,
        conceptId: 'w2-local-remote',
        prompt:
          'In the Try it, before the fix, hosta’s pings timed out while hostb’s failed at once. Why did hosta get no replies?',
        answer: {
          type: 'choice',
          correct: 'reply',
          options: [
            {
              id: 'no-arp',
              text: 'pc2 never answered pc1’s ARP request',
              feedback: 'Check hosta’s neighbour table: it did learn hostb’s MAC.',
            },
            { id: 'reply', text: 'pc2 got the echo requests but could not route the replies back' },
            {
              id: 'switch',
              text: 'The switch blocked frames between different masks',
              feedback: 'A switch never looks at IP addresses or masks.',
            },
          ],
        },
        hints: [
          'Did hosta’s echo requests reach hostb? Look at the capture.',
          'hostb must send each reply to 192.168.50.10. Is that local in hostb’s opinion?',
          'Remote with no gateway means no route for the reply.',
        ],
        explanation:
          'hosta treated hostb as local, ARPed, and delivered the requests. hostb, with its /25, treated 192.168.50.10 as remote and had no gateway, so it could not send replies. Mismatched masks cause exactly this one-way failure.',
      },
      {
        kind: 'question',
        id: 'q-flat',
        conceptId: 'w2-local-remote',
        prompt:
          'A tired admin “fixes” every ticket like this by giving all 3,000 office devices one /16. Why does a security team hate that?',
        answer: {
          type: 'choice',
          correct: 'flat',
          options: [
            {
              id: 'slow-dhcp',
              text: 'DHCP stops working in large subnets',
              feedback: 'DHCP copes with big subnets. The concern is who can reach whom.',
            },
            {
              id: 'flat',
              text: 'Every device can reach every other directly, with nothing in between to filter',
            },
            {
              id: 'public',
              text: 'A /16 makes the addresses public',
              feedback: 'Prefix length has nothing to do with whether a range is private.',
            },
          ],
        },
        hints: [
          'What sits between two hosts in the same subnet?',
          'Traffic inside one subnet never passes through a router or firewall.',
          'Think about one infected laptop and the payroll server.',
        ],
        explanation:
          'A flat network has no choke points: one compromised laptop can talk directly to every server, which is how ransomware spreads so fast. Segment, and filter between segments.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain the wrong-mask fault you fixed in the Try it: the root cause, why the symptom differed in each direction, what you changed, and how you verified it.',
        rubric: [
          {
            idea: 'hostb had the wrong prefix length (/25 instead of /24)',
            keywords: ['/25', 'mask', 'prefix'],
          },
          {
            idea: 'hostb considered hosta remote and had no gateway, so it could not reply',
            keywords: ['remote', 'gateway', 'route', 'different network', 'another network'],
          },
          {
            idea: 'Replaced the address with 192.168.50.200/24',
            keywords: ['/24', 'ip addr', 'changed', 'replaced', 'corrected'],
          },
          { idea: 'Verified with pings in both directions', keywords: ['ping', 'both direction'] },
        ],
        modelAnswer:
          'Root cause: hostb was configured as 192.168.50.200/25 while the LAN is a /24. With a /25, hostb treated 192.168.50.10 as a remote network and had no gateway, so its own pings failed with Network is unreachable and it could not answer hosta’s echo requests, which made hosta’s pings time out. I removed the /25 address and added 192.168.50.200/24, then verified by pinging in both directions.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-mask',
        conceptId: 'w2-local-remote',
        title: 'Fix the file server',
        objective:
          'The LAN is 10.0.0.0/24 and pc2 must keep the address 10.0.0.200. Make pc1 and pc2 able to ping each other in both directions.',
        scenario: {
          seed: 51,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-SRV' },
            { kind: 'host', id: 'pc1', ip: '10.0.0.10/24' },
            { kind: 'host', id: 'pc2', ip: '10.0.0.200/25' },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
          ],
        },
        consoles: ['pc1', 'pc2', 'sw1'],
        checks: [
          {
            type: 'host-address',
            host: 'pc2',
            cidr: '10.0.0.200/24',
            description: 'pc2 uses the LAN’s real prefix length',
          },
          {
            type: 'reach',
            from: 'pc1',
            to: '10.0.0.200',
            description: 'pc1 gets replies from pc2',
          },
          { type: 'reach', from: 'pc2', to: '10.0.0.10', description: 'pc2 gets replies from pc1' },
        ],
        hints: [
          'Ping in both directions and compare the errors. Then run `ip addr` on both hosts and compare the number after the slash.',
          'With a /25, pc2 thinks 10.0.0.10 is on another network and has no gateway to reach it. It needs the same prefix length as the rest of the LAN.',
          'A host here holds one address: remove pc2’s current address with `ip addr del` (address/prefix as it is now, plus dev eth0), then add the corrected one.',
        ],
        solution: [
          { device: 'pc2', command: 'ip addr del 10.0.0.200/25 dev eth0' },
          { device: 'pc2', command: 'ip addr add 10.0.0.200/24 dev eth0' },
        ],
        difficulty: 'easy',
        tags: ['addressing', 'subnetting'],
        minutes: 8,
        story:
          'Ticket #207: The file server pc2 (10.0.0.200) can reach some computers but not others, and pc1 says it used to work. The office network is 10.0.0.0/24. The server must keep its address, 10.0.0.200.',
        start:
          'Open both consoles and run `ip addr` on pc1 and on pc2. Compare the number after the slash.',
        writeup:
          'pc2 had the right address with the wrong prefix: 10.0.0.200/25 puts it in 10.0.0.128/25, so it thought pc1 (10.0.0.10) was on another network and tried to use a gateway it didn’t have. `ip addr` on pc2 shows the /25. Replacing it with `ip addr del 10.0.0.200/25 dev eth0` and `ip addr add 10.0.0.200/24 dev eth0` makes both hosts agree on the subnet. Lesson: a wrong mask breaks communication in one direction first, which makes it confusing to diagnose.',
      },
      {
        kind: 'lab',
        id: 'lab-gateway',
        conceptId: 'w2-local-remote',
        title: 'Wrong way out',
        objective:
          'pc1 must reach the payroll server on the other subnet, without breaking printing on its own subnet.',
        scenario: {
          seed: 231,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-ACCOUNTS' },
            { kind: 'host', id: 'pc1', ip: '10.2.30.10/24', gateway: '10.2.30.254' },
            {
              kind: 'host',
              id: 'prn',
              name: 'printer',
              ip: '10.2.30.50/24',
              gateway: '10.2.30.1',
              services: [{ kind: 'tcp', port: 9100, name: 'jetdirect' }],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.2.30.1/24' }, 'Gi0/1': { ip: '10.2.40.1/24' } },
            },
            {
              kind: 'host',
              id: 'pay',
              name: 'payroll',
              ip: '10.2.40.20/24',
              gateway: '10.2.40.1',
              services: [{ kind: 'http', body: '<h1>Payroll</h1>' }],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'prn:eth0', b: 'sw1:Fa0/2' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'r1:Gi0/1', b: 'pay:eth0' },
          ],
        },
        consoles: ['pc1', 'prn', 'r1'],
        checks: [
          {
            type: 'host-gateway',
            host: 'pc1',
            gateway: '10.2.30.1',
            description: 'pc1 sends off-subnet traffic to R1',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '10.2.40.20',
            description: 'pc1 opens the payroll page',
          },
          {
            type: 'tcp-port',
            from: 'pc1',
            to: '10.2.30.50',
            port: 9100,
            expect: 'open',
            description: 'pc1 can still print',
          },
        ],
        hints: [
          'Printing works and payroll does not. What is different about the two destinations, from pc1’s point of view?',
          'The printer is on pc1’s own subnet, so pc1 talks to it directly. The payroll server is not, so pc1 hands that traffic to its default gateway. Compare pc1’s gateway with the router’s address on that subnet.',
          'Remove pc1’s default route and add a new one that points at R1’s Gi0/0 address, 10.2.30.1.',
        ],
        solution: [
          { device: 'pc1', command: 'ip route del default' },
          { device: 'pc1', command: 'ip route add default via 10.2.30.1' },
        ],
        difficulty: 'easy',
        tags: ['addressing', 'routing', 'troubleshooting'],
        minutes: 8,
        story:
          'Ticket #233: Since her PC was reinstalled, Dana in accounting can print, but the payroll page on the server subnet times out. Her colleagues on the same switch have no problem.',
        start:
          'On pc1, look at its address and its routing table. Then look at the printer, which works: what does its gateway say?',
        writeup:
          'pc1’s default gateway was 10.2.30.254, an address nobody owns. Traffic to the printer never uses the gateway because the printer is on the same /24, which is why printing kept working. Traffic to 10.2.40.20 is off-subnet, so pc1 tried to send it to .254, its ARP got no answer, and the request died. Replacing the default route with `via 10.2.30.1` (R1) fixes it. Lesson: “some things work” usually means local works and remote does not, and that points straight at the gateway.',
      },
    ],
  },
  {
    id: 'w2-m4-ranges-v6',
    worldId: 'w2',
    title: 'Private Worlds and IPv6',
    summary: 'RFC 1918 ranges, why they need NAT, and a first look at IPv6.',
    minutes: 12,
    goals: [
      'You will be able to recognise the three private IPv4 ranges.',
      'You will be able to explain why private addresses never travel on the internet as they are.',
      'You will be able to shorten an IPv6 address like `2001:db8::1`.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-private',
        conceptId: 'w2-ranges',
        title: 'Private addresses',
        cards: [
          {
            text: 'Why this matters: your home laptop probably has an address like 192.168.1.23, and so do millions of other laptops. How can that work on one internet? This mission explains private addresses, and the new, much bigger address system: IPv6.',
          },
          {
            text: 'Three IPv4 blocks are kept for [[private addresses|private address]] (they are defined in a standard called RFC 1918). Anyone may use them inside their own network, like room numbers inside a hotel. Internet routers do not carry them. Build the list.',
            widget: {
              kind: 'table',
              title: 'Private IPv4 ranges',
              columns: ['Block', 'Range', 'Addresses'],
              rows: [
                {
                  cells: ['10.0.0.0/8', '10.0.0.0 – 10.255.255.255', '16,777,216'],
                  text: 'The largest block, popular with big companies.',
                },
                {
                  cells: ['172.16.0.0/12', '172.16.0.0 – 172.31.255.255', '1,048,576'],
                  text: 'The tricky one: it spans sixteen values of the second octet, 16 to 31.',
                },
                {
                  cells: ['192.168.0.0/16', '192.168.0.0 – 192.168.255.255', '65,536'],
                  text: 'The one almost every home router uses.',
                },
              ],
            },
          },
          {
            text: 'A /12 ends in the middle of the second number, which is why 172.16.0.0/12 is easy to misread. At /12, `172.20.4.9` belongs to 172.16.0.0, which runs up to 172.31.255.255. Slide around to see where the borders fall.',
            widget: {
              kind: 'subnet',
              address: '172.20.4.9',
              prefix: 12,
            },
          },
          {
            text: 'To reach the internet, the router swaps the private address for a [[public address]]. This swap is called [[nat]] (Network Address Translation), and you will study it in a later world. A private address arriving from the internet is a red flag: a faked address or a mistake.',
            check: {
              prompt: 'Which of these addresses is private?',
              options: [
                {
                  id: 'a',
                  text: '172.32.0.5',
                  feedback:
                    'The private 172 block covers only 16 values of the second octet. Check where it ends.',
                },
                {
                  id: 'b',
                  text: '172.31.0.5',
                },
                {
                  id: 'c',
                  text: '192.169.1.1',
                  feedback:
                    'Only one 192 block is private, and this is not it: one number off is ordinary public space.',
                },
              ],
              correct: 'b',
              why: '172.31.x.x is the last slice of 172.16.0.0/12, so it is private.',
            },
          },
          {
            text: 'Watch a private address go out. laptop (`192.168.1.23`) pings a public server, `203.0.113.10`, through a home router that does NAT. Watch the source address before and after the router: what does the server see?',
            widget: {
              kind: 'scenario',
              title: 'A private address meets the internet',
              scenario: {
                seed: 241,
                devices: [
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'HOME-RTR',
                    interfaces: {
                      'Gi0/0': { ip: '192.168.1.1/24' },
                      'Gi0/1': { ip: '203.0.113.2/24' },
                    },
                    config: [
                      'access-list 1 permit 192.168.1.0 0.0.0.255',
                      'interface Gi0/0',
                      'ip nat inside',
                      'exit',
                      'interface Gi0/1',
                      'ip nat outside',
                      'exit',
                      'ip nat inside source list 1 interface Gi0/1 overload',
                    ],
                  },
                  { kind: 'host', id: 'laptop', ip: '192.168.1.23/24', gateway: '192.168.1.1' },
                  { kind: 'host', id: 'web', ip: '203.0.113.10/24' },
                ],
                links: [
                  { a: 'laptop:eth0', b: 'r1:Gi0/0' },
                  { a: 'web:eth0', b: 'r1:Gi0/1' },
                ],
              },
              beats: [
                {
                  device: 'laptop',
                  command: 'ping -c 1 203.0.113.10',
                  caption:
                    'The echo leaves the laptop from 192.168.1.23. The router rewrites the source to its own public address, 203.0.113.2, before it reaches the server.',
                },
                {
                  device: 'r1',
                  command: 'show ip nat translations',
                  caption:
                    'The router remembers the mapping between the private inside address and its public one, so the reply can find its way back.',
                },
              ],
              watch: [{ device: 'web', table: 'arp' }],
            },
            check: {
              prompt: 'Can a server on the internet send a packet straight to `192.168.1.23`?',
              options: [
                {
                  id: 'yes',
                  text: 'Yes, every IP address is globally reachable',
                  feedback:
                    'Thousands of homes use 192.168.1.23 at the same moment. Which one would the internet deliver to?',
                },
                { id: 'no', text: 'No: private addresses are not routed on the internet' },
                {
                  id: 'sometimes',
                  text: 'Only if the server is in the same country',
                  feedback:
                    'Geography plays no part: internet routers drop private destinations everywhere.',
                },
              ],
              correct: 'no',
              why: 'The server only ever saw the router’s public address. Replies go back to it, and the router translates them to the private address.',
            },
          },
        ],
      },
      {
        kind: 'explain',
        id: 'explain-ipv6',
        conceptId: 'w2-ranges',
        title: 'IPv6 in one minute',
        cards: [
          {
            text: 'IPv4 has 2³² addresses, about 4.3 billion, and they ran out long ago. [[ipv6]] uses 128-bit addresses: 2⁹⁶ times as many as IPv4, enough to give every device its own.',
          },
          {
            text: 'IPv6 addresses are written as eight groups of four [[hex|hexadecimal]] digits, like `2001:0db8:0000:0000:0000:0000:0000:0001`. Zeros at the start of a group can be dropped. One run of all-zero groups can be replaced by `::`. So that address becomes `2001:db8::1`.',
            check: {
              prompt: 'Which is a valid short form of `2001:0db8:0000:0000:0000:ff00:0042:8329`?',
              options: [
                {
                  id: 'ok',
                  text: '`2001:db8::ff00:42:8329`',
                },
                {
                  id: 'gone',
                  text: '`2001:db8:ff00:42:8329`',
                  feedback:
                    'The zero groups cannot simply vanish: a reader must be able to tell how many are missing.',
                },
                {
                  id: 'twice',
                  text: '`2001:db8::ff00::42:8329`',
                  feedback: '`::` may appear only once, or the address becomes ambiguous.',
                },
              ],
              correct: 'ok',
              why: 'The three zero groups become `::`, and leading zeros drop: 0db8 → db8, 0042 → 42.',
            },
          },
          {
            text: 'Many computers already use IPv6, often without anyone noticing. A firewall with rules written only for IPv4 may not stop IPv6 traffic, so an attacker who uses IPv6 can walk around those rules.',
          },
          {
            text: 'Recap. 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16 are private: free to use inside, never carried on the internet. NAT swaps them for a public address on the way out. IPv6 has 128-bit addresses in hex, and `::` replaces one run of zero groups.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-private-public',
        conceptId: 'w2-ranges',
        title: 'Try it: private inside, public outside',
        objective:
          'Check which addresses are private and which are public on a home network, and see the router translate between them.',
        scenario: {
          seed: 242,
          devices: [
            {
              kind: 'router',
              id: 'r1',
              name: 'HOME-RTR',
              interfaces: {
                'Gi0/0': { ip: '10.44.0.1/24' },
                'Gi0/1': { ip: '198.51.100.2/24' },
              },
              config: [
                'access-list 1 permit 10.44.0.0 0.0.0.255',
                'interface Gi0/0',
                'ip nat inside',
                'exit',
                'interface Gi0/1',
                'ip nat outside',
                'exit',
                'ip nat inside source list 1 interface Gi0/1 overload',
              ],
            },
            { kind: 'host', id: 'laptop', ip: '10.44.0.23/24', gateway: '10.44.0.1' },
            { kind: 'host', id: 'web', ip: '198.51.100.10/24' },
          ],
          links: [
            { a: 'laptop:eth0', b: 'r1:Gi0/0' },
            { a: 'web:eth0', b: 'r1:Gi0/1' },
          ],
        },
        consoles: ['laptop', 'r1', 'web'],
        tasks: [
          {
            device: 'laptop',
            command: 'ip addr',
            why: 'Is the laptop’s address private? Compare it with the three RFC 1918 blocks.',
            explain:
              '`10.44.0.23` is inside 10.0.0.0/8: private. It works inside this network but cannot be reached from the internet.',
            accept: ['ip a', 'ip address', 'ip addr show'],
          },
          {
            device: 'r1',
            command: 'show ip interface brief',
            why: 'The router sits on both sides. Its interface list shows one address per side.',
            explain:
              'Gi0/0 has `10.44.0.1` (private, the inside) and Gi0/1 has `198.51.100.2` (the public, outside side).',
            accept: ['sh ip int br', 'sh ip int brief', 'show ip int brief'],
          },
          {
            device: 'laptop',
            command: 'ping -c 1 198.51.100.10',
            why: 'Send traffic from the private side to the public server.',
            explain:
              '`1 received`: the reply found its way back to a private address. Something translated it.',
          },
          {
            device: 'r1',
            command: 'show ip nat translations',
            why: 'NAT keeps a table of every translation it is doing.',
            explain:
              'The inside local address `10.44.0.23` is mapped to the inside global `198.51.100.2`: the router’s public address stands in for the laptop.',
            accept: ['sh ip nat trans', 'sh ip nat translations', 'show ip nat trans'],
          },
          {
            device: 'web',
            command: 'ip neigh',
            why: 'Which neighbours did the server learn while answering?',
            explain:
              'Only the router, `198.51.100.2`. The server never saw the laptop’s private address.',
            accept: ['arp -n', 'ip n', 'ip neigh show'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-private-pick',
        conceptId: 'w2-ranges',
        prompt:
          'A firewall log shows an inbound packet from the internet with source 10.44.8.1. What is the best reading?',
        answer: {
          type: 'choice',
          correct: 'spoof',
          options: [
            {
              id: 'normal',
              text: 'Normal: someone at a company with that address visited us',
              feedback: 'Private sources are translated before they reach the internet.',
            },
            {
              id: 'spoof',
              text: 'Suspicious: private sources should never arrive from the internet',
            },
            {
              id: 'ours',
              text: 'It is one of our own hosts',
              feedback: 'It arrived on the internet-facing interface, not from inside.',
            },
          ],
        },
        hints: [
          'Which block does 10.44.8.1 belong to?',
          'Private addresses are not routed on the public internet.',
          'So how could such a packet arrive from outside?',
        ],
        explanation:
          '10.0.0.0/8 is private, so it should never arrive from the internet. It is spoofed or leaked; edge firewalls should drop such packets (ingress filtering, often called a bogon filter).',
      },
      {
        kind: 'question',
        id: 'q-10-prefix',
        conceptId: 'w2-ranges',
        prompt: 'The private block that starts with 10 has which prefix length?',
        answer: {
          type: 'number',
          value: 8,
          misconceptions: [
            { match: ['16'], feedback: '/16 is the 192.168 block.' },
            { match: ['12'], feedback: '/12 is the 172.16 block.' },
          ],
          placeholder: 'prefix length',
        },
        hints: [
          'Only the first octet is fixed in this block.',
          'One octet is how many bits?',
          'It is the largest of the three private blocks.',
        ],
        explanation: '10.0.0.0/8: the first octet is fixed, giving 16.7 million private addresses.',
      },
      {
        kind: 'question',
        id: 'q-v6-short',
        conceptId: 'w2-ranges',
        prompt: 'Write 2001:0db8:0000:0000:0000:0000:0000:0001 in its shortest form.',
        answer: {
          type: 'text',
          accept: ['2001:db8::1'],
          misconceptions: [
            {
              match: ['2001:0db8::1'],
              feedback: 'Close. Leading zeros inside a group can also be dropped.',
            },
            {
              match: ['2001:db8:::1', '2001:db8:0::1'],
              feedback: 'One run of zero groups is replaced by exactly two colons.',
            },
          ],
          placeholder: 'IPv6 address',
        },
        hints: [
          'Rule 1: drop the leading zeros in each group.',
          'Rule 2: one run of consecutive all-zero groups becomes ::',
          'After rule 1 the second group has three hex digits and the last group has one.',
        ],
        explanation: 'Drop leading zeros (0db8 → db8, 0001 → 1), then collapse the zero run to ::.',
      },
      {
        kind: 'question',
        id: 'q-v6-blind',
        conceptId: 'w2-ranges',
        prompt:
          'A company’s firewall only has IPv4 rules, but its laptops run IPv6 too. Why does that matter?',
        answer: {
          type: 'choice',
          correct: 'bypass',
          options: [
            {
              id: 'nothing',
              text: 'It does not: IPv6 is unused in practice',
              feedback: 'Modern operating systems enable and prefer IPv6 by default.',
            },
            { id: 'bypass', text: 'IPv6 traffic may pass unfiltered and unlogged' },
            {
              id: 'slower',
              text: 'IPv6 is slower, so the network gets slow',
              feedback: 'Speed is not the issue. Think about the rules.',
            },
          ],
        },
        hints: [
          'Which traffic do IPv4 rules match?',
          'An IPv6 packet does not match any IPv4 rule.',
          'What does a forgotten protocol mean for monitoring?',
        ],
        explanation:
          'Security controls must cover both protocols. Attackers use IPv6 to slip past filters and logging that only watch IPv4.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'List the private IPv4 ranges, explain why they cannot be reached directly from the internet, and give one security risk related to IPv6.',
        rubric: [
          { idea: '10.0.0.0/8', keywords: ['10.0.0.0', '10/8'] },
          { idea: '172.16.0.0/12', keywords: ['172.16'] },
          { idea: '192.168.0.0/16', keywords: ['192.168'] },
          {
            idea: 'They are not routed on the internet and need NAT',
            keywords: ['nat', 'translat', 'not routed', 'not routable'],
          },
          { idea: 'IPv6 can bypass IPv4-only controls', keywords: ['ipv6', 'v6'] },
        ],
        modelAnswer:
          'The private ranges are 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16. Many networks reuse them, so internet routers do not route them; a NAT device translates private sources to a public address. A private source arriving from the internet is a sign of spoofing. For IPv6, the risk is that firewalls and monitoring set up only for IPv4 let IPv6 traffic pass unseen.',
      },
    ],
  },
  {
    id: 'w2-m5-boss-floor',
    worldId: 'w2',
    title: 'Boss: The Second Floor',
    summary: 'Bring a new subnet online behind a router, and make both floors talk.',
    minutes: 25,
    goals: [
      'You will be able to explain how a router joins two subnets.',
      'You will be able to read a routing table with `show ip route`.',
      'You will be able to give a router interface an address and switch it on.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-routing',
        conceptId: 'w2-local-remote',
        title: 'Crossing between networks',
        cards: [
          {
            text: 'Why this matters: “floor 1 cannot reach floor 2” is a classic ticket. The two floors are different subnets, so a router must sit between them, and every part of the path must be right. This boss checks that you can find each missing piece.',
          },
          {
            text: 'Many companies split their network into several subnets, for example one per floor. Hosts in different subnets cannot deliver to each other directly. A **router** joins them: it has one [[interface]] in each subnet, like a door between two rooms.',
          },
          {
            text: 'Follow one packet from floor 2 to floor 1.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc2', 'R1-EDGE', 'pc1'],
              hops: [
                {
                  at: 0,
                  label: 'Remote destination',
                  text: 'pc2 (10.10.20.20/24) wants 10.10.10.10. That is outside its /24, so the packet goes to its default gateway.',
                },
                {
                  at: 1,
                  label: 'Router',
                  text: 'The frame is addressed to the router’s MAC, but the IP header still says 10.10.10.10. The router finds 10.10.10.0/24 in its routing table and builds a new frame for floor 1.',
                },
                {
                  at: 2,
                  label: 'Delivered',
                  text: 'pc1 receives the packet. Its reply makes the same journey in reverse, and every host on the way makes the same local-or-remote decision.',
                },
              ],
            },
          },
          {
            text: 'Now watch it run. pc2 on floor 2 (`172.16.2.20/24`) pings pc1 on floor 1 (`172.16.1.10/24`) through router r1. Follow the frames on each side of the router.',
            widget: {
              kind: 'scenario',
              title: 'Across the router',
              scenario: {
                seed: 251,
                devices: [
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: {
                      'Gi0/0': { ip: '172.16.1.1/24' },
                      'Gi0/1': { ip: '172.16.2.1/24' },
                    },
                  },
                  { kind: 'switch', id: 'sw1', name: 'SW-F1' },
                  { kind: 'switch', id: 'sw2', name: 'SW-F2' },
                  { kind: 'host', id: 'pc1', ip: '172.16.1.10/24', gateway: '172.16.1.1' },
                  { kind: 'host', id: 'pc2', ip: '172.16.2.20/24', gateway: '172.16.2.1' },
                ],
                links: [
                  { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
                  { a: 'r1:Gi0/1', b: 'sw2:Fa0/8' },
                  { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
                  { a: 'pc2:eth0', b: 'sw2:Fa0/1' },
                ],
              },
              beats: [
                {
                  device: 'pc2',
                  command: 'ping -c 1 172.16.1.10',
                  caption:
                    'pc2 ARPs for its gateway, 172.16.2.1, and sends the echo to the router. The router ARPs on floor 1 for pc1 and sends a new frame there. The reply retraces the path.',
                },
                {
                  device: 'r1',
                  command: 'show ip route',
                  caption:
                    'Both floors are `C` (connected) routes: the router knows them because it has an up interface with an address in each.',
                },
                {
                  device: 'r1',
                  command: 'show arp',
                  caption:
                    'The router learned one neighbour on each side (the lines with an age; the `-` lines are its own addresses): it is a host on both networks at once.',
                },
              ],
              watch: [
                { device: 'pc2', table: 'arp' },
                { device: 'r1', table: 'arp' },
              ],
            },
          },
          {
            text: 'A router has one interface in each network it joins, each with an address on that subnet. Hosts use that address as their default gateway, and by convention it is often the first usable address of the subnet.',
            check: {
              prompt: 'What is the first usable address of `172.16.8.0/24`?',
              options: [
                {
                  id: 'n0',
                  text: '172.16.8.0',
                  feedback:
                    'That is the network address: it names the subnet and cannot be given to a device.',
                },
                {
                  id: 'n1',
                  text: '172.16.8.1',
                },
                {
                  id: 'n254',
                  text: '172.16.8.254',
                  feedback:
                    'That is the last usable address. Some networks use it for the gateway, but it is not the first.',
                },
              ],
              correct: 'n1',
              why: 'The network address .0 is reserved, so .1 is the first address a device can use.',
            },
          },
          {
            text: 'A router keeps a [[routing table]]: a list of the networks it knows and which interface leads to each one, like signs at a road junction. Every interface that has an address and is switched on adds a “connected” line. Build an example.',
            widget: {
              kind: 'table',
              title: 'Routing table of an example router',
              columns: ['Network', 'Reached via'],
              rows: [
                {
                  cells: ['192.168.1.0/24', 'connected, Gi0/0'],
                  text: 'Gi0/0 has an address in 192.168.1.0/24 and is up, so that network is directly reachable.',
                },
                {
                  cells: ['192.168.2.0/24', 'connected, Gi0/1'],
                  text: 'The same for Gi0/1. An interface with no address, or one that is down, adds nothing.',
                },
                {
                  cells: ['0.0.0.0/0', 'via 203.0.113.1'],
                  text: 'A default route: anything not listed goes to the next router.',
                },
              ],
            },
          },
          {
            text: 'Recap. A router joins subnets, with one interface and one address in each. Hosts send remote traffic to that address, their default gateway. The router’s routing table lists the networks it can reach, and `show ip route` displays it.',
            check: {
              prompt:
                'pc2 (`172.16.2.20/24`) pings pc1 (`172.16.1.10`). Where does pc2 send the frame carrying the echo request?',
              options: [
                {
                  id: 'pc1',
                  text: 'Straight to pc1’s MAC address',
                  feedback: 'pc2 can only ARP on its own subnet, so it can never learn pc1’s MAC.',
                },
                { id: 'router', text: 'To the router’s MAC address on floor 2' },
                {
                  id: 'broadcast',
                  text: 'To the broadcast MAC address',
                  feedback: 'Broadcasts stay on the local subnet; the router would not forward it.',
                },
              ],
              correct: 'router',
              why: '172.16.1.10 is not in pc2’s subnet, so the frame goes to the default gateway’s MAC while the IP header still says 172.16.1.10. The router then builds a new frame for floor 1.',
            },
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-router-interface',
        conceptId: 'w2-local-remote',
        title: 'Try it: bring a router interface up',
        objective:
          'Router r1 joins 172.16.1.0/24 and 172.16.2.0/24, but its floor 2 interface was never configured. Configure it in IOS and check the routing table.',
        scenario: {
          seed: 252,
          devices: [
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '172.16.1.1/24' } },
            },
            { kind: 'switch', id: 'sw1', name: 'SW-F1' },
            { kind: 'switch', id: 'sw2', name: 'SW-F2' },
            { kind: 'host', id: 'pc1', ip: '172.16.1.10/24', gateway: '172.16.1.1' },
            { kind: 'host', id: 'pc2', ip: '172.16.2.20/24', gateway: '172.16.2.1' },
          ],
          links: [
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'r1:Gi0/1', b: 'sw2:Fa0/8' },
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc2:eth0', b: 'sw2:Fa0/1' },
          ],
        },
        consoles: ['r1', 'pc1', 'pc2'],
        tasks: [
          {
            device: 'r1',
            command: 'configure terminal',
            why: 'IOS changes are made in configuration mode. The prompt changes to `(config)#`.',
            explain: 'You are now in global configuration mode.',
            accept: ['conf t', 'config t', 'configure t'],
          },
          {
            device: 'r1',
            command: 'interface gi0/1',
            why: 'Select the floor 2 interface. IOS accepts short names: `gi0/1` means GigabitEthernet0/1.',
            explain: 'The prompt shows `(config-if)#`: the next commands apply to this interface.',
            accept: ['int gi0/1', 'interface GigabitEthernet0/1', 'int GigabitEthernet0/1'],
          },
          {
            device: 'r1',
            command: 'ip address 172.16.2.1 255.255.255.0',
            why: 'The interface needs an address in floor 2’s subnet: the gateway pc2 already expects. IOS takes the mask in dotted decimal.',
            explain: 'The address is set, but the interface is still administratively down.',
          },
          {
            device: 'r1',
            command: 'no shutdown',
            why: 'Router interfaces start disabled. The “no” form of `shutdown` enables it.',
            explain: 'The interface comes up: it can now send and receive on floor 2.',
            accept: ['no shut'],
          },
          {
            device: 'r1',
            command: 'end',
            why: '`show` commands run in exec mode. `end` leaves configuration mode in one step.',
            explain: 'Back at the `#` prompt.',
          },
          {
            device: 'r1',
            command: 'show ip route',
            why: 'Check what the router now knows.',
            explain:
              'A new `C` line for 172.16.2.0/24 (and an `L` line for 172.16.2.1): connected routes appear as soon as an interface has an address and is up.',
            accept: ['sh ip route', 'sh ip ro', 'show ip ro'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-route-table',
        missionOnly: true,
        conceptId: 'w2-local-remote',
        prompt:
          'In the Try it you ran `show ip route` after enabling Gi0/1. Which code marks the floor 2 network, and why did that line only appear once the interface was up?',
        answer: {
          type: 'choice',
          correct: 'c-up',
          options: [
            {
              id: 's',
              text: 'S: you added a static route for it',
              feedback: 'You never typed an ip route command on the router.',
            },
            { id: 'c-up', text: 'C: connected routes exist only while the interface is up' },
            {
              id: 'l',
              text: 'L: it is the router’s local network',
              feedback: 'L lines are /32 entries for the router’s own addresses.',
            },
          ],
        },
        hints: [
          'Look at the letter at the start of the 172.16.2.0/24 line.',
          'The router learned this network from its own interface configuration.',
          'What happened to routes on an interface that is administratively down?',
        ],
        explanation:
          'Directly connected networks appear as C routes (with L for the router’s own address) only while the interface is up. A shut interface removes its routes, which is why a single shutdown can cut off a whole subnet.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain how a ping from pc2 reaches pc1 in another subnet, and what the router interface needed before it could carry that traffic.',
        rubric: [
          {
            idea: 'pc2 sees the destination is remote and sends the frame to its default gateway',
            keywords: ['gateway', 'remote', 'default route'],
          },
          {
            idea: 'The interface needed an address in the subnet and had to be enabled (it starts shut down)',
            keywords: ['shut', 'no shutdown', 'enabled', 'ip address', 'address'],
          },
          {
            idea: 'An up interface with an address adds a connected (C) route',
            keywords: ['connected', 'c route', 'routing table', 'show ip route'],
          },
          {
            idea: 'The router forwards between the subnets (hosts send off-subnet traffic to it)',
            keywords: ['router', 'forward', 'route'],
          },
        ],
        modelAnswer:
          'pc2 sees that 172.16.1.10 is outside its own 172.16.2.0/24, so it ARPs for its default gateway, 172.16.2.1, and sends the frame to the router’s MAC while the IP header still says 172.16.1.10. For that to work the router’s Gi0/1 needed an address in floor 2’s subnet and had to be enabled with no shutdown, because router interfaces start shut down. Once up, it added a connected C route for 172.16.2.0/24. The router looks up 172.16.1.0/24, ARPs for pc1 on floor 1, and forwards the packet in a new frame; the reply takes the reverse path through pc1’s own gateway.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-floor',
        conceptId: 'w2-local-remote',
        title: 'Connect the floors',
        objective:
          'Make pc1 (floor 1) and pc2 (floor 2) able to ping each other through R1-EDGE, following the addressing plan in the ticket. There is more than one problem.',
        scenario: {
          seed: 61,
          devices: [
            {
              kind: 'router',
              id: 'r1',
              name: 'R1-EDGE',
              interfaces: { 'Gi0/0': { ip: '10.10.10.1/24' } },
            },
            { kind: 'switch', id: 'sw1', name: 'SW-FLOOR1' },
            { kind: 'switch', id: 'sw2', name: 'SW-FLOOR2' },
            { kind: 'host', id: 'pc1', ip: '10.10.10.10/24' },
            { kind: 'host', id: 'pc2', ip: '10.10.20.20/24', gateway: '10.10.20.1' },
          ],
          links: [
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'r1:Gi0/1', b: 'sw2:Fa0/8' },
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc2:eth0', b: 'sw2:Fa0/1' },
          ],
        },
        consoles: ['pc1', 'pc2', 'r1', 'sw1', 'sw2'],
        checks: [
          {
            type: 'host-gateway',
            host: 'pc1',
            gateway: '10.10.10.1',
            description: 'pc1 sends off-subnet traffic to R1-EDGE',
          },
          {
            type: 'reach',
            from: 'pc2',
            to: '10.10.20.1',
            description: 'pc2 can reach its gateway',
          },
          {
            type: 'reach',
            from: 'pc1',
            to: '10.10.20.20',
            description: 'pc1 gets replies from pc2',
          },
          {
            type: 'reach',
            from: 'pc2',
            to: '10.10.10.10',
            description: 'pc2 gets replies from pc1',
          },
        ],
        hints: [
          'Gather evidence first: `show ip interface brief` on R1-EDGE, and `ip route` on both PCs. Which part of the path is missing on each device?',
          'Two problems. R1-EDGE’s floor 2 interface has no address and is administratively down. And one PC has no default gateway, so it cannot reply to anything off its subnet.',
          'On R1-EDGE: configuration mode, select GigabitEthernet0/1, give it floor 2’s gateway address with mask 255.255.255.0, then enable it with the “no” form of the command that disables an interface. On pc1: add a default route via the router’s floor 1 address.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'interface gi0/1' },
          { device: 'r1', command: 'ip address 10.10.20.1 255.255.255.0' },
          { device: 'r1', command: 'no shutdown' },
          { device: 'pc1', command: 'ip route add default via 10.10.10.1' },
        ],
        difficulty: 'medium',
        tags: ['addressing', 'routing', 'troubleshooting'],
        minutes: 15,
        story:
          'Ticket #214: The router R1-EDGE was replaced, and now floor 1 cannot reach floor 2. The plan: floor 1 is 10.10.10.0/24 with the router at 10.10.10.1 (interface Gi0/0); floor 2 is 10.10.20.0/24 with the router at 10.10.20.1 (interface Gi0/1). Each PC must use its own floor’s router address as its default gateway.',
        start:
          'Run `show ip interface brief` on R1-EDGE to see which router interfaces have an address and are up. Then run `ip route` on pc1 and on pc2.',
        writeup:
          'There were two faults. R1-EDGE’s floor 2 interface Gi0/1 had no address and was shut down (`show ip interface brief`), and pc1 had no default gateway (`ip route` shows no default). The fix is `ip address 10.10.20.1 255.255.255.0` and `no shutdown` on Gi0/1, plus `ip route add default via 10.10.10.1` on pc1. Lesson: inter-subnet traffic needs both a working router interface and hosts that know to use it; check every hop.',
      },
    ],
  },
];
