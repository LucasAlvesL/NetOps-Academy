import { Concept, Mission } from '../../learning/mission.model';

/**
 * World 1 — The Link Layer: frames and MAC addresses, how switches learn, ARP, and a boss mission
 * that ends a broadcast storm. VLANs and Spanning Tree are introduced as concepts here and
 * practised in later worlds.
 */

export const W1_CONCEPTS: readonly Concept[] = [
  {
    id: 'w1-frames',
    worldId: 'w1',
    title: 'Ethernet frames and MAC addresses',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w1-frames-r1',
        conceptId: 'w1-frames',
        prompt: 'How many bits long is a MAC address?',
        answer: {
          type: 'number',
          value: 48,
          misconceptions: [
            { match: ['6'], feedback: 'That is the number of bytes. How many bits is that?' },
            { match: ['32'], feedback: '32 bits is an IPv4 address.' },
          ],
        },
        hints: [
          'A MAC is written as six pairs of hex digits.',
          'Each pair of hex digits is one byte.',
          'Six bytes of eight bits each.',
        ],
        explanation: '6 bytes × 8 bits = 48 bits, written as 12 hex digits.',
      },
      {
        kind: 'question',
        id: 'w1-frames-r2',
        conceptId: 'w1-frames',
        prompt: 'What do the first three bytes of a MAC address usually identify?',
        answer: {
          type: 'choice',
          correct: 'vendor',
          options: [
            { id: 'vendor', text: 'The manufacturer of the network card (the OUI)' },
            {
              id: 'network',
              text: 'The network the device belongs to',
              feedback: 'MAC addresses are flat: they say nothing about where a device is.',
            },
            {
              id: 'port',
              text: 'The switch port the device is plugged into',
              feedback: 'The switch learns the port; the MAC itself never contains it.',
            },
          ],
        },
        hints: [
          'MAC addresses are burned in at the factory.',
          'The IEEE hands out blocks of addresses to companies.',
          'The block prefix is called the Organizationally Unique Identifier.',
        ],
        explanation:
          'The first 3 bytes are the OUI, assigned to the vendor. Analysts use it to spot unexpected hardware, like a cheap Wi-Fi dongle on a server VLAN.',
      },
    ],
  },
  {
    id: 'w1-switching',
    worldId: 'w1',
    title: 'How switches learn and forward',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w1-switching-r1',
        conceptId: 'w1-switching',
        prompt:
          'A switch receives a unicast frame for a MAC address that is not in its table. What does it do?',
        answer: {
          type: 'choice',
          correct: 'flood',
          options: [
            {
              id: 'drop',
              text: 'Drops the frame',
              feedback: 'Then no new device could ever be reached. Switches are more helpful.',
            },
            { id: 'flood', text: 'Sends it out every port except the one it came in on' },
            {
              id: 'arp',
              text: 'Sends an ARP request to find the owner',
              feedback: 'ARP is a host protocol for IP addresses. Switches never ARP for frames.',
            },
          ],
        },
        hints: [
          'The switch does not know where the destination is. Where might it be?',
          'An unknown destination is treated much like a broadcast.',
          'The frame never goes back out of the port it arrived on.',
        ],
        explanation:
          'Unknown unicast is flooded to every other port. When the destination answers, the switch learns its port and later frames go only there.',
      },
      {
        kind: 'question',
        id: 'w1-switching-r2',
        conceptId: 'w1-switching',
        prompt:
          'An attacker fills a switch’s MAC table with thousands of fake addresses. Why is that useful to them?',
        answer: {
          type: 'choice',
          correct: 'hub',
          options: [
            {
              id: 'crash',
              text: 'The switch reboots and the network goes down',
              feedback: 'Some do, but the classic goal is quieter and more useful to a spy.',
            },
            { id: 'hub', text: 'The switch floods every frame, so the attacker can sniff them' },
            {
              id: 'ip',
              text: 'The attacker’s IP address becomes trusted',
              feedback: 'MAC tables know nothing about IP addresses or trust.',
            },
          ],
        },
        hints: [
          'What does a switch do with a frame whose destination is not in its table?',
          'With a full table, real hosts can no longer be learned.',
          'Then frames for them go out of every port, including the attacker’s.',
        ],
        explanation:
          'MAC flooding turns the switch into a hub: frames for unlearned hosts are flooded to every port, where the attacker captures them. Port security, which limits MACs per port, stops it.',
      },
    ],
  },
  {
    id: 'w1-arp',
    worldId: 'w1',
    title: 'ARP and its weaknesses',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w1-arp-r1',
        conceptId: 'w1-arp',
        prompt: 'ARP maps one kind of address to another. Which mapping does it provide?',
        answer: {
          type: 'choice',
          correct: 'ip-mac',
          options: [
            { id: 'ip-mac', text: 'IP address → MAC address' },
            {
              id: 'mac-ip',
              text: 'MAC address → IP address',
              feedback: 'The host already knows the IP it wants to reach. What is it missing?',
            },
            {
              id: 'name-ip',
              text: 'Hostname → IP address',
              feedback: 'That is DNS, which you will meet in the services world.',
            },
          ],
        },
        hints: [
          'A host wants to send to 10.0.0.20. What does it need to build the Ethernet frame?',
          'The frame needs a destination MAC address.',
          'ARP asks “who has this IP?”',
        ],
        explanation: 'ARP resolves a known IPv4 address into the MAC needed for the frame.',
      },
      {
        kind: 'question',
        id: 'w1-arp-r2',
        conceptId: 'w1-arp',
        prompt:
          'Which switch feature checks ARP replies against trusted DHCP records and drops forged ones?',
        answer: {
          type: 'choice',
          correct: 'dai',
          options: [
            { id: 'dai', text: 'Dynamic ARP Inspection' },
            {
              id: 'portsec',
              text: 'Port security',
              feedback: 'Port security limits how many MACs a port learns. It does not read ARP.',
            },
            {
              id: 'stp',
              text: 'Spanning Tree',
              feedback: 'Spanning Tree prevents loops. It never looks inside ARP.',
            },
          ],
        },
        hints: [
          'The feature has to inspect the content of ARP messages.',
          'It compares the claimed IP-to-MAC pair with a trusted binding table.',
          'Its name says exactly what it does to ARP.',
        ],
        explanation:
          'Dynamic ARP Inspection validates ARP against the DHCP snooping binding table and drops spoofed replies.',
      },
    ],
  },
  {
    id: 'w1-loops',
    worldId: 'w1',
    title: 'Loops, Spanning Tree and VLANs',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w1-loops-r1',
        conceptId: 'w1-loops',
        prompt:
          'Two switches are joined by two cables and Spanning Tree is off. One host sends a single broadcast. What happens?',
        answer: {
          type: 'choice',
          correct: 'storm',
          options: [
            {
              id: 'twice',
              text: 'The other switch receives it twice, then it stops',
              feedback:
                'Each copy is flooded again on arrival, including back over the other cable.',
            },
            { id: 'storm', text: 'Copies circle forever and multiply until the network collapses' },
            {
              id: 'ttl',
              text: 'It loops until its TTL runs out',
              feedback: 'Ethernet frames have no TTL. That is exactly why loops are so dangerous.',
            },
          ],
        },
        hints: [
          'What does a switch do with every broadcast it receives?',
          'Does an Ethernet header have any field that counts hops?',
          'Each copy arriving over one cable is flooded back over the other.',
        ],
        explanation:
          'Ethernet has no TTL, so broadcasts circulate forever and multiply: a broadcast storm. Spanning Tree blocks redundant links to prevent it.',
      },
      {
        kind: 'question',
        id: 'w1-loops-r2',
        conceptId: 'w1-loops',
        prompt:
          'Finance and Guest Wi-Fi share one switch. What splits them into separate broadcast domains without buying hardware?',
        answer: {
          type: 'choice',
          correct: 'vlan',
          options: [
            { id: 'vlan', text: 'VLANs' },
            {
              id: 'stp',
              text: 'Spanning Tree',
              feedback:
                'Spanning Tree removes loops. Everyone would still share one broadcast domain.',
            },
            {
              id: 'mask',
              text: 'Giving them different subnet masks',
              feedback:
                'Different subnets on one LAN still share broadcasts, and a host can just change its IP.',
            },
          ],
        },
        hints: [
          'You want two logical LANs on one physical switch.',
          'Each port is assigned to a group, and frames never cross between groups.',
          'The word is short for “virtual LAN”.',
        ],
        explanation:
          'VLANs make one switch behave like several. Traffic between VLANs must go through a router or firewall, where it can be filtered.',
      },
    ],
  },
];

export const W1_MISSIONS: readonly Mission[] = [
  {
    id: 'w1-m1-frames',
    worldId: 'w1',
    title: 'Anatomy of a Frame',
    summary: 'MAC addresses, broadcast and what every Ethernet frame carries.',
    minutes: 12,
    goals: [
      'You will be able to name the fields of an Ethernet frame and say what each one is for.',
      'You will be able to read a MAC address and spot the broadcast address.',
      'You will be able to see, with `tcpdump -e`, who sent a frame and who it was for.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-frames',
        conceptId: 'w1-frames',
        title: 'The Ethernet frame',
        cards: [
          {
            text: 'Why this matters: every message on your home or office network travels inside an Ethernet frame. Learn to read one and you can see which device talked to which, even when a device lies about itself.',
          },
          {
            text: 'On a wired network, every message travels inside an [[ethernet]] frame. A frame carries data from one network card to the next one on the same cable. Think of it as a local delivery van: it only knows the next stop, never the final destination across the internet.',
          },
          {
            text: 'The front of a frame, its header, is 14 bytes: two hardware addresses and a type. Open every field of this frame.',
            widget: {
              kind: 'header',
              title: 'Ethernet frame',
              fields: [
                {
                  name: 'Destination MAC',
                  value: 'a4:5e:60:11:22:33',
                  text: '6 bytes. It comes first, so a switch can decide where to send the frame before the rest has even arrived.',
                  size: 6,
                },
                {
                  name: 'Source MAC',
                  value: '3c:22:fb:0a:11:7e',
                  text: '6 bytes. The sender’s card. Switches learn from this field.',
                  size: 6,
                },
                {
                  name: 'EtherType',
                  value: '0x0800',
                  text: '2 bytes naming the payload: `0x0800` IPv4, `0x0806` ARP, `0x86dd` IPv6.',
                  size: 2,
                },
                {
                  name: 'Payload',
                  value: '46–1500 bytes',
                  text: 'The packet being carried, for example an IP packet.',
                  size: 8,
                },
                {
                  name: 'FCS',
                  value: '4 bytes',
                  text: 'Frame check sequence: a checksum at the end. A frame with a bad FCS is dropped silently.',
                  size: 2,
                },
              ],
            },
          },
          {
            text: 'A [[mac address]] is the hardware address of a network card. It is 48 bits, written as 6 bytes in hex, like `3c:22:fb:0a:11:7e`. The first 3 bytes name the manufacturer (this part is called the [[oui]]); the last 3 are a serial number the manufacturer picks.',
            check: {
              prompt: 'How many bits are in `3c:22:fb:0a:11:7e`?',
              options: [
                {
                  id: 'b32',
                  text: '32',
                  feedback:
                    'That is the size of an IPv4 address. Count the bytes and multiply by 8.',
                },
                {
                  id: 'b48',
                  text: '48',
                },
                {
                  id: 'b64',
                  text: '64',
                  feedback: 'Count the pairs of hex digits: each pair is one byte.',
                },
              ],
              correct: 'b48',
              why: '6 bytes × 8 bits = 48 bits.',
            },
          },
          {
            text: 'One destination is special: `ff:ff:ff:ff:ff:ff`, the [[broadcast]] address, with all 48 bits set to 1. A frame sent there goes to every device on the local network. Each `ff` is one byte with all bits on: make it.',
            widget: {
              kind: 'bits',
              target: 255,
            },
            check: {
              prompt:
                'A host sends a frame to `ff:ff:ff:ff:ff:ff` into a switch with 10 devices plugged in. Where does the frame go?',
              options: [
                {
                  id: 'switch',
                  text: 'Only to the switch itself',
                  feedback:
                    'The switch is a messenger, not the receiver. Who does “everyone” include?',
                },
                {
                  id: 'all',
                  text: 'Out of every other port, to all the other devices',
                },
                {
                  id: 'first',
                  text: 'To the first device that answers',
                  feedback:
                    'Frames are not offered one device at a time. A broadcast is delivered to everyone at once.',
                },
              ],
              correct: 'all',
              why: '`ff:ff:ff:ff:ff:ff` means everyone. The switch copies the frame out of every port except the one it came in on.',
            },
          },
          {
            text: 'Nothing in a frame is checked. Any device can write any source MAC address it likes, like writing a fake return address on an envelope. Remember this: many attacks you will study later start with a faked source address.',
            check: {
              prompt: 'A frame arrives with source MAC `00:11:22:33:44:55`. What does that prove?',
              options: [
                {
                  id: 'sender',
                  text: 'That the card with that MAC sent it',
                  feedback:
                    'Switches and hosts take the field on trust: nothing checks it against the real card.',
                },
                {
                  id: 'nothing',
                  text: 'Only that someone wrote that value into the header',
                },
              ],
              correct: 'nothing',
              why: 'The source MAC is just bytes the sender chose. It is evidence, not proof.',
            },
          },
          {
            text: 'Watch a broadcast in action. pca wants to reach pcb, so it first asks “who has 10.6.0.20?” to everyone. Watch which computers receive the question, and which ones receive the answer.',
            widget: {
              kind: 'scenario',
              title: 'One question to everyone',
              scenario: {
                seed: 111,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw1',
                    name: 'SW-OFFICE',
                  },
                  {
                    kind: 'host',
                    id: 'pca',
                    ip: '10.6.0.10/24',
                    mac: '02:00:00:06:00:0a',
                  },
                  {
                    kind: 'host',
                    id: 'pcb',
                    ip: '10.6.0.20/24',
                    mac: '02:00:00:06:00:14',
                  },
                  {
                    kind: 'host',
                    id: 'pcc',
                    ip: '10.6.0.30/24',
                  },
                ],
                links: [
                  {
                    a: 'pca:eth0',
                    b: 'sw1:Fa0/1',
                  },
                  {
                    a: 'pcb:eth0',
                    b: 'sw1:Fa0/2',
                  },
                  {
                    a: 'pcc:eth0',
                    b: 'sw1:Fa0/3',
                  },
                ],
              },
              beats: [
                {
                  device: 'pca',
                  command: 'ping -c 1 10.6.0.20',
                  caption:
                    'The question goes to `ff:ff:ff:ff:ff:ff`, so the switch copies it to pcb and pcc. Only pcb answers, and its answer goes to pca alone. The ping that follows also travels only between pca and pcb.',
                },
                {
                  device: 'pcc',
                  command: 'tcpdump -e -c 3',
                  caption:
                    'pcc’s capture shows a single frame: the broadcast question from `02:00:00:06:00:0a` to `ff:ff:ff:ff:ff:ff`. It never saw the private messages between pca and pcb.',
                },
              ],
            },
          },
          {
            text: 'Recap. An Ethernet header holds the destination MAC, the source MAC and the EtherType. A MAC address is 6 bytes in hex, and its first 3 bytes name the maker. `ff:ff:ff:ff:ff:ff` reaches everyone, and nobody checks the source address.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-read-frames',
        conceptId: 'w1-frames',
        title: 'Try it: read real frames',
        objective:
          'Make two computers talk, then read the frames with `tcpdump -e` and match the addresses to the machines.',
        scenario: {
          seed: 112,
          devices: [
            {
              kind: 'switch',
              id: 'sw1',
              name: 'SW-OFFICE',
            },
            {
              kind: 'host',
              id: 'pca',
              ip: '10.6.0.10/24',
              mac: '02:00:00:06:00:0a',
            },
            {
              kind: 'host',
              id: 'pcb',
              ip: '10.6.0.20/24',
              mac: '02:00:00:06:00:14',
            },
            {
              kind: 'host',
              id: 'pcc',
              ip: '10.6.0.30/24',
            },
          ],
          links: [
            {
              a: 'pca:eth0',
              b: 'sw1:Fa0/1',
            },
            {
              a: 'pcb:eth0',
              b: 'sw1:Fa0/2',
            },
            {
              a: 'pcc:eth0',
              b: 'sw1:Fa0/3',
            },
          ],
        },
        consoles: ['pca', 'pcb', 'pcc'],
        tasks: [
          {
            device: 'pca',
            command: 'ip addr',
            why: 'First find pca’s own MAC address, so you can recognise it in the capture.',
            explain:
              'The line `link/ether 02:00:00:06:00:0a` is pca’s MAC address. `brd ff:ff:ff:ff:ff:ff` reminds you of the broadcast address.',
            accept: ['ip a', 'ip address', 'ip addr show', 'ip address show'],
          },
          {
            device: 'pca',
            command: 'ping -c 1 10.6.0.20',
            why: 'Make pca talk to pcb, so there are frames to read.',
            explain:
              '`1 received`: pcb answered. Four frames crossed the cable: an ARP question and answer, then the ping and its reply.',
          },
          {
            device: 'pca',
            command: 'tcpdump -e -c 4',
            why: '`-e` shows the two MAC addresses of each frame: sender first, then receiver.',
            explain:
              'Line 1: `02:00:00:06:00:0a > ff:ff:ff:ff:ff:ff` is pca asking everyone. Line 2: `02:00:00:06:00:14 > 02:00:00:06:00:0a` is pcb answering pca directly. The last two lines are the ping, between the same two MACs.',
          },
          {
            device: 'pcc',
            command: 'tcpdump -e -c 4',
            why: 'Now look from a bystander. What did pcc see of that conversation?',
            explain:
              'Only one frame: the broadcast question. Frames for one machine go only to that machine; broadcasts go to everyone.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-mac-bits',
        conceptId: 'w1-frames',
        prompt: 'A MAC address is written as 12 hex digits. How many bytes is that?',
        answer: {
          type: 'number',
          value: 6,
          misconceptions: [
            { match: ['12'], feedback: 'Each byte is written as two hex digits.' },
            { match: ['48'], feedback: '48 is the number of bits. Divide into bytes.' },
          ],
        },
        hints: [
          'One hex digit is 4 bits.',
          'One byte is 8 bits, so it takes two hex digits.',
          'Divide the number of hex digits by two.',
        ],
        explanation: '12 hex digits ÷ 2 digits per byte = 6 bytes (48 bits).',
      },
      {
        kind: 'question',
        id: 'q-broadcast-mac',
        conceptId: 'w1-frames',
        prompt: 'Write the Ethernet broadcast address.',
        answer: {
          type: 'text',
          accept: ['ff:ff:ff:ff:ff:ff', 'ffff.ffff.ffff', 'ff-ff-ff-ff-ff-ff', 'ffffffffffff'],
          misconceptions: [
            {
              match: ['255.255.255.255'],
              feedback:
                'That is the IPv4 broadcast address. Ethernet addresses are written in hex.',
            },
          ],
          placeholder: 'xx:xx:xx:xx:xx:xx',
        },
        hints: [
          'A broadcast is addressed to everyone. Which bit pattern could mean “everyone”?',
          'Every one of the 48 bits is set to 1.',
          'Four 1-bits make the largest hex digit. Write six bytes of it.',
        ],
        explanation: 'All 48 bits are 1: ff:ff:ff:ff:ff:ff.',
      },
      {
        kind: 'question',
        id: 'q-oui',
        conceptId: 'w1-frames',
        prompt:
          'Your asset inventory says every PC in the office is from one vendor. A capture shows a source MAC whose first three bytes belong to a different vendor. What is the best first conclusion?',
        answer: {
          type: 'choice',
          correct: 'investigate',
          options: [
            {
              id: 'safe',
              text: 'Nothing: MAC addresses are random',
              feedback: 'The first three bytes are assigned to manufacturers. They are not random.',
            },
            { id: 'investigate', text: 'An unknown device may be on the network; find it' },
            {
              id: 'proof',
              text: 'It is proof of an attack',
              feedback:
                'MACs can be changed and inventories are often wrong. It is a lead, not proof.',
            },
          ],
        },
        hints: [
          'What do the first three bytes of a MAC identify?',
          'They are the vendor’s Organizationally Unique Identifier.',
          'Can a source MAC be faked? So how strong is this evidence?',
        ],
        explanation:
          'The OUI points at unexpected hardware: a rogue access point, a personal device, or a planted implant. It is a lead to investigate, not a verdict, because MACs can be spoofed.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Describe an Ethernet frame header to a new colleague: its fields and what each one is for.',
        rubric: [
          { idea: 'Destination MAC address: who should receive it', keywords: ['destination'] },
          { idea: 'Source MAC address: who sent it', keywords: ['source'] },
          {
            idea: 'EtherType: which protocol is carried inside',
            keywords: ['ethertype', 'type', 'protocol'],
          },
          {
            idea: 'Nothing is authenticated: the source MAC can be forged',
            keywords: ['spoof', 'forge', 'fake', 'not verified', 'authenticat', 'trust'],
          },
        ],
        modelAnswer:
          'An Ethernet header has three fields: the 6-byte destination MAC (a single card, or ff:ff:ff:ff:ff:ff for broadcast), the 6-byte source MAC of the sender, and the 2-byte EtherType saying what is inside, such as 0x0800 for IPv4 or 0x0806 for ARP. None of it is authenticated, so any device can forge its source MAC.',
      },
    ],
  },
  {
    id: 'w1-m2-learning',
    worldId: 'w1',
    title: 'How Switches Learn',
    summary: 'Watch a MAC address table fill up, and see why attackers want to overflow it.',
    minutes: 15,
    goals: [
      'You will be able to explain how a switch learns where each device is.',
      'You will be able to read a switch’s MAC address table with `show mac address-table`.',
      'You will be able to explain why flooding a switch with fake addresses is dangerous.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-mac-table',
        conceptId: 'w1-switching',
        title: 'How a switch learns',
        cards: [
          {
            text: 'Why this matters: a switch decides where every message in an office goes. Understanding how it learns explains why networks work without setup, and why some attacks can trick a switch into handing traffic to the wrong person.',
          },
          {
            text: 'A switch sends each frame only where it needs to go. To do that it keeps a [[mac address table]]: a list of which MAC address lives behind which [[switch port]]. When the switch starts, that list is empty.',
          },
          {
            text: 'The switch learns from the source address of every frame that arrives, like a receptionist who notes which desk each caller rings from. Watch the table fill as devices talk.',
            widget: {
              kind: 'table',
              title: 'MAC address table of sw1',
              columns: ['MAC address', 'Port'],
              rows: [
                {
                  cells: ['aa:aa:aa:00:00:01', 'Fa0/1'],
                  text: 'pc1 sends a frame. Its source MAC arrives on Fa0/1, so the switch writes that down.',
                },
                {
                  cells: ['aa:aa:aa:00:00:02', 'Fa0/2'],
                  text: 'pc2 replies. The switch learns pc2 from the reply’s source MAC.',
                },
                {
                  cells: ['aa:aa:aa:00:00:03', 'Fa0/3'],
                  text: 'pc3 appears only once it sends something itself. Until then, the switch has no idea where it is.',
                },
              ],
            },
            check: {
              prompt:
                'pc3 has been plugged in for an hour but has not sent a single frame. Does the switch know which port pc3 is on?',
              options: [
                {
                  id: 'yes-link',
                  text: 'Yes: it saw the cable light come on',
                  feedback:
                    'A cable light says “something is plugged in”, not which MAC address it has.',
                },
                {
                  id: 'no',
                  text: 'No: it only learns from frames pc3 sends',
                },
              ],
              correct: 'no',
              why: 'The switch learns only from the source address of frames that arrive. A silent device stays unknown until it talks.',
            },
          },
          {
            text: 'To send a frame on, the switch looks up the destination MAC. Known: the frame goes out of that one port. Unknown, or a broadcast: the switch copies it out of every other port. This is called [[flooding]].',
            check: {
              prompt:
                'sw1 knows pc1 (Fa0/1) and pc2 (Fa0/2). pc1 sends a frame to pc3’s MAC, which is not in the table. What does sw1 do?',
              options: [
                {
                  id: 'drop',
                  text: 'Drops the frame',
                  feedback:
                    'Dropping would make every new device unreachable. Switches have a fallback for unknown destinations.',
                },
                {
                  id: 'flood',
                  text: 'Floods it out of every other port',
                },
                {
                  id: 'back',
                  text: 'Sends it back to pc1',
                  feedback: 'A switch never sends a frame back out of the port it arrived on.',
                },
              ],
              correct: 'flood',
              why: 'Unknown destination: flood. pc3 receives a copy, and when it answers, the switch learns its port.',
            },
          },
          {
            text: 'Entries expire: if a device stays silent for a while (300 seconds on Cisco switches), its line is removed. On a Cisco switch, `show mac address-table` lists what the switch has learned so far.',
          },
          {
            text: 'Watch a switch learn. Its table starts empty. pc1 pings pc3: watch the table on the right gain one line per device, at the moment each one sends its first frame. pc2 stays silent, so it is never learned.',
            widget: {
              kind: 'scenario',
              title: 'An empty table fills up',
              scenario: {
                seed: 121,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw1',
                    name: 'SW-ACCESS',
                  },
                  {
                    kind: 'host',
                    id: 'pc1',
                    ip: '10.9.0.10/24',
                  },
                  {
                    kind: 'host',
                    id: 'pc2',
                    ip: '10.9.0.20/24',
                  },
                  {
                    kind: 'host',
                    id: 'pc3',
                    ip: '10.9.0.30/24',
                  },
                ],
                links: [
                  {
                    a: 'pc1:eth0',
                    b: 'sw1:Fa0/1',
                  },
                  {
                    a: 'pc2:eth0',
                    b: 'sw1:Fa0/2',
                  },
                  {
                    a: 'pc3:eth0',
                    b: 'sw1:Fa0/3',
                  },
                ],
              },
              beats: [
                {
                  device: 'sw1',
                  command: 'show mac address-table',
                  caption: 'The table is empty: the switch has not seen any frame yet.',
                },
                {
                  device: 'pc1',
                  command: 'ping -c 1 10.9.0.30',
                  caption:
                    'pc1’s first frame teaches the switch “pc1 is on Fa0/1”. It is a broadcast, so it is flooded to pc2 and pc3. pc3’s answer teaches “pc3 is on Fa0/3”, and that answer goes only to Fa0/1.',
                },
                {
                  device: 'sw1',
                  command: 'show mac address-table',
                  caption:
                    'Two lines: pc1 on Fa0/1 and pc3 on Fa0/3. pc2 received a copy of the broadcast but never sent anything, so it is not in the table.',
                },
              ],
              watch: [
                {
                  device: 'sw1',
                  table: 'mac',
                },
              ],
            },
          },
          {
            text: 'Recap. A switch learns the source MAC address and port of every frame it receives. It sends a frame out of one port if it knows the destination, and floods it otherwise. `show mac address-table` shows what it has learned.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-mac-table',
        conceptId: 'w1-switching',
        title: 'Try it: watch a switch learn',
        objective: 'Read the switch’s table, make traffic, read it again, then clear it.',
        scenario: {
          seed: 122,
          devices: [
            {
              kind: 'switch',
              id: 'sw1',
              name: 'SW-LAB',
            },
            {
              kind: 'host',
              id: 'hosta',
              ip: '10.9.1.10/24',
            },
            {
              kind: 'host',
              id: 'hostb',
              ip: '10.9.1.20/24',
            },
          ],
          links: [
            {
              a: 'hosta:eth0',
              b: 'sw1:Fa0/4',
            },
            {
              a: 'hostb:eth0',
              b: 'sw1:Fa0/6',
            },
          ],
        },
        consoles: ['hosta', 'hostb', 'sw1'],
        tasks: [
          {
            device: 'sw1',
            command: 'show mac address-table',
            why: 'See what the switch knows before any traffic.',
            explain:
              'The table has headings but no lines: `Total Mac Addresses for this criterion: 0`. The switch knows nobody yet.',
            accept: ['sh mac address-table'],
          },
          {
            device: 'hosta',
            command: 'ping -c 1 10.9.1.20',
            why: 'A ping makes both computers send frames through the switch.',
            explain: '`1 received`. hosta sent frames in on Fa0/4 and hostb answered in on Fa0/6.',
          },
          {
            device: 'sw1',
            command: 'show mac address-table',
            why: 'Look again: what did the switch learn from that conversation?',
            explain:
              'Two lines, each `DYNAMIC` (learned, not typed in by a person). Cisco writes MAC addresses in groups of four hex digits, like `aabb.ccdd.eeff`. The last column is the port: Fa0/4 for hosta, Fa0/6 for hostb.',
            accept: ['sh mac address-table'],
          },
          {
            device: 'sw1',
            command: 'clear mac address-table dynamic',
            why: 'Engineers clear the table when they want the switch to learn again from scratch.',
            explain:
              'The learned lines are gone. Nothing broke: the switch will simply learn the addresses again from the next frames.',
          },
          {
            device: 'sw1',
            command: 'show mac address-table',
            why: 'Confirm the table is empty again.',
            explain: 'Empty again. The next ping would fill it, exactly like before.',
            accept: ['sh mac address-table'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-pc2-learned',
        missionOnly: true,
        conceptId: 'w1-switching',
        prompt:
          'In the animation, pc2 sent nothing, yet the very first frame of the ping reached pc2’s port. Why?',
        answer: {
          type: 'choice',
          correct: 'broadcast',
          options: [
            {
              id: 'bug',
              text: 'The switch made a mistake',
              feedback: 'It behaved exactly as designed. Which kind of frame came first?',
            },
            {
              id: 'broadcast',
              text: 'The first frame was an ARP broadcast, flooded to every port',
            },
            {
              id: 'learned',
              text: 'The switch had already learned pc2',
              feedback: 'The table never listed pc2.',
            },
          ],
        },
        hints: [
          'Before pc3 can ping, what must it find out about pc1?',
          'That lookup is an ARP request sent to the broadcast address.',
          'What does a switch do with broadcasts?',
        ],
        explanation:
          'pc3 first broadcast an ARP request, which the switch floods to every port, pc2 included. Only the echo request and reply were then switched port to port.',
      },
      {
        kind: 'question',
        id: 'q-mac-flood',
        conceptId: 'w1-switching',
        prompt:
          'A switch table holds 8,000 entries. An attacker on Fa0/2 sends frames from 50,000 random source MACs. What happens to traffic between pc1 and pc3 afterwards?',
        answer: {
          type: 'choice',
          correct: 'flooded',
          options: [
            {
              id: 'unaffected',
              text: 'Nothing changes: they were learned first',
              feedback: 'Entries age out and get replaced. A full table cannot relearn them.',
            },
            {
              id: 'flooded',
              text: 'It is flooded out of every port, so the attacker can capture it',
            },
            {
              id: 'blocked',
              text: 'It is blocked completely',
              feedback: 'Switches flood unknown destinations; they do not drop them.',
            },
          ],
        },
        hints: [
          'What happens to an entry when the table is full of attacker MACs?',
          'pc1 and pc3 can no longer be learned, so they become unknown destinations.',
          'Recall what a switch does with frames for unknown destinations.',
        ],
        explanation:
          'With the table full of junk, real hosts cannot be learned, so their frames are flooded to every port, including the attacker’s. Port security (a MAC limit per port) is the standard defence.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain how a switch builds its MAC address table and forwards frames, and why MAC flooding lets an attacker eavesdrop.',
        rubric: [
          {
            idea: 'It learns the source MAC and incoming port of each frame',
            keywords: ['source', 'learn'],
          },
          {
            idea: 'It forwards by looking up the destination MAC',
            keywords: ['destination', 'look up', 'lookup'],
          },
          { idea: 'Unknown destinations and broadcasts are flooded', keywords: ['flood'] },
          {
            idea: 'A full table makes the switch flood everything, so the attacker sees it',
            keywords: ['full', 'overflow', 'fill', 'hub', 'sniff', 'capture', 'eavesdrop'],
          },
        ],
        modelAnswer:
          'For every incoming frame the switch records the source MAC against the port it arrived on. To forward, it looks up the destination MAC: a known address goes out of one port, while broadcasts and unknown addresses are flooded out of every other port. MAC flooding fills the table with fake addresses so real hosts cannot be learned; their traffic is then flooded, and the attacker on any port can capture it. Port security stops this by limiting MACs per port.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-cam',
        conceptId: 'w1-switching',
        title: 'Teach the switch',
        objective:
          'SW-ACCESS has an empty MAC address table. Using only the hosts, get it to learn where pc1 and pc3 are plugged in, then confirm it in the switch’s table.',
        scenario: {
          seed: 21,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-ACCESS' },
            { kind: 'host', id: 'pc1', ip: '10.1.0.10/24' },
            { kind: 'host', id: 'pc2', ip: '10.1.0.20/24' },
            { kind: 'host', id: 'pc3', ip: '10.1.0.30/24' },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
            { a: 'pc3:eth0', b: 'sw1:Fa0/3' },
          ],
        },
        consoles: ['pc1', 'pc2', 'pc3', 'sw1'],
        checks: [
          {
            type: 'mac-learned',
            switchId: 'sw1',
            host: 'pc3',
            port: 'Fa0/3',
            description: 'SW-ACCESS knows pc3 is on Fa0/3',
          },
          {
            type: 'mac-learned',
            switchId: 'sw1',
            host: 'pc1',
            port: 'Fa0/1',
            description: 'SW-ACCESS knows pc1 is on Fa0/1',
          },
        ],
        hints: [
          'Look at `show mac address-table` on the switch. Why is it empty?',
          'The switch learns a host’s port only when a frame from that host arrives. Make pc1 and pc3 exchange traffic.',
          'From pc3, ping pc1’s address once; the reply makes pc1 talk too.',
        ],
        solution: [{ device: 'pc3', command: 'ping -c 1 10.1.0.10' }],
        difficulty: 'easy',
        tags: ['switching', 'troubleshooting'],
        minutes: 5,
        story:
          'Ticket #118: The switch on floor 2 was restarted, and its address table is empty. The network team wants proof that it learns again where pc1 and pc3 are plugged in. You may not change the switch settings: use only the computers.',
        start:
          'Run `show mac address-table` on the switch first. It is empty. Ask yourself: what makes a switch learn?',
        writeup:
          'Switches learn MAC addresses from the source of frames they receive, so an empty table fills as soon as hosts send something. A ping between pc1 and pc3 makes both send frames through SW-ACCESS, and `show mac address-table` then lists each MAC on its port. Lesson: switches need no configuration to learn; traffic teaches them, which is also why spoofed source MACs can mislead them.',
      },
    ],
  },
  {
    id: 'w1-m3-arp',
    worldId: 'w1',
    title: 'Who Has 10.1.0.30?',
    summary: 'ARP from the inside, and why trusting it lets attackers sit in the middle.',
    minutes: 15,
    goals: [
      'You will be able to explain how ARP finds the MAC address behind an IP address.',
      'You will be able to read a computer’s ARP cache with `ip neigh`.',
      'You will be able to explain why ARP spoofing works and how switches defend against it.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-arp',
        conceptId: 'w1-arp',
        title: 'ARP: from IP to MAC',
        cards: [
          {
            text: 'Why this matters: every time your laptop talks to another machine on the same network, ARP runs first. If ARP fails, nothing works. If someone abuses it, they can quietly read your traffic.',
          },
          {
            text: 'Computers address each other by IP address, but a frame on the local network needs a destination MAC address. [[arp]] (Address Resolution Protocol) fills the gap: it finds the MAC address that owns an IP address. It is like shouting a name in an office and waiting for someone to wave.',
          },
          {
            text: 'Step through one lookup, from question to cached answer.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc1', 'sw1', 'pc3'],
              hops: [
                {
                  at: 0,
                  label: 'ARP request (broadcast)',
                  text: 'pc1 sends to `ff:ff:ff:ff:ff:ff`: “who has 10.1.0.30? tell 10.1.0.10”.',
                },
                {
                  at: 1,
                  label: 'Flooded',
                  text: 'The switch floods the broadcast out of every other port. Every host reads it; only the owner of 10.1.0.30 answers.',
                },
                {
                  at: 2,
                  label: 'ARP reply (unicast)',
                  text: 'pc3 answers to pc1 alone: “10.1.0.30 is at” followed by its own MAC.',
                },
                {
                  at: 0,
                  label: 'Cached',
                  text: 'pc1 stores the answer in its ARP cache, so the next packets go out straight away without asking again.',
                },
              ],
            },
            check: {
              prompt:
                'pc1’s ARP cache is empty. It pings 10.1.0.30 on its own network. What is the first frame it sends?',
              options: [
                {
                  id: 'echo-bcast',
                  text: 'The ping itself, sent to the broadcast MAC',
                  feedback:
                    'pc1 cannot build the ping frame yet: it does not know the destination MAC. What must it ask first?',
                },
                {
                  id: 'arp-bcast',
                  text: 'An ARP request sent to the broadcast MAC',
                },
                {
                  id: 'arp-switch',
                  text: 'An ARP request sent to the switch',
                  feedback:
                    'The switch does not own 10.1.0.30 and does not answer ARP for it. The question goes to everyone.',
                },
              ],
              correct: 'arp-bcast',
              why: 'Without pc3’s MAC address pc1 cannot address the ping, so it first asks everyone “who has 10.1.0.30?”.',
            },
          },
          {
            text: 'An ARP message is short. Open every field of the request.',
            widget: {
              kind: 'header',
              title: 'ARP request',
              fields: [
                {
                  name: 'Operation',
                  value: '1 (request)',
                  text: '1 means request, 2 means reply.',
                  size: 2,
                },
                {
                  name: 'Sender MAC',
                  value: 'pc1’s MAC',
                  text: 'The asker’s MAC, so the owner knows where to send the reply.',
                  size: 6,
                },
                {
                  name: 'Sender IP',
                  value: '10.1.0.10',
                  text: 'The asker’s IP address.',
                  size: 4,
                },
                {
                  name: 'Target MAC',
                  value: '00:00:00:00:00:00',
                  text: 'Unknown: that is the question. A request leaves it as zeros.',
                  size: 6,
                },
                {
                  name: 'Target IP',
                  value: '10.1.0.30',
                  text: 'The address being looked up.',
                  size: 4,
                },
              ],
            },
          },
          {
            text: 'Each answer is kept for a while in the [[arp cache]], so the computer does not have to ask again. On Linux, `ip neigh` lists it: IP address, MAC address and state. The cache shows the MAC address of everyone the computer talked to recently.',
          },
          {
            text: 'ARP checks nothing. A computer believes any answer, even one it never asked for. An attacker who tells everyone “the router is at my MAC address” receives their traffic. This is called [[arp spoofing]], one of the most common attacks inside a network.',
            check: {
              prompt:
                'pc1 receives an ARP reply it never asked for, saying the gateway 10.1.0.1 is at a new MAC. What does a normal host do?',
              options: [
                {
                  id: 'ignore',
                  text: 'Ignores it',
                  feedback:
                    'That would be safer, but classic ARP keeps no record of what it asked. It trusts replies.',
                },
                {
                  id: 'update',
                  text: 'Updates its ARP cache with the new MAC',
                },
                {
                  id: 'verify',
                  text: 'Asks the switch to confirm it',
                  feedback:
                    'Switches do not check ARP contents unless a special protection is turned on.',
                },
              ],
              correct: 'update',
              why: 'The host overwrites the entry, and from then on sends gateway traffic to whoever claimed it.',
            },
          },
          {
            text: 'Watch ARP run. hosta pings hostb. Watch the question go to everyone, the answer come back to hosta alone, and hosta’s ARP cache on the right gain a line.',
            widget: {
              kind: 'scenario',
              title: 'Who has 10.7.0.40?',
              scenario: {
                seed: 131,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw1',
                    name: 'SW-ACCESS',
                  },
                  {
                    kind: 'host',
                    id: 'hosta',
                    ip: '10.7.0.10/24',
                  },
                  {
                    kind: 'host',
                    id: 'hostb',
                    ip: '10.7.0.40/24',
                    mac: '02:42:ac:11:00:40',
                  },
                  {
                    kind: 'host',
                    id: 'hostc',
                    ip: '10.7.0.50/24',
                  },
                ],
                links: [
                  {
                    a: 'hosta:eth0',
                    b: 'sw1:Fa0/1',
                  },
                  {
                    a: 'hostb:eth0',
                    b: 'sw1:Fa0/2',
                  },
                  {
                    a: 'hostc:eth0',
                    b: 'sw1:Fa0/3',
                  },
                ],
              },
              beats: [
                {
                  device: 'hosta',
                  command: 'ping -c 1 10.7.0.40',
                  caption:
                    'ARP request to everyone: “who has 10.7.0.40? tell 10.7.0.10”. hostc hears it and stays quiet. hostb answers hosta directly: “10.7.0.40 is at 02:42:ac:11:00:40”. Then the ping can go.',
                },
                {
                  device: 'hosta',
                  command: 'ip neigh',
                  caption:
                    'hosta’s cache now holds hostb’s MAC address. The next ping goes out straight away, with no question.',
                },
              ],
              watch: [
                {
                  device: 'hosta',
                  table: 'arp',
                },
              ],
            },
          },
          {
            text: 'Recap. ARP asks everyone “who has this IP address?” and the owner answers with its MAC address. The answer is stored in the ARP cache, shown by `ip neigh`. ARP trusts every answer, which is what ARP spoofing abuses.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-arp-cache',
        conceptId: 'w1-arp',
        title: 'Try it: fill and read the ARP cache',
        objective: 'From hosta, find out hostb’s MAC address without logging in to hostb.',
        scenario: {
          seed: 132,
          devices: [
            {
              kind: 'switch',
              id: 'sw1',
              name: 'SW-ACCESS',
            },
            {
              kind: 'host',
              id: 'hosta',
              ip: '10.7.0.10/24',
            },
            {
              kind: 'host',
              id: 'hostb',
              ip: '10.7.0.40/24',
              mac: '02:42:ac:11:00:40',
            },
          ],
          links: [
            {
              a: 'hosta:eth0',
              b: 'sw1:Fa0/1',
            },
            {
              a: 'hostb:eth0',
              b: 'sw1:Fa0/2',
            },
          ],
        },
        consoles: ['hosta'],
        tasks: [
          {
            device: 'hosta',
            command: 'ip neigh',
            why: 'Look at hosta’s ARP cache before any traffic.',
            explain:
              'Nothing is printed: the cache is empty. hosta has not needed anyone’s MAC address yet.',
            accept: ['ip n', 'ip neigh show', 'arp -n'],
          },
          {
            device: 'hosta',
            command: 'ping -c 1 10.7.0.40',
            why: 'To send the ping, hosta must first ask “who has 10.7.0.40?”. That fills the cache.',
            explain: '`1 received`: hostb answered the ARP question and then the ping.',
          },
          {
            device: 'hosta',
            command: 'ip neigh',
            why: 'Read the cache again.',
            explain:
              'Read the line `10.7.0.40 dev eth0 lladdr 02:42:ac:11:00:40 REACHABLE`: IP address 10.7.0.40, reached through `eth0`, hardware address (`lladdr`) 02:42:ac:11:00:40, and the entry is fresh.',
            accept: ['ip n', 'ip neigh show'],
          },
          {
            device: 'hosta',
            command: 'arp -n',
            why: '`arp -n` is the older command for the same cache. You will meet both.',
            explain:
              'Same information in columns: address, hardware type, hardware address, interface.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-pc3-mac',
        missionOnly: true,
        conceptId: 'w1-arp',
        prompt: 'In the Try it, which MAC address did hosta learn for 10.7.0.40?',
        answer: {
          type: 'text',
          accept: ['02:42:ac:11:00:40', '0242.ac11.0040', '02-42-ac-11-00-40', '0242ac110040'],
          placeholder: 'xx:xx:xx:xx:xx:xx',
        },
        hints: [
          'Look back at the output of `ip neigh` on hosta.',
          'Find the line for 10.7.0.40; the MAC address follows the word lladdr.',
          'It starts with 02:42 and ends with the same digits as the host part of the IP address.',
        ],
        explanation:
          'hostb answered hosta’s broadcast ARP request with its MAC address, 02:42:ac:11:00:40, which hosta stored in its cache.',
      },
      {
        kind: 'question',
        id: 'q-arp-spoof',
        conceptId: 'w1-arp',
        prompt:
          'An attacker sends pc1 an unrequested ARP reply: “10.1.0.1 (the gateway) is at <attacker MAC>”. What happens to pc1’s internet traffic?',
        answer: {
          type: 'choice',
          correct: 'mitm',
          options: [
            {
              id: 'ignored',
              text: 'Nothing: pc1 ignores replies it did not ask for',
              feedback: 'Most operating systems accept unsolicited ARP replies. That is the flaw.',
            },
            {
              id: 'mitm',
              text: 'It goes to the attacker, who can read or alter it before forwarding',
            },
            {
              id: 'broken',
              text: 'It stops working, and that is all the attacker gains',
              feedback:
                'That happens only if the attacker does not forward. A careful attacker relays traffic so nobody notices.',
            },
          ],
        },
        hints: [
          'Does ARP check who sent a reply?',
          'pc1 updates its cache: the gateway IP now maps to the attacker’s MAC.',
          'Every frame for the gateway is now addressed to the attacker’s card.',
        ],
        explanation:
          'pc1 frames its gateway traffic to the attacker’s MAC. The attacker forwards it to the real gateway, so everything still works, while reading or altering it in the middle.',
      },
      {
        kind: 'question',
        id: 'q-arp-defence',
        missionOnly: true,
        conceptId: 'w1-arp',
        prompt: 'Which control on the access switch stops the attack in the previous question?',
        answer: {
          type: 'choice',
          correct: 'dai',
          options: [
            {
              id: 'portsec',
              text: 'Port security with a limit of one MAC per port',
              feedback: 'The attacker uses its own, real MAC. Port security sees nothing wrong.',
            },
            { id: 'dai', text: 'Dynamic ARP Inspection' },
            {
              id: 'vlan',
              text: 'Moving the gateway to its own VLAN',
              feedback:
                'Hosts need to reach their gateway on their own VLAN. The problem moves, it does not go away.',
            },
          ],
        },
        hints: [
          'The forged information is inside an ARP message.',
          'The defence must compare each IP-to-MAC claim with something trusted.',
          'The switch builds a trusted table by watching DHCP, then inspects ARP against it.',
        ],
        explanation:
          'Dynamic ARP Inspection drops ARP messages whose IP-to-MAC pair is not in the DHCP snooping bindings.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain how ARP resolution works, why ARP spoofing is possible, and one way to defend against it.',
        rubric: [
          { idea: 'A broadcast request asks who has the IP', keywords: ['broadcast', 'who has'] },
          { idea: 'The owner replies with its MAC, which is cached', keywords: ['reply', 'cache'] },
          {
            idea: 'ARP is not authenticated, so forged replies are accepted',
            keywords: ['authenticat', 'trust', 'forge', 'fake', 'spoof', 'unsolicited'],
          },
          {
            idea: 'Dynamic ARP Inspection (or static entries) defends against it',
            keywords: ['dynamic arp inspection', 'dai', 'inspection', 'static'],
          },
        ],
        modelAnswer:
          'A host that needs a MAC broadcasts an ARP request asking who has the IP; the owner replies with its MAC and the host caches it. ARP has no authentication, so a host accepts forged and unsolicited replies, which lets an attacker claim the gateway’s IP and sit in the middle. Dynamic ARP Inspection on the switch drops ARP whose IP-to-MAC binding does not match the DHCP snooping table.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-arp',
        conceptId: 'w1-arp',
        title: 'Find the MAC remotely',
        objective:
          'You have no access to pc3 (10.1.0.30). From pc1, find out pc3’s MAC address so it appears in pc1’s neighbour table. You will be asked for it next, so note it down.',
        scenario: {
          seed: 31,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-ACCESS' },
            { kind: 'host', id: 'pc1', ip: '10.1.0.10/24' },
            { kind: 'host', id: 'pc3', ip: '10.1.0.30/24', mac: '02:42:ac:11:00:30' },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc3:eth0', b: 'sw1:Fa0/3' },
          ],
        },
        consoles: ['pc1', 'sw1'],
        checks: [
          {
            type: 'arp-entry',
            host: 'pc1',
            ip: '10.1.0.30',
            owner: 'pc3',
            description: 'pc1’s neighbour table maps 10.1.0.30 to pc3’s MAC',
          },
        ],
        hints: [
          'Run `ip neigh` on pc1. What is in the table right now?',
          'Entries appear when pc1 needs to send to an address on its subnet. Give it a reason to talk to pc3.',
          'Ping pc3 once from pc1, then read `ip neigh` again.',
        ],
        solution: [{ device: 'pc1', command: 'ping -c 1 10.1.0.30' }],
        difficulty: 'easy',
        tags: ['arp', 'troubleshooting'],
        minutes: 5,
        story:
          'Ticket #121: The asset team needs the hardware (MAC) address of pc3, at 10.1.0.30. Nobody can log in to pc3. You can only use pc1, which is on the same network.',
        start: 'On pc1, run `ip neigh` to see which neighbours pc1 already knows.',
        writeup:
          'Any host learns a neighbour’s MAC through ARP the moment it needs to send to it. Pinging 10.1.0.30 from pc1 triggers an ARP request; pc3’s reply fills pc1’s neighbour table, shown by `ip neigh`. Lesson: on a LAN every host’s MAC is discoverable by anyone on the same segment, which is exactly what ARP-based attacks rely on.',
      },
    ],
  },
  {
    id: 'w1-m4-boss-storm',
    worldId: 'w1',
    title: 'Boss: Broadcast Storm',
    summary: 'A “redundant” cable has taken the floor offline. Find it and stop the storm.',
    minutes: 20,
    goals: [
      'You will be able to explain why two cables between two switches can freeze a whole network.',
      'You will be able to turn a switch port off and on with Cisco commands.',
      'You will be able to name the protections: Spanning Tree and VLANs.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-loops',
        conceptId: 'w1-loops',
        title: 'Why loops are deadly',
        cards: [
          {
            text: 'Why this matters: a single extra cable can take a whole office offline in seconds. It sounds harmless (“more cables, more backup”), which is why it happens in real companies every year.',
          },
          {
            text: 'Monday, 08:57. Over the weekend a contractor added a second cable between the two floor switches “as a backup”. At 08:57 the first laptop on the floor sent a broadcast, and now nothing works.',
          },
          {
            text: 'Two cables between the same two switches form a [[loop]]: a circle that frames can travel around. Follow one broadcast around it.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc1', 'sw1', 'sw2'],
              hops: [
                {
                  at: 0,
                  label: 'One broadcast',
                  text: 'pc1 sends a single ARP broadcast into sw1.',
                },
                {
                  at: 1,
                  label: 'Flooded on both cables',
                  text: 'sw1 floods it out of every other port, including both cables to sw2. Now there are two copies.',
                },
                {
                  at: 2,
                  label: 'Flooded back',
                  text: 'sw2 floods each copy out of its other ports, including the other cable back to sw1.',
                },
                {
                  at: 1,
                  label: 'Again, forever',
                  text: 'sw1 floods each returning copy again. Every lap makes more copies, and nothing ever removes them.',
                },
              ],
            },
            check: {
              prompt:
                'pc1 sends one broadcast into the looped pair of switches. How many copies exist a second later?',
              options: [
                {
                  id: 'one',
                  text: 'One: switches never duplicate frames',
                  feedback:
                    'Flooding is copying: a switch sends a broadcast out of every other port, including both cables.',
                },
                {
                  id: 'two',
                  text: 'Two: one per cable, and then they stop',
                  feedback: 'Each copy comes back and is flooded again. What would ever stop it?',
                },
                {
                  id: 'many',
                  text: 'Thousands, and growing',
                },
              ],
              correct: 'many',
              why: 'Every lap creates new copies, and nothing in an Ethernet frame makes it expire.',
            },
          },
          {
            text: 'IP packets carry a counter, the TTL (time to live), that every router lowers by one, so a lost packet eventually dies. Ethernet frames have no such counter. A looping broadcast circles forever and fills the cables within seconds. This is a [[broadcast storm]].',
            check: {
              prompt: 'Why does the storm never die out by itself?',
              options: [
                {
                  id: 'ttl',
                  text: 'Ethernet frames have no TTL or hop counter',
                },
                {
                  id: 'slow',
                  text: 'The switches are too slow to keep up',
                  feedback:
                    'Speed is not the issue: even infinitely fast switches would keep copying frames that never expire.',
                },
                {
                  id: 'addr',
                  text: 'The broadcast is addressed to the switches',
                  feedback:
                    'A broadcast is for the hosts. The switches copy it because flooding broadcasts is their job.',
                },
              ],
              correct: 'ttl',
              why: 'Nothing in an Ethernet frame counts its hops, so a switch cannot tell a fresh broadcast from one that has looped a thousand times.',
            },
          },
          {
            text: 'Modern switches run [[spanning tree]] (STP): it finds loops and switches off a backup cable until it is needed. On this old equipment Spanning Tree is turned off, so breaking the loop is up to you.',
          },
          {
            text: 'Switches from Cisco run [[cisco ios]]. Its command line has modes, and the prompt tells you which one you are in. Build the list. Type `?` in any mode to see what it allows.',
            widget: {
              kind: 'table',
              title: 'IOS modes',
              columns: ['Prompt', 'Mode', 'Used for'],
              rows: [
                {
                  cells: ['SW1#', 'Privileged exec', 'Looking: show commands'],
                  text: 'Where you start: inspect, change nothing.',
                },
                {
                  cells: ['SW1(config)#', 'Global configuration', 'Settings for the whole switch'],
                  text: 'Entered from exec mode. Changes here apply immediately.',
                },
                {
                  cells: ['SW1(config-if)#', 'Interface configuration', 'Settings for one port'],
                  text: 'Entered from global configuration by naming an interface.',
                },
              ],
            },
          },
          {
            text: 'A [[vlan]] (virtual LAN) splits one physical network into separate ones, like walls inside an open-plan office. A broadcast, or a storm, stays inside its own VLAN. Companies put sensitive devices, such as payment terminals, in their own VLAN.',
          },
          {
            text: 'Watch a broadcast cross two switches joined by one cable, the safe way. Then watch an engineer switch off one port with Cisco commands, exactly the skill you need against a loop.',
            widget: {
              kind: 'scenario',
              title: 'One cable, then a port switched off',
              scenario: {
                seed: 141,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw1',
                    name: 'SW1',
                  },
                  {
                    kind: 'switch',
                    id: 'sw2',
                    name: 'SW2',
                  },
                  {
                    kind: 'host',
                    id: 'hosta',
                    ip: '10.4.0.10/24',
                  },
                  {
                    kind: 'host',
                    id: 'hostb',
                    ip: '10.4.0.20/24',
                  },
                  {
                    kind: 'host',
                    id: 'hostc',
                    ip: '10.4.0.30/24',
                  },
                ],
                links: [
                  {
                    a: 'sw1:Fa0/7',
                    b: 'sw2:Fa0/7',
                  },
                  {
                    a: 'hosta:eth0',
                    b: 'sw1:Fa0/1',
                  },
                  {
                    a: 'hostc:eth0',
                    b: 'sw1:Fa0/3',
                  },
                  {
                    a: 'hostb:eth0',
                    b: 'sw2:Fa0/1',
                  },
                ],
              },
              beats: [
                {
                  device: 'hosta',
                  command: 'ping -c 1 10.4.0.20',
                  caption:
                    'The broadcast question is flooded by SW1 to hostc and over the one cable to SW2, which floods it to hostb. With a second cable, SW2 would also send it back to SW1, and the circle would start.',
                },
                {
                  device: 'sw1',
                  command: 'configure terminal',
                  caption: 'The engineer enters configuration mode on SW1.',
                },
                {
                  device: 'sw1',
                  command: 'interface fa0/3',
                  caption: 'They pick one port: Fa0/3, where hostc is plugged in.',
                },
                {
                  device: 'sw1',
                  command: 'shutdown',
                  caption:
                    '`shutdown` switches the port off. SW1 reports the port as administratively down: off on purpose.',
                },
                {
                  device: 'hosta',
                  command: 'ping -c 1 10.4.0.30',
                  caption:
                    'hosta asks for hostc again and again, but the question never reaches hostc: its port is off.',
                },
              ],
              watch: [
                {
                  device: 'sw1',
                  table: 'mac',
                },
              ],
            },
          },
          {
            text: 'Recap. Two cables between the same switches form a loop, and broadcasts circle forever because frames have no TTL. Breaking the loop means switching off one port with `shutdown`. Spanning Tree does this automatically, and VLANs keep a storm inside a smaller area.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-shutdown',
        conceptId: 'w1-loops',
        title: 'Try it: switch a port off',
        objective:
          'Use the Cisco command line on SW1 to switch off the port of hostc, then prove it is off.',
        scenario: {
          seed: 142,
          devices: [
            {
              kind: 'switch',
              id: 'sw1',
              name: 'SW1',
            },
            {
              kind: 'switch',
              id: 'sw2',
              name: 'SW2',
            },
            {
              kind: 'host',
              id: 'hosta',
              ip: '10.4.0.10/24',
            },
            {
              kind: 'host',
              id: 'hostb',
              ip: '10.4.0.20/24',
            },
            {
              kind: 'host',
              id: 'hostc',
              ip: '10.4.0.30/24',
            },
          ],
          links: [
            {
              a: 'sw1:Fa0/7',
              b: 'sw2:Fa0/7',
            },
            {
              a: 'hosta:eth0',
              b: 'sw1:Fa0/1',
            },
            {
              a: 'hostc:eth0',
              b: 'sw1:Fa0/3',
            },
            {
              a: 'hostb:eth0',
              b: 'sw2:Fa0/1',
            },
          ],
        },
        consoles: ['hosta', 'sw1'],
        tasks: [
          {
            device: 'sw1',
            command: 'show interfaces status',
            why: 'Before changing a switch, list its ports and see which ones are in use.',
            explain:
              'One line per port. `connected` means a cable with a live device at the other end: Fa0/1 (hosta), Fa0/3 (hostc) and Fa0/7 (the cable to SW2). `notconnect` means nothing is plugged in.',
            accept: ['sh interfaces status', 'sh int status', 'show int status'],
          },
          {
            device: 'sw1',
            command: 'configure terminal',
            why: 'Changes are made in configuration mode. Watch the prompt change to `SW1(config)#`.',
            explain:
              'You are now in global configuration mode: what you type changes the switch immediately.',
            accept: ['conf t', 'config t'],
          },
          {
            device: 'sw1',
            command: 'interface fa0/3',
            why: 'Pick the port you want to change. The prompt becomes `SW1(config-if)#`: interface mode.',
            explain: 'Every command from now on applies only to Fa0/3.',
            accept: ['int fa0/3', 'interface FastEthernet0/3'],
          },
          {
            device: 'sw1',
            command: 'shutdown',
            why: '`shutdown` switches the selected port off.',
            explain:
              'The message says Fa0/3 changed state to administratively down: switched off on purpose by an administrator.',
            accept: ['shut'],
          },
          {
            device: 'sw1',
            command: 'end',
            why: '`end` leaves configuration mode and takes you back to the `SW1#` prompt.',
            explain: 'Back in the normal mode, where `show` commands work.',
          },
          {
            device: 'sw1',
            command: 'show interfaces status',
            why: 'Prove the change: always check after you configure.',
            explain:
              'Fa0/3 now says `disabled`. To switch it back on, you would select it again and type `no shutdown`.',
            accept: ['sh interfaces status', 'sh int status', 'show int status'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-stp',
        conceptId: 'w1-loops',
        prompt:
          'Switching a port off by hand breaks a loop. Which protocol does this automatically, blocking backup cables and unblocking them if the active cable fails?',
        answer: {
          type: 'choice',
          correct: 'stp',
          options: [
            { id: 'stp', text: 'Spanning Tree Protocol (STP)' },
            {
              id: 'arp',
              text: 'ARP',
              feedback: 'ARP maps IP addresses to MACs. It has nothing to do with loops.',
            },
            {
              id: 'ospf',
              text: 'OSPF',
              feedback:
                'OSPF is a routing protocol for Layer 3. Routed packets have a TTL already.',
            },
          ],
        },
        hints: [
          'The protocol works between switches, at Layer 2.',
          'It computes a loop-free tree over all the links and blocks the rest.',
          'Its name describes the tree it builds.',
        ],
        explanation:
          'Spanning Tree elects a root bridge, keeps one path to it from every switch and blocks the redundant ports, so you get redundancy without loops. Leave it enabled, and protect it: an attacker who sends fake BPDUs can become the root and pull traffic through their port (BPDU Guard stops that).',
      },
      {
        kind: 'question',
        id: 'q-vlan',
        missionOnly: true,
        conceptId: 'w1-loops',
        prompt:
          'The storm hit every device on the floor, including the payment terminals. What would have limited the damage to one group of devices?',
        answer: {
          type: 'choice',
          correct: 'vlans',
          options: [
            {
              id: 'faster',
              text: 'Faster cables',
              feedback: 'A storm grows until it fills any link, however fast.',
            },
            { id: 'vlans', text: 'Putting groups of devices in separate VLANs' },
            {
              id: 'static-ip',
              text: 'Giving every device a static IP address',
              feedback: 'Addressing is Layer 3. The storm is made of Layer 2 broadcasts.',
            },
          ],
        },
        hints: [
          'How far does a broadcast travel?',
          'A broadcast reaches every port in its broadcast domain, and no further.',
          'Smaller broadcast domains mean a smaller blast radius.',
        ],
        explanation:
          'Each VLAN is its own broadcast domain, so a storm in one VLAN does not flood the others. Segmenting also stops attackers moving freely, which is why payment systems belong in their own VLAN.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Write a short incident report for your manager: an office froze after a second cable was added between two switches. What caused it, how do you find and fix it, and what stops it happening again?',
        rubric: [
          {
            idea: 'Two links between the switches formed a loop',
            keywords: ['loop', 'two cables', 'second cable', 'redundant', 'parallel'],
          },
          {
            idea: 'Broadcasts circulated and multiplied (broadcast storm, no TTL in Ethernet)',
            keywords: ['broadcast', 'storm', 'ttl'],
          },
          {
            idea: 'Shut down one of the inter-switch ports',
            keywords: ['shutdown', 'shut down', 'disabled', 'disable', 'shut'],
          },
          { idea: 'Enable Spanning Tree to prevent it', keywords: ['spanning tree', 'stp'] },
        ],
        modelAnswer:
          'The second cable between the two switches created a loop while Spanning Tree was off. The first broadcast went round forever, because Ethernet frames have no TTL, and multiplied into a broadcast storm that filled the cables. Find it with `show interfaces status` (two connected ports towards the same switch), then switch one of them off with `shutdown` in interface mode, which leaves one working path. To prevent it, turn Spanning Tree on and split the network into VLANs to limit the damage.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-storm',
        conceptId: 'w1-loops',
        title: 'Stop the storm',
        objective:
          'pc1 (on SW1) must reach pc2 (10.0.0.20, on SW2) again. Find the loop and break it, keeping one working link between the switches. Expect the network to be unusable until you do.',
        scenario: {
          seed: 41,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW1' },
            { kind: 'switch', id: 'sw2', name: 'SW2' },
            { kind: 'host', id: 'pc1', ip: '10.0.0.10/24' },
            { kind: 'host', id: 'pc2', ip: '10.0.0.20/24' },
          ],
          links: [
            { a: 'sw1:Fa0/7', b: 'sw2:Fa0/7' },
            { a: 'sw1:Fa0/8', b: 'sw2:Fa0/8' },
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc2:eth0', b: 'sw2:Fa0/1' },
          ],
        },
        consoles: ['pc1', 'pc2', 'sw1', 'sw2'],
        checks: [
          {
            type: 'loop-free',
            description: 'There is exactly one active path between SW1 and SW2',
          },
          { type: 'reach', from: 'pc1', to: '10.0.0.20', description: 'pc1 gets replies from pc2' },
        ],
        hints: [
          'Run `show interfaces status` on both switches and look at the diagram. How many cables join SW1 and SW2?',
          'Two active links between the same pair of switches form the loop. Disable one of them administratively; the other keeps the floors connected.',
          'On SW1, enter global configuration mode, select one of the two inter-switch ports with the interface command, and turn that port off.',
        ],
        solution: [
          { device: 'sw1', command: 'conf t' },
          { device: 'sw1', command: 'interface fa0/8' },
          { device: 'sw1', command: 'shutdown' },
        ],
        difficulty: 'medium',
        tags: ['switching', 'troubleshooting'],
        minutes: 15,
        story:
          'Incident P1: Someone added a second cable between the two floor switches “as a backup”. Since then the whole network is frozen. pc1 on SW1 cannot reach pc2 on SW2. Find the loop and break it, but keep one cable working.',
        start:
          'Look at the diagram and count the cables between SW1 and SW2. Then run `show interfaces status` on SW1.',
        writeup:
          'Two links between SW1 and SW2 formed a loop, and with no loop protection broadcasts circled forever: a broadcast storm. The interface counters and captures show the same broadcast frames repeating. Shutting one of the redundant ports (here Fa0/8 with `shutdown` in interface mode) breaks the loop while one link keeps the switches connected. Lesson: redundancy at layer 2 needs Spanning Tree; without it one extra cable can take a network down.',
      },
    ],
  },
];
