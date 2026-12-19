import { Concept, Mission } from '../../learning/mission.model';

/**
 * World 0 — Bootcamp: bits and bytes, a first lab, the layered models, and a boss mission that reads
 * a real capture byte by byte.
 */

export const W0_CONCEPTS: readonly Concept[] = [
  {
    id: 'w0-binary',
    worldId: 'w0',
    title: 'Binary numbers',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w0-binary-r1',
        conceptId: 'w0-binary',
        prompt: 'Convert the byte 0000 1010 to decimal.',
        answer: {
          type: 'number',
          value: 10,
          misconceptions: [
            { match: ['1010'], feedback: 'Those are the bits. What is each 1 worth?' },
          ],
        },
        hints: [
          'Which positions hold a 1?',
          'From the right, the place values are 1, 2, 4, 8, 16, 32, 64, 128.',
          'The leftmost 1 here sits in the 8 position.',
        ],
        explanation: 'The 1 bits sit in the 8 and 2 positions: 8 + 2 = 10.',
      },
      {
        kind: 'question',
        id: 'w0-binary-r2',
        conceptId: 'w0-binary',
        prompt: 'Write 255 as an 8-bit binary number.',
        answer: {
          type: 'text',
          accept: ['11111111'],
          misconceptions: [
            {
              match: ['100000000'],
              feedback: 'That is 9 bits, which is 256. One byte holds 8 bits.',
            },
          ],
          placeholder: '8 bits, e.g. 0101 0101',
        },
        hints: [
          'Is 255 the largest or the smallest value a byte can hold?',
          'The largest byte value has every bit switched on.',
          'Add the place values: 128 + 64 + 32 + ... where does it stop?',
        ],
        explanation: '255 = 128+64+32+16+8+4+2+1, so every bit is 1: 1111 1111.',
      },
      {
        kind: 'question',
        id: 'w0-binary-r3',
        conceptId: 'w0-binary',
        prompt: 'How many different values can 4 bits represent?',
        answer: {
          type: 'number',
          value: 16,
          misconceptions: [
            { match: ['15'], feedback: '15 is the largest value. Count zero as well.' },
            {
              match: ['4', '8'],
              feedback: 'Each extra bit doubles the count, it does not add to it.',
            },
          ],
        },
        hints: [
          'How many values does 1 bit give you? And 2 bits?',
          'Every extra bit doubles the number of combinations: 2, 4, 8, ...',
          'The count is 2 to the power of the number of bits.',
        ],
        explanation: '2⁴ = 16 values, from 0000 (0) to 1111 (15).',
      },
    ],
  },
  {
    id: 'w0-hex',
    worldId: 'w0',
    title: 'Hexadecimal',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w0-hex-r1',
        conceptId: 'w0-hex',
        prompt: 'A packet dump shows the byte 0x0A. What is it in decimal?',
        answer: { type: 'number', value: 10 },
        hints: [
          'Hex digits go 0-9 and then continue with letters.',
          'A is the first digit after 9.',
          'The leading 0 means the high digit contributes nothing.',
        ],
        explanation: 'A = 10 and the 0 in the sixteens place adds nothing, so 0x0A = 10.',
      },
      {
        kind: 'question',
        id: 'w0-hex-r2',
        conceptId: 'w0-hex',
        prompt: 'One hex digit stands for exactly how many bits?',
        answer: {
          type: 'number',
          value: 4,
          misconceptions: [
            { match: ['8'], feedback: 'Eight bits is a byte, which takes two hex digits.' },
            {
              match: ['16'],
              feedback: '16 is how many values a hex digit has. How many bits give 16 values?',
            },
          ],
        },
        hints: [
          'How many values does one hex digit have (0 to F)?',
          'n bits give 2ⁿ values.',
          'Which power of two equals 16?',
        ],
        explanation: 'A hex digit has 16 values and 2⁴ = 16, so each digit is one 4-bit nibble.',
      },
    ],
  },
  {
    id: 'w0-host-config',
    worldId: 'w0',
    title: 'Configuring a host',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w0-host-config-r1',
        conceptId: 'w0-host-config',
        prompt:
          'A freshly installed server has no IPv4 address. Another host on the LAN pings the address the server should have. What does the pinging host report?',
        answer: {
          type: 'choice',
          correct: 'unreachable',
          options: [
            {
              id: 'timeout',
              text: 'The reply is just slow; it arrives after a few seconds',
              feedback: 'Nothing on the LAN owns that address. Who would ever reply?',
            },
            { id: 'unreachable', text: 'Destination Host Unreachable' },
            {
              id: 'switch',
              text: 'The switch answers on the server’s behalf',
              feedback: 'A plain switch only forwards frames. It never answers for a host.',
            },
          ],
        },
        hints: [
          'Before sending the ping, the host must find the target’s MAC address. How?',
          'It broadcasts an ARP request: “who has this IP?”. Only the owner of the IP replies.',
          'Think about what happens when no one owns the IP.',
        ],
        explanation:
          'The ARP request goes unanswered because no host owns the address, so after its retries the sender reports Destination Host Unreachable.',
      },
      {
        kind: 'question',
        id: 'w0-host-config-r2',
        conceptId: 'w0-host-config',
        prompt: 'On a Linux host, which command lists the interface addresses?',
        answer: {
          type: 'text',
          accept: ['ip addr', 'ip a', 'ip address', 'ip addr show', 'ip address show', 'ip a show'],
          misconceptions: [
            {
              match: ['ipconfig'],
              feedback: 'That is the Windows command. Linux uses the ip tool.',
            },
          ],
          placeholder: 'command',
        },
        hints: [
          'Modern Linux uses one tool, ip, for addresses, routes and neighbours.',
          'The tool takes an object name after it: route, neigh, ...',
          'The object for addresses is short for “address”.',
        ],
        explanation: '`ip addr` (or `ip a`) shows each interface and its addresses.',
      },
    ],
  },
  {
    id: 'w0-layers',
    worldId: 'w0',
    title: 'Layers and encapsulation',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w0-layers-r1',
        conceptId: 'w0-layers',
        prompt: 'At which OSI layer does a switch make its forwarding decisions?',
        answer: {
          type: 'number',
          value: 2,
          misconceptions: [
            { match: ['3'], feedback: 'Layer 3 is IP addresses, which is what routers use.' },
            {
              match: ['1'],
              feedback: 'Layer 1 is the cable and the signals on it. Hubs live there.',
            },
          ],
          placeholder: 'layer number',
        },
        hints: [
          'What kind of address does a switch keep in its table?',
          'MAC addresses belong to the data link layer.',
          'Count up from the physical layer, which is layer 1.',
        ],
        explanation: 'Switches forward by MAC address, which is the data link layer, layer 2.',
      },
      {
        kind: 'question',
        id: 'w0-layers-r2',
        conceptId: 'w0-layers',
        prompt:
          'A packet crosses three routers on its way to a web server. Which addresses stay the same for the whole journey?',
        answer: {
          type: 'choice',
          correct: 'ip',
          options: [
            {
              id: 'mac',
              text: 'The source and destination MAC addresses',
              feedback: 'Each router builds a brand-new Ethernet header for the next link.',
            },
            { id: 'ip', text: 'The source and destination IP addresses' },
            {
              id: 'both',
              text: 'Both the MAC and the IP addresses',
              feedback:
                'One of the two is rewritten at every hop. Which one only matters on one link?',
            },
          ],
        },
        hints: [
          'Which header is only meaningful on a single link?',
          'Routers strip the Layer 2 header and build a new one for the next link.',
          'The Layer 3 header carries the end-to-end addresses.',
        ],
        explanation:
          'IP addresses are end to end; MAC addresses are hop by hop, rewritten by every router. (NAT is the exception you will meet later.)',
      },
      {
        kind: 'question',
        id: 'w0-layers-r3',
        conceptId: 'w0-layers',
        prompt:
          'An attacker floods a switch with frames from thousands of fake source MAC addresses. Which OSI layer is being attacked?',
        answer: { type: 'number', value: 2, placeholder: 'layer number' },
        hints: [
          'Which device is targeted, and what does it read?',
          'The switch’s MAC address table is the victim.',
          'MAC addresses live one layer above the cable.',
        ],
        explanation: 'MAC flooding targets the switch’s Layer 2 table.',
      },
    ],
  },
];

export const W0_MISSIONS: readonly Mission[] = [
  {
    id: 'w0-m1-binary',
    worldId: 'w0',
    title: 'Reading the Wire',
    summary: 'Count like a computer: binary, place values and hex.',
    minutes: 12,
    goals: [
      'You will be able to count in binary, the way computers do.',
      'You will be able to turn a number like 200 into 8 bits, and back.',
      'You will be able to read short hexadecimal values like `0xc8`.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-binary',
        conceptId: 'w0-binary',
        title: 'How computers count',
        cards: [
          {
            text: 'Why this matters: every message your computer sends, a chat, a web page, a video, travels as a long row of 0s and 1s. Network tools show you those numbers. If you can read them, you can see exactly what a computer said. This first mission teaches you to count the way computers do.',
          },
          {
            text: 'A [[bit]] is the smallest piece of information a computer has: a single 0 or 1. Think of a light switch: off is 0, on is 1. Eight bits in a row make a [[byte]]. Networking people often call a byte an [[octet]], which simply means “a group of eight”.',
          },
          {
            text: 'Counting with only 0 and 1 is called [[binary]]. Each position in a byte has a value. From right to left the values double: 1, 2, 4, 8, 16, 32, 64, 128. To read a byte, add up the values of the positions that hold a 1. Tap the bits below and watch the total change.',
            widget: {
              kind: 'bits',
            },
          },
          {
            text: 'Your turn: make 10. Which two place values add up to exactly 10?',
            widget: {
              kind: 'bits',
              target: 10,
            },
          },
          {
            text: 'To turn a normal number into binary, go from left to right. For each value, ask: does it fit into what is left? If yes, write 1 and subtract it. If no, write 0. For 200: 128 fits (72 left). 64 fits (8 left). 32 and 16 do not fit. 8 fits (0 left). The rest are 0. So 200 is `11001000`. Build it.',
            widget: {
              kind: 'bits',
              target: 200,
            },
          },
          {
            text: 'Turn all eight bits on and you get 128+64+32+16+8+4+2+1. That is the biggest number one byte can hold. You will see it everywhere in networking, for example in `255.255.255.0`.',
            check: {
              prompt: 'What is `11111111` in decimal?',
              options: [
                {
                  id: 'o256',
                  text: '256',
                  feedback:
                    '256 counts how many different values a byte can hold, including 0. Add up the place values instead.',
                },
                {
                  id: 'o255',
                  text: '255',
                },
                {
                  id: 'o128',
                  text: '128',
                  feedback: '128 is only the leftmost bit. Every other bit is on as well.',
                },
              ],
              correct: 'o255',
              why: '128+64+32+16+8+4+2+1 = 255. Together with 0, that makes the 256 values of one byte.',
            },
          },
        ],
      },
      {
        kind: 'explain',
        id: 'explain-hex',
        conceptId: 'w0-hex',
        title: 'Hexadecimal: binary for humans',
        cards: [
          {
            text: 'Binary numbers are long and easy to misread. So engineers often write bytes in [[hexadecimal]], or “hex” for short. Hex counts in sixteens. Its digits are 0 to 9 and then the letters a to f: a means 10 and f means 15.',
          },
          {
            text: 'One hex digit stands for exactly four bits. So a whole byte is always two hex digits. Build the table row by row.',
            widget: {
              kind: 'table',
              title: 'Hex digit → four bits',
              columns: ['Hex', 'Binary', 'Decimal'],
              rows: [
                {
                  cells: ['0', '0000', '0'],
                  text: 'All four bits off.',
                },
                {
                  cells: ['9', '1001', '9'],
                  text: '8 + 1. Up to 9, hex and decimal digits look the same.',
                },
                {
                  cells: ['a', '1010', '10'],
                  text: '8 + 2. From here on hex needs letters, because 10 has to fit in one digit.',
                },
                {
                  cells: ['f', '1111', '15'],
                  text: '8 + 4 + 2 + 1: the largest value four bits can hold.',
                },
              ],
            },
          },
          {
            text: 'To read a hex byte, turn each digit into four bits. `0xc8` is c = `1100` and 8 = `1000`, so `11001000`, which is 200. The `0x` at the front only means “this number is written in hex”.',
            check: {
              prompt: 'What is `0x1f` in decimal?',
              options: [
                {
                  id: 'o16',
                  text: '16',
                  feedback:
                    'That is only the first digit’s worth. The second digit, f, adds its own value on top.',
                },
                {
                  id: 'o31',
                  text: '31',
                },
                {
                  id: 'o115',
                  text: '115',
                  feedback:
                    'Hex digits are not read like decimal digits. The first digit counts sixteens, not hundreds or tens.',
                },
              ],
              correct: 'o31',
              why: 'The first digit counts sixteens: 1 × 16 = 16. The second counts ones: f = 15. 16 + 15 = 31, or `00011111` in binary.',
            },
          },
          {
            text: 'Real traffic is just bytes. Watch pc1 send one test message to pc2 (you will learn all about it soon). Look at the hardware addresses in the captions, like `02:00:00:00:00:14`: six bytes, each written as two hex digits. The last byte, `14` in hex, is 20 in normal numbers.',
            widget: {
              kind: 'scenario',
              title: 'Bytes on a real network',
              scenario: {
                seed: 101,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw1',
                    name: 'SW-DEMO',
                  },
                  {
                    kind: 'host',
                    id: 'pc1',
                    ip: '10.0.0.10/24',
                    mac: '02:00:00:00:00:0a',
                  },
                  {
                    kind: 'host',
                    id: 'pc2',
                    ip: '10.0.0.20/24',
                    mac: '02:00:00:00:00:14',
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
                ],
              },
              beats: [
                {
                  device: 'pc1',
                  command: 'ping -c 1 10.0.0.20',
                  caption:
                    'pc1 asks who has 10.0.0.20, pc2 answers with its hardware address `02:00:00:00:00:14`, and then the test message goes there and back. Every number you see travels as bytes.',
                },
                {
                  device: 'pc1',
                  command: 'ip neigh',
                  caption:
                    'pc1 wrote down pc2’s hardware address. Read the last byte: `14` in hex is 1 × 16 + 4 = 20.',
                },
              ],
              watch: [
                {
                  device: 'pc1',
                  table: 'arp',
                },
              ],
            },
          },
          {
            text: 'Recap. A bit is a 0 or a 1, and 8 bits make a byte. Each bit position has a value (128, 64 … 1): add the 1s to read a byte, so one byte holds 0 to 255. Hex writes each byte as two digits from 0 to f, so `ff` is 255.',
          },
        ],
      },
      {
        kind: 'worked-example',
        id: 'worked-172',
        conceptId: 'w0-binary',
        title: 'Convert 172 to binary',
        problem:
          'Work left to right through the place values. If the value fits, write 1 and subtract; otherwise write 0. The last steps are yours.',
        lines: [
          { kind: 'shown', text: 'Place values: 128 64 32 16 8 4 2 1' },
          {
            kind: 'shown',
            text: '172 ≥ 128 → bit 1, remainder 44',
            why: '128 fits, so we use it.',
          },
          {
            kind: 'shown',
            text: '44 < 64 → bit 0',
            why: '64 does not fit, so that bit stays off.',
          },
          { kind: 'shown', text: '44 ≥ 32 → bit 1, remainder 12' },
          {
            kind: 'blank',
            prompt: '12 compared with 16: what is this bit?',
            answer: {
              type: 'number',
              value: 0,
              misconceptions: [{ match: ['1'], feedback: 'Does 16 fit inside 12?' }],
            },
          },
          {
            kind: 'blank',
            prompt: '12 ≥ 8 → bit 1. What is the remainder?',
            answer: { type: 'number', value: 4 },
          },
          {
            kind: 'blank',
            prompt: 'Finish the job: write all 8 bits of 172.',
            answer: {
              type: 'text',
              accept: ['10101100'],
              misconceptions: [
                {
                  match: ['00110101'],
                  feedback: 'You have the right bits in reverse order. The 128 bit is on the left.',
                },
              ],
              placeholder: '8 bits',
            },
            why: '128 + 32 + 8 + 4 = 172.',
          },
        ],
        hints: [
          'Which place values have you already used, and what is left over?',
          'After the 8 bit, the remainder is 4. The 4 bit fits exactly; 2 and 1 then do not.',
          'So far: 1 0 1 0 1 ... finish the last three bits.',
        ],
      },
      {
        kind: 'question',
        id: 'q-200',
        missionOnly: true,
        conceptId: 'w0-binary',
        prompt: 'Now the other direction. Convert 1100 1000 to decimal.',
        answer: {
          type: 'number',
          value: 200,
          misconceptions: [
            {
              match: ['19'],
              feedback: 'You read the byte from right to left. The leftmost bit is worth 128.',
            },
            {
              match: ['11001000'],
              feedback: 'That is the binary again. Add up the place values of the 1 bits.',
            },
          ],
        },
        hints: [
          'Write the place values 128 64 32 16 8 4 2 1 above the bits.',
          'Only the positions holding a 1 count. Add their place values together.',
          'The first two bits give 128 + 64. Which other bit is on?',
        ],
        explanation: '128 + 64 + 8 = 200.',
      },
      {
        kind: 'question',
        id: 'q-hex-c0',
        conceptId: 'w0-hex',
        prompt:
          'Tools show bytes in hexadecimal (base 16: 0-9 then A-F). A capture shows 0xC0. What is it in decimal?',
        answer: {
          type: 'number',
          value: 192,
          misconceptions: [
            { match: ['120'], feedback: 'The left digit is worth sixteens, not tens.' },
            { match: ['12'], feedback: 'C is 12, but it sits in the sixteens place.' },
          ],
        },
        hints: [
          'What decimal value does the hex digit C have?',
          'In base 16, the left digit is multiplied by 16 and the right digit by 1.',
          'C is 12. Multiply by the sixteens place.',
        ],
        explanation: 'C = 12, and 12 × 16 = 192. (192 is the first byte of 192.168.x.x addresses.)',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain to a new recruit, in your own words, how to convert a decimal number such as 200 into binary.',
        rubric: [
          {
            idea: 'Use the place values 128, 64, 32, 16, 8, 4, 2, 1 (powers of two)',
            keywords: ['place value', '128', 'power of two', 'powers of two', 'powers of 2', '2^'],
          },
          {
            idea: 'If a value fits, write 1 and subtract it; otherwise write 0',
            keywords: ['subtract', 'remainder', 'minus', 'take away', 'left over', 'leftover'],
          },
          { idea: 'A byte has 8 bits', keywords: ['8 bits', 'eight bits', 'byte', '8 digits'] },
        ],
        modelAnswer:
          'Write the 8 place values of a byte, 128 64 32 16 8 4 2 1. Go left to right: if the place value fits into what is left, write 1 and subtract it; if not, write 0. For 200: 128 fits (72 left), 64 fits (8 left), 32 and 16 do not, 8 fits (0 left), the rest are 0, giving 1100 1000.',
      },
    ],
  },
  {
    id: 'w0-m2-first-contact',
    worldId: 'w0',
    title: 'First Contact',
    summary: 'Bring a silent host onto the network and prove it can talk.',
    minutes: 15,
    goals: [
      'You will be able to say what a computer needs, besides a cable, to join a network.',
      'You will be able to look at and set a computer’s address with `ip addr`.',
      'You will be able to prove a fix with `ping`.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-host-config',
        conceptId: 'w0-host-config',
        title: 'What it takes to be on a network',
        cards: [
          {
            text: 'Why this matters: a new computer is plugged in. Its cable light is on, but nobody can reach it. This is one of the most common help-desk tickets. In this mission you learn what a computer needs, besides a cable, to talk on a network.',
          },
          {
            text: 'A [[network]] is a group of devices that can send messages to each other. Each computer on it is called a [[host]]. A laptop, a phone and a server are all hosts.',
          },
          {
            text: 'To be found, every host needs an [[ip address]]: a number like `10.0.0.20`, four numbers with dots between them. It works like a phone number: others use it to reach you. A host with no IP address is like a phone with no number.',
          },
          {
            text: 'The hosts plug into a [[switch]]: a box with many sockets. It passes each message to the right socket, like the post room of an office building.',
          },
          {
            text: 'Before pc1 can send a message to pc2, it must find pc2’s hardware address. It does this with [[arp]]: it asks everyone on the network. Step through what happens while pc2 still has no IP address.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc1', 'sw1', 'pc2'],
              hops: [
                {
                  at: 0,
                  label: 'ARP request (broadcast)',
                  text: 'pc1 asks everyone on the network: “who has 10.0.0.20?”. A message to everyone is called a [[broadcast]].',
                },
                {
                  at: 1,
                  label: 'Flooded by the switch',
                  text: 'The switch copies the broadcast out of every other port, so pc2 receives it.',
                },
                {
                  at: 2,
                  label: 'Silence',
                  text: 'pc2 has no address at all, so 10.0.0.20 is not its address and it does not answer. pc1 retries a few times, then reports Destination Host Unreachable.',
                },
              ],
            },
          },
          {
            text: 'An IP address always comes with a [[prefix length]], the number after the slash: `10.0.0.20/24`. It tells the host which other addresses are its close neighbours. You will learn exactly how in World 2. For now: two hosts that talk directly normally have the same prefix length.',
            check: {
              prompt:
                'pc2’s cable is plugged in and its link light is on, but it has no IP address. Can pc1 ping it?',
              options: [
                {
                  id: 'yes',
                  text: 'Yes, the link is up',
                  feedback:
                    'The link light only proves the cable works. A ping is addressed to an IP address, and nothing on the LAN owns that address yet.',
                },
                {
                  id: 'no',
                  text: 'No',
                },
              ],
              correct: 'no',
              why: 'Without an address, pc2 never answers the ARP request for 10.0.0.20, so pc1 cannot even build the frame.',
            },
          },
          {
            text: 'To see a host’s addresses on Linux, type `ip addr` (short: `ip a`). It lists each [[interface]], the network socket of the computer, usually called `eth0`. A line that starts with `inet` shows an IP address. No `inet` line means no IP address.',
          },
          {
            text: 'Real engineers never say “it should work now”. They prove it: they run the test that failed before and show that it now works. The usual test is [[ping]]. It sends a small “are you there?” message, and the other host answers “yes, I am here”.',
          },
          {
            text: 'Now watch it happen. pcb is plugged in but has no address. First pca tries to reach it, then pcb gets the address 192.168.7.20/24, then pca tries again. Watch the questions pca sends to everyone, and whether anybody answers.',
            widget: {
              kind: 'scenario',
              title: 'No address, then an address',
              scenario: {
                seed: 102,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw1',
                    name: 'SW-DESK',
                  },
                  {
                    kind: 'host',
                    id: 'pca',
                    ip: '192.168.7.10/24',
                  },
                  {
                    kind: 'host',
                    id: 'pcb',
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
                ],
              },
              beats: [
                {
                  device: 'pca',
                  command: 'ping -c 1 192.168.7.20',
                  caption:
                    'pca asks everyone “who has 192.168.7.20?” again and again. pcb hears it, but that is not its address (it has none), so nobody answers. The ping fails.',
                },
                {
                  device: 'pcb',
                  command: 'ip addr add 192.168.7.20/24 dev eth0',
                  caption:
                    'pcb gets its address. No message is sent: this only changes pcb’s own settings.',
                },
                {
                  device: 'pca',
                  command: 'ping -c 1 192.168.7.20',
                  caption:
                    'Same question, but now pcb answers with its hardware address. pca sends the test message and gets a reply. Success.',
                },
              ],
              watch: [
                {
                  device: 'pca',
                  table: 'arp',
                },
              ],
            },
          },
          {
            text: 'Recap. A cable alone is not enough: a host needs an IP address and a prefix length, like `10.0.0.20/24`. `ip addr` shows what a host has, and `ip addr add` gives it an address. `ping` proves two hosts can talk: you want to see replies.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-first-contact',
        conceptId: 'w0-host-config',
        title: 'Try it: bring a computer online',
        objective:
          'pcb is plugged in but nobody can reach it. Look, test, fix, and prove the fix, step by step.',
        scenario: {
          seed: 103,
          devices: [
            {
              kind: 'switch',
              id: 'sw1',
              name: 'SW-DESK',
            },
            {
              kind: 'host',
              id: 'pca',
              ip: '192.168.7.10/24',
            },
            {
              kind: 'host',
              id: 'pcb',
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
          ],
        },
        consoles: ['pca', 'pcb', 'sw1'],
        tasks: [
          {
            device: 'pcb',
            command: 'ip addr',
            why: 'Always look before you change anything. What does pcb have right now?',
            explain:
              'You see `eth0` and a `link/ether` line: that is pcb’s hardware address. There is no `inet` line, so pcb has no IP address yet. That is why nobody can reach it.',
            accept: ['ip a', 'ip address', 'ip addr show', 'ip address show'],
          },
          {
            device: 'pca',
            command: 'ping -c 1 192.168.7.20',
            why: 'Test from the other computer, so you see the problem yourself. `-c 1` means: send just one message.',
            explain:
              '`Destination Host Unreachable` and `0 received`: no answer came back. pca asked “who has 192.168.7.20?”, but no host owns that address yet.',
          },
          {
            device: 'pcb',
            command: 'ip addr add 192.168.7.20/24 dev eth0',
            why: 'Now give pcb its address. Read the command like a sentence: ip address, add 192.168.7.20 with prefix /24, on the interface (`dev`) called `eth0`.',
            explain:
              'The command prints nothing. On Linux, silence usually means success. pcb now owns 192.168.7.20.',
          },
          {
            device: 'pcb',
            command: 'ip addr',
            why: 'Check that the change really happened.',
            explain:
              'There is a new line: `inet 192.168.7.20/24`. Read it as: this host’s IP address is 192.168.7.20, with prefix length /24.',
            accept: ['ip a', 'ip address', 'ip addr show', 'ip address show'],
          },
          {
            device: 'pca',
            command: 'ping -c 1 192.168.7.20',
            why: 'Prove the fix with the same test that failed before.',
            explain:
              '`64 bytes from 192.168.7.20` is the reply, and the summary says `1 received`. The two computers can talk.',
          },
          {
            device: 'sw1',
            command: 'show mac address-table',
            why: 'The switch learned something from this conversation. Look inside it: you will need this for the next question.',
            explain:
              'Each line pairs a hardware address (MAC) with a switch socket, called a port, such as `Fa0/1`. The switch learned them from the messages that passed through it.',
            accept: ['sh mac address-table'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-switch-address',
        missionOnly: true,
        conceptId: 'w0-host-config',
        prompt:
          'In the Try it, `show mac address-table` showed which hardware address sits behind each switch port. Which address does a switch use to decide where to send a message?',
        answer: {
          type: 'choice',
          correct: 'dst-mac',
          options: [
            {
              id: 'dst-ip',
              text: 'The destination IP address',
              feedback: 'Look at the table you just printed. Which kind of address is in it?',
            },
            { id: 'dst-mac', text: 'The destination MAC address' },
            {
              id: 'src-mac',
              text: 'The source MAC address',
              feedback: 'The source MAC is how the switch learns. Forwarding uses another field.',
            },
            {
              id: 'hostname',
              text: 'The hostname',
              feedback: 'Hostnames never appear in an Ethernet frame.',
            },
          ],
        },
        hints: [
          'What kind of addresses did `show mac address-table` list?',
          'A switch learns from the source MAC of frames coming in, and stores which port each MAC is on.',
          'To forward, it looks up the frame’s ... MAC in that table.',
        ],
        explanation:
          'A switch is a Layer 2 device: it learns source MACs and forwards by looking up the destination MAC. It never reads IP addresses.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Write a short note for the help desk: a new computer is plugged in, but nobody can reach it. What is the likely cause, how do you check it, how do you fix it, and how do you prove the fix?',
        rubric: [
          {
            idea: 'pc2 had no IP address configured',
            keywords: [
              'no ip',
              'no address',
              'unconfigured',
              'not configured',
              'missing address',
              'had no',
              'without an ip',
              'without an address',
            ],
          },
          {
            idea: 'Nobody answers the ARP question for that address',
            keywords: ['arp', 'nobody answer', 'no answer', 'no reply'],
          },
          {
            idea: 'Give the computer its address with ip addr add',
            keywords: ['ip addr add', 'assign', 'configure', 'add an address', 'give it'],
          },
          { idea: 'Verified with ping in both directions', keywords: ['ping', 'reply', 'replies'] },
        ],
        modelAnswer:
          'The new computer is cabled in but probably has no IP address, so when another host asks “who has this address?” (ARP), nobody answers and the ping says Destination Host Unreachable. Check with `ip addr`: there is no `inet` line. Fix it with `ip addr add <address>/<prefix> dev eth0`, then prove it by pinging in both directions and seeing replies.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-bring-up',
        conceptId: 'w0-host-config',
        title: 'Bring pc2 online',
        objective:
          'pc2 is meant to be 10.0.0.20 in the same /24 as pc1. Make pc1 and pc2 able to ping each other. Investigate first: look at both hosts before changing anything.',
        scenario: {
          seed: 7,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-FLOOR1' },
            { kind: 'host', id: 'pc1', name: 'pc1', ip: '10.0.0.10/24' },
            { kind: 'host', id: 'pc2', name: 'pc2' },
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
            cidr: '10.0.0.20/24',
            description: 'pc2 is configured as planned',
          },
          { type: 'reach', from: 'pc1', to: '10.0.0.20', description: 'pc1 gets replies from pc2' },
          { type: 'reach', from: 'pc2', to: '10.0.0.10', description: 'pc2 gets replies from pc1' },
        ],
        hints: [
          'Run `ip addr` on both hosts. What does pc1 have that pc2 does not?',
          'A host only answers ARP for addresses configured on its own interface. pc2 needs its planned address, with the same prefix length as pc1.',
          'On pc2, the command starts with `ip addr add` followed by the address/prefix and `dev eth0`.',
        ],
        solution: [{ device: 'pc2', command: 'ip addr add 10.0.0.20/24 dev eth0' }],
        difficulty: 'easy',
        tags: ['addressing', 'troubleshooting'],
        minutes: 5,
        story:
          'Ticket #101: A new computer, pc2, was plugged in yesterday. Its cable light is on, but pc1 cannot reach it. The plan says pc2 should have the address 10.0.0.20/24. Find out why the two computers cannot talk, and fix it.',
        start: 'Open pc2’s console and run `ip addr`. Then do the same on pc1 and compare the two.',
        writeup:
          'pc2 had no IPv4 address at all, so it could neither answer nor send. `ip addr` on pc2 shows only the link, with no `inet` line, while pc1 is correctly set to 10.0.0.10/24. The fix is `ip addr add 10.0.0.20/24 dev eth0` on pc2, which puts it in the same /24 as pc1. Lesson: always look at both ends before changing anything; a working link light says nothing about layer 3.',
      },
    ],
  },
  {
    id: 'w0-m3-layers',
    worldId: 'w0',
    title: 'Envelopes Inside Envelopes',
    summary: 'The OSI and TCP/IP models, encapsulation, and where attacks strike.',
    minutes: 12,
    goals: [
      'You will be able to name the four layers of the TCP/IP model and say what each one does.',
      'You will be able to explain encapsulation: headers wrapped around data like envelopes.',
      'You will be able to say which layer a problem or an attack belongs to.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-layers',
        conceptId: 'w0-layers',
        title: 'Layers and envelopes',
        cards: [
          {
            text: 'Why this matters: when something breaks, “the internet is down” does not help anyone. Engineers ask a sharper question: which layer is broken? The cable, the address, or the app? This mission gives you the map they use.',
          },
          {
            text: 'Networking is split into [[layers|layer]]. Each layer does one job and trusts the layers below it to do theirs. The model the internet uses, called TCP/IP, has four layers. Build it from the bottom up.',
            widget: {
              kind: 'table',
              title: 'The TCP/IP model',
              columns: ['Layer', 'Its job', 'Examples'],
              rows: [
                {
                  cells: [
                    'Link',
                    'Deliver to the next device on this link',
                    'Ethernet, MAC addresses',
                  ],
                  text: 'The bottom layer only knows its own cable or Wi-Fi: the next hop.',
                },
                {
                  cells: ['Internet', 'Move packets between networks', 'IP addresses, routers'],
                  text: 'IP gets a packet from network to network, all the way to the destination.',
                },
                {
                  cells: [
                    'Transport',
                    'Carry a conversation between two programs',
                    'TCP, UDP, ports',
                  ],
                  text: 'A [[port number]] says which program on the computer gets the data, for example 443 for a web server.',
                },
                {
                  cells: ['Application', 'What the user actually wants', 'HTTP, DNS, SSH'],
                  text: 'The web page, the name lookup, the remote shell.',
                },
              ],
            },
          },
          {
            text: 'There is also an older model, the [[osi model]], with 7 layers: 1 Physical, 2 Data link, 3 Network, 4 Transport, 5 Session, 6 Presentation, 7 Application. Engineers still use its numbers. “A Layer 2 problem” means switches and hardware addresses. “Layer 3” means IP addresses and routers.',
            check: {
              prompt: 'A colleague says “it’s a Layer 3 issue”. What are they talking about?',
              options: [
                {
                  id: 'cable',
                  text: 'A broken cable',
                  feedback: 'Cables and electrical signals are the very bottom, Layer 1.',
                },
                {
                  id: 'ip',
                  text: 'IP addressing or routing',
                },
                {
                  id: 'web',
                  text: 'A bug in the web application',
                  feedback: 'Applications sit at the top of the stack, Layer 7.',
                },
              ],
              correct: 'ip',
              why: 'Layer 3 is the network layer: IP addresses, subnets and routers.',
            },
          },
          {
            text: 'When you send data, each layer wraps it in its own [[header]]: a small label with the information that layer needs. This wrapping is called [[encapsulation]]. Think of a letter, put in an envelope, put in a bigger envelope. Follow a web request down the layers.',
            widget: {
              kind: 'packet-walk',
              nodes: ['Browser', 'TCP', 'IP', 'Ethernet', 'Wire'],
              hops: [
                {
                  at: 0,
                  label: 'Data',
                  text: 'The browser writes the HTTP request: `GET /index.html`.',
                },
                {
                  at: 1,
                  label: '+ TCP header',
                  text: 'TCP adds ports, so the server knows which program gets the data.',
                },
                {
                  at: 2,
                  label: '+ IP header',
                  text: 'IP adds the source and destination IP addresses, so [[routers|router]] can carry it between networks. It is now called a [[packet]].',
                },
                {
                  at: 3,
                  label: '+ Ethernet header',
                  text: 'Ethernet adds hardware (MAC) addresses for the next device on this cable. The result is called a [[frame]].',
                },
                {
                  at: 4,
                  label: 'On the wire',
                  text: 'The frame leaves as bits: Ethernet header first, then IP, then TCP, then the data. The receiver opens the envelopes in reverse order.',
                },
              ],
            },
            check: {
              prompt:
                'Your browser asks for a web page. On the cable leaving your laptop, which header comes first, wrapped around everything else?',
              options: [
                {
                  id: 'http',
                  text: 'The HTTP request',
                  feedback:
                    'The request is the letter itself, deep inside. Which envelope was added last?',
                },
                {
                  id: 'tcp',
                  text: 'The TCP header',
                  feedback: 'TCP wraps the data first, so it is close to the middle, not outside.',
                },
                {
                  id: 'eth',
                  text: 'The Ethernet header',
                },
              ],
              correct: 'eth',
              why: 'The lowest layer adds its header last, so it is the outermost envelope: Ethernet, then IP, then TCP, then the HTTP request.',
            },
          },
          {
            text: 'Attacks belong to layers too. Faking hardware addresses is a Layer 2 attack. Faking IP addresses is Layer 3. Flooding a server with fake connection requests (a SYN flood) is Layer 4. Tricking a person with a fake web page is Layer 7. When an incident lands on your desk, the first question is: which layer?',
            check: {
              prompt:
                'A flood of fake TCP connection requests (a SYN flood) knocks a server over. Which layer is under attack?',
              options: [
                {
                  id: 'l2',
                  text: 'Layer 2',
                  feedback:
                    'Layer 2 attacks play with MAC addresses and switches. This one abuses how connections are opened.',
                },
                {
                  id: 'l4',
                  text: 'Layer 4',
                },
                {
                  id: 'l7',
                  text: 'Layer 7',
                  feedback:
                    'The flood never reaches the application: it exhausts connection handling below it.',
                },
              ],
              correct: 'l4',
              why: 'Opening TCP connections is the job of the transport layer, Layer 4.',
            },
          },
          {
            text: 'Now watch real layers at work. A laptop asks a web server for a page with `curl`, a browser for the command line. First the laptop finds the server’s hardware address (Layer 2), then TCP opens a conversation with port 80 (Layer 4), then the page itself travels (Layer 7).',
            widget: {
              kind: 'scenario',
              title: 'One web request, many layers',
              scenario: {
                seed: 103,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw1',
                    name: 'SW-LAB',
                  },
                  {
                    kind: 'host',
                    id: 'laptop',
                    ip: '10.3.0.10/24',
                  },
                  {
                    kind: 'host',
                    id: 'web',
                    ip: '10.3.0.80/24',
                    services: [
                      {
                        kind: 'http',
                        body: '<h1>Hello</h1>',
                      },
                    ],
                  },
                ],
                links: [
                  {
                    a: 'laptop:eth0',
                    b: 'sw1:Fa0/1',
                  },
                  {
                    a: 'web:eth0',
                    b: 'sw1:Fa0/2',
                  },
                ],
              },
              beats: [
                {
                  device: 'laptop',
                  command: 'curl http://10.3.0.80/',
                  caption:
                    'ARP first (Layer 2: who has 10.3.0.80?). Then three TCP messages open the connection: SYN, SYN-ACK, ACK (Layer 4). Then the request and the page itself (Layer 7), and finally TCP closes the connection.',
                },
              ],
            },
          },
          {
            text: 'Recap. The four TCP/IP layers are Link (next device), Internet (between networks), Transport (between programs) and Application (what the user wants). Each layer wraps the data in its own header: that is encapsulation, and the outermost header is Ethernet. Engineers use the OSI numbers: Layer 2 is switches, Layer 3 is IP, Layer 4 is TCP and UDP.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-layers',
        conceptId: 'w0-layers',
        title: 'Try it: peel the envelopes',
        objective:
          'Fetch a web page from the laptop, then use `tcpdump` to look at the layers inside the messages.',
        scenario: {
          seed: 104,
          devices: [
            {
              kind: 'switch',
              id: 'sw1',
              name: 'SW-LAB',
            },
            {
              kind: 'host',
              id: 'laptop',
              ip: '10.3.0.10/24',
            },
            {
              kind: 'host',
              id: 'web',
              ip: '10.3.0.80/24',
              services: [
                {
                  kind: 'http',
                  body: '<h1>Hello</h1>',
                },
              ],
            },
          ],
          links: [
            {
              a: 'laptop:eth0',
              b: 'sw1:Fa0/1',
            },
            {
              a: 'web:eth0',
              b: 'sw1:Fa0/2',
            },
          ],
        },
        consoles: ['laptop', 'web'],
        tasks: [
          {
            device: 'laptop',
            command: 'curl http://10.3.0.80/',
            why: 'Ask the web server for its page, like a browser does. `curl` is a browser for the command line.',
            explain:
              'The output `<h1>Hello</h1>` is the page itself. That is the Application layer: what the user actually wanted. Everything else happened in the layers below.',
          },
          {
            device: 'laptop',
            command: 'tcpdump -c 3',
            why: '`tcpdump` shows the messages that passed through this computer’s network socket. `-c 3` means: show the last 3.',
            explain:
              'Each line is one message. In `IP 10.3.0.10.49152 > 10.3.0.80.80`, the IP layer gives the addresses (laptop to web server), and the last number on each side is the port: 49152 on the laptop, 80 for the web server. `Flags [...]` belong to TCP, the Transport layer.',
          },
          {
            device: 'laptop',
            command: 'tcpdump -e -c 2',
            why: 'Add `-e` to also print the outermost envelope: the Ethernet header.',
            explain:
              'Now each line starts with two hardware addresses, like `aa:bb:… > cc:dd:…`: the sender’s MAC, then the receiver’s MAC. That is the Link layer. After the comma comes the IP part, then TCP. One line, three envelopes, outermost first.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-network-layer',
        conceptId: 'w0-layers',
        prompt: 'IP addresses and routers belong to which OSI layer number?',
        answer: {
          type: 'number',
          value: 3,
          misconceptions: [
            { match: ['2'], feedback: 'Layer 2 is MAC addresses and switches.' },
            { match: ['4'], feedback: 'Layer 4 is transport: TCP and UDP ports.' },
          ],
          placeholder: 'layer number',
        },
        hints: [
          'List the layers from the bottom: Physical, Data link, ...',
          'The layer that moves packets between different networks is called the Network layer.',
          'It sits directly above the data link layer.',
        ],
        explanation: 'Physical (1), Data link (2), Network (3). IP and routing live at layer 3.',
      },
      {
        kind: 'question',
        id: 'q-hop-by-hop',
        conceptId: 'w0-layers',
        prompt:
          'A frame arrives at a router and is forwarded to the next network. What happens to its Ethernet header?',
        answer: {
          type: 'choice',
          correct: 'new',
          options: [
            {
              id: 'same',
              text: 'It is forwarded unchanged',
              feedback: 'That is what a switch does. A router works one layer higher.',
            },
            { id: 'new', text: 'It is removed and a new one is built for the next link' },
            {
              id: 'ip-too',
              text: 'It is kept, but the destination IP is changed to the next router',
              feedback: 'The destination IP stays the final destination for the whole trip.',
            },
          ],
        },
        hints: [
          'Is a MAC address meaningful outside its own link?',
          'Routers open the Layer 2 envelope to read the Layer 3 header inside.',
          'After choosing the next hop, the router needs a Layer 2 header addressed to that next hop.',
        ],
        explanation:
          'The router strips the Ethernet header, routes on the IP header, and wraps the packet in a fresh Ethernet header addressed to the next hop. The IP addresses stay the same.',
      },
      {
        kind: 'question',
        id: 'q-attack-layer',
        conceptId: 'w0-layers',
        prompt:
          'A SYN flood fills a server with half-open TCP connections. Which TCP/IP model layer is under attack?',
        answer: {
          type: 'choice',
          correct: 'transport',
          options: [
            {
              id: 'link',
              text: 'Link',
              feedback: 'The frames are perfectly ordinary. Look at what is being abused.',
            },
            {
              id: 'internet',
              text: 'Internet',
              feedback: 'IP delivers the packets fine. The problem is in the connection handshake.',
            },
            { id: 'transport', text: 'Transport' },
            {
              id: 'application',
              text: 'Application',
              feedback: 'The web server software never even sees a request.',
            },
          ],
        },
        hints: [
          'Which protocol owns the SYN flag?',
          'TCP is a connection protocol: SYN, SYN-ACK, ACK.',
          'TCP and UDP sit in the layer above IP.',
        ],
        explanation:
          'SYN is a TCP flag. The attack exhausts the server’s table of half-open TCP connections, which is the transport layer.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain encapsulation to a friend who is new to networks: what happens to a web request on its way down the layers and onto the cable?',
        rubric: [
          {
            idea: 'Each layer adds its own header around the data from the layer above',
            keywords: ['header', 'wrap', 'wraps', 'envelope', 'encapsulat'],
          },
          {
            idea: 'The order is application data, then TCP, then IP, then Ethernet',
            keywords: ['tcp', 'transport'],
          },
          {
            idea: 'IP is wrapped inside an Ethernet frame on the wire',
            keywords: ['ethernet', 'frame'],
          },
          {
            idea: 'The receiver removes the headers in reverse order',
            keywords: ['reverse', 'unwrap', 'removes', 'strips', 'decapsulat', 'opens'],
          },
        ],
        modelAnswer:
          'The browser’s HTTP request is handed to TCP, which adds a header with ports and sequence numbers. IP wraps that segment in a header with source and destination IP addresses. Ethernet wraps the packet in a frame with MAC addresses for the next hop. On the far end each layer reads and removes its own header in reverse order until the web server gets the HTTP request.',
      },
    ],
  },
  {
    id: 'w0-m4-boss-decode',
    worldId: 'w0',
    title: 'Boss: Decode the Frame',
    summary: 'Capture real traffic and read it byte by byte, like an analyst.',
    minutes: 20,
    goals: [
      'You will be able to capture traffic with `tcpdump` and read who sent what to whom.',
      'You will be able to read an Ethernet header byte by byte.',
      'You will be able to tell an ARP message from an IP packet by its type field.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-frame-bytes',
        conceptId: 'w0-hex',
        title: 'Reading a frame byte by byte',
        cards: [
          {
            text: 'Why this matters: when security teams investigate an attack, the capture is the evidence. Logs can be deleted and tools can lie, but the bytes that crossed the cable show what really happened. Reading them is a core analyst skill.',
          },
          {
            text: 'This is a boss mission: it checks that you can read real traffic. A [[packet capture]] is a recording of the messages that crossed a cable. Tools that explain captures can be fooled; the raw bytes cannot. You will make some traffic, capture it, and read it.',
          },
          {
            text: 'Every frame starts with a 14-byte [[ethernet]] header. Open each field.',
            widget: {
              kind: 'header',
              title: 'Ethernet header (14 bytes)',
              fields: [
                {
                  name: 'Destination MAC',
                  value: 'ff:ff:ff:ff:ff:ff',
                  text: 'Bytes 0–5: who the frame is for. All `ff` is the broadcast address: everyone on the LAN.',
                  size: 6,
                },
                {
                  name: 'Source MAC',
                  value: '02:42:0a:00:00:0a',
                  text: 'Bytes 6–11: the card that sent the frame.',
                  size: 6,
                },
                {
                  name: 'EtherType',
                  value: '0x0806',
                  text: 'Bytes 12–13, the [[ethertype]]: what is inside. `0x0806` is ARP, `0x0800` is an IPv4 packet.',
                  size: 2,
                },
              ],
            },
          },
          {
            text: 'A hex dump shows each byte as two hex digits. Skip the first 12 bytes (the two hardware addresses). The next two bytes tell you what the frame carries.',
            check: {
              prompt: 'Bytes 12–13 of a frame are `08 00`. What does the frame carry?',
              options: [
                {
                  id: 'ipv4',
                  text: 'An IPv4 packet',
                },
                {
                  id: 'arp',
                  text: 'An ARP message',
                  feedback: 'Look again at the second byte of the type: ARP’s value is different.',
                },
                {
                  id: 'bcast',
                  text: 'A broadcast',
                  feedback:
                    'Broadcast is a destination address, found in the first six bytes, not in the type field.',
                },
              ],
              correct: 'ipv4',
              why: 'EtherType `0x0800` means the payload is an IPv4 packet.',
            },
          },
          {
            text: 'In the Labs, the Packets tab shows every frame; click a field and its bytes light up in the dump. Here you will use `tcpdump` on the command line instead. Take your time.',
          },
          {
            text: 'Watch the two kinds of frame you will meet most. hosta pings hostb: first an ARP question to everyone (destination `ff:ff:ff:ff:ff:ff`, type `0x0806`), then the ping itself inside IP (type `0x0800`).',
            widget: {
              kind: 'scenario',
              title: 'ARP, then IP',
              scenario: {
                seed: 105,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw1',
                    name: 'SW-LAB',
                  },
                  {
                    kind: 'host',
                    id: 'hosta',
                    ip: '10.8.0.10/24',
                  },
                  {
                    kind: 'host',
                    id: 'hostb',
                    ip: '10.8.0.20/24',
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
              beats: [
                {
                  device: 'hosta',
                  command: 'ping -c 1 10.8.0.20',
                  caption:
                    'Four messages: ARP request (broadcast), ARP reply (straight back to hosta), ICMP echo request and echo reply (the ping, carried inside IP).',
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
            text: 'Recap. An Ethernet header is 14 bytes: destination MAC (6), source MAC (6) and EtherType (2). `ff:ff:ff:ff:ff:ff` means “everyone”. EtherType `0x0806` is ARP and `0x0800` is IPv4.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-capture',
        conceptId: 'w0-hex',
        title: 'Try it: capture and read',
        objective:
          'Make hosta talk to hostb, then read the capture with `tcpdump`, field by field.',
        scenario: {
          seed: 106,
          devices: [
            {
              kind: 'switch',
              id: 'sw1',
              name: 'SW-LAB',
            },
            {
              kind: 'host',
              id: 'hosta',
              ip: '10.8.0.10/24',
            },
            {
              kind: 'host',
              id: 'hostb',
              ip: '10.8.0.20/24',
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
        consoles: ['hosta', 'hostb'],
        tasks: [
          {
            device: 'hosta',
            command: 'tcpdump -c 4',
            why: 'Look at the capture before doing anything. Is there any traffic yet?',
            explain:
              'Nothing is shown: `0 packets shown`. A quiet network has nothing to read, so you have to make it talk.',
          },
          {
            device: 'hosta',
            command: 'ping -c 1 10.8.0.20',
            why: 'A single ping creates a short, complete conversation: an address lookup and a test message.',
            explain:
              '`1 received`: hostb answered. Behind the scenes, four frames crossed the cable. Let us read them.',
          },
          {
            device: 'hosta',
            command: 'tcpdump -e -c 4',
            why: '`-e` prints the Ethernet header too: the two hardware addresses at the start of every frame.',
            explain:
              'Read the first line: `… > ff:ff:ff:ff:ff:ff, ARP, Request who-has 10.8.0.20 tell 10.8.0.10`. Sender MAC, then destination MAC: everyone. The next lines go straight between the two hosts, and the last two carry `IP … ICMP echo request` and `echo reply` with `ttl 64`.',
          },
          {
            device: 'hosta',
            command: 'tcpdump -c 2 icmp',
            why: 'A filter at the end keeps only the messages you care about. `icmp` means: only ping messages.',
            explain:
              'Only the echo request and echo reply are left. Filters are how analysts find a needle in millions of frames.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-broadcast-dst',
        missionOnly: true,
        conceptId: 'w0-hex',
        prompt:
          'In the Try it, the first frame was the ARP request. What was its destination MAC address? (Any common notation.)',
        answer: {
          type: 'text',
          accept: ['ff:ff:ff:ff:ff:ff', 'ffff.ffff.ffff', 'ff-ff-ff-ff-ff-ff', 'ffffffffffff'],
          misconceptions: [
            {
              match: ['00:00:00:00:00:00'],
              feedback:
                'That is the target MAC inside the ARP message (unknown, so zero). Look at the Ethernet header instead.',
            },
          ],
          placeholder: 'xx:xx:xx:xx:xx:xx',
        },
        hints: [
          'Who should receive a question like “who has 10.0.0.20?”',
          'pc1 does not know pc2’s MAC yet, so the frame must reach every host on the LAN.',
          'The broadcast MAC has every one of its 48 bits set to 1. Write that in hex.',
        ],
        explanation:
          'ARP requests are broadcast to ff:ff:ff:ff:ff:ff, the address every NIC accepts. The reply comes back unicast.',
      },
      {
        kind: 'question',
        id: 'q-arp-length',
        conceptId: 'w0-hex',
        prompt:
          'An ARP request frame is a 14-byte Ethernet header plus the ARP message for IPv4, which is 28 bytes. How many bytes long is the whole frame?',
        answer: {
          type: 'number',
          value: 42,
          misconceptions: [
            {
              match: ['28'],
              feedback: '28 bytes is the ARP message alone. Add the Ethernet header around it.',
            },
            {
              match: ['60', '64'],
              feedback:
                'On the wire a short frame is padded to 60 bytes plus a 4-byte checksum, but captures on the sender show it before padding.',
            },
          ],
        },
        hints: [
          'The frame is the header and the message, one after the other.',
          'An Ethernet header is 6 + 6 + 2 bytes. The ARP message for IPv4 is 28 bytes.',
          '14 bytes of Ethernet header plus the ARP message.',
        ],
        explanation: '14 bytes of Ethernet header + 28 bytes of ARP = 42 bytes.',
      },
      {
        kind: 'question',
        id: 'q-ip-header-length',
        conceptId: 'w0-hex',
        prompt:
          'The IP header of the echo request starts with the byte 0x45. The 4 is the IP version. The 5 is the header length, counted in 32-bit words. How many bytes long is the IP header?',
        answer: {
          type: 'number',
          value: 20,
          misconceptions: [
            { match: ['5'], feedback: '5 is the count of words. How many bytes is each word?' },
            {
              match: ['45'],
              feedback: 'That is the whole byte. Only the low digit is the length.',
            },
          ],
        },
        hints: [
          'How many bits are in a 32-bit word, and how many bytes is that?',
          'A 32-bit word is 4 bytes.',
          'Multiply the word count by the bytes per word.',
        ],
        explanation: '5 words × 4 bytes = 20 bytes, the size of an IPv4 header with no options.',
      },
      {
        kind: 'question',
        id: 'q-ttl-hex',
        conceptId: 'w0-hex',
        prompt:
          'The time to live ([[ttl]]) byte of the echo request reads 0x40 in a hex dump. What is it in decimal?',
        answer: {
          type: 'number',
          value: 64,
          misconceptions: [
            {
              match: ['40'],
              feedback: 'That is the hex digits. The 4 sits in the sixteens place.',
            },
            {
              match: ['4'],
              feedback: 'The 4 is in the sixteens place, so it is worth more than 4.',
            },
          ],
        },
        hints: [
          'In hex, the left digit is worth sixteens.',
          'The right digit is 0, so only the left digit counts.',
          'Multiply the left digit by 16.',
        ],
        explanation:
          '0x40 = 4 × 16 = 64, the default TTL of Linux hosts. Analysts use starting TTLs (64 Linux, 128 Windows, 255 network gear) to guess what kind of device sent a packet.',
      },
      {
        kind: 'question',
        id: 'q-ethertype',
        conceptId: 'w0-hex',
        prompt:
          'Bytes 12 and 13 of every Ethernet frame are the EtherType. In the echo request they read 08 00. What comes right after the Ethernet header?',
        answer: {
          type: 'choice',
          correct: 'ipv4',
          options: [
            { id: 'ipv4', text: 'An IPv4 packet' },
            {
              id: 'arp',
              text: 'An ARP message',
              feedback: 'Compare with the ARP request’s EtherType: it was different.',
            },
            {
              id: 'icmp',
              text: 'An ICMP message, directly',
              feedback: 'ICMP rides inside IP. The EtherType names the Layer 3 protocol.',
            },
            {
              id: 'ipv6',
              text: 'An IPv6 packet',
              feedback: 'IPv6 has its own EtherType, 0x86DD.',
            },
          ],
        },
        hints: [
          'The EtherType says which Layer 3 protocol is inside the frame.',
          'The ARP request had a different value in the same two bytes.',
          'The echo request is a ping, and ping uses ICMP carried inside ...',
        ],
        explanation:
          '0x0800 means IPv4 (0x0806 is ARP, 0x86DD is IPv6). The ICMP echo request sits inside that IPv4 packet.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Write a short analyst note: what two kinds of frames did you capture, and how did you tell them apart from the raw bytes alone?',
        rubric: [
          { idea: 'An ARP request and reply (address resolution)', keywords: ['arp'] },
          { idea: 'An ICMP echo request and reply (ping)', keywords: ['icmp', 'echo', 'ping'] },
          {
            idea: 'The EtherType field distinguishes them (0x0806 ARP, 0x0800 IPv4)',
            keywords: ['ethertype', '0806', '0800', 'type field'],
          },
          {
            idea: 'The ARP request went to the broadcast address',
            keywords: ['broadcast', 'ff:ff'],
          },
        ],
        modelAnswer:
          'The capture holds an ARP exchange and an ICMP echo exchange. The ARP request was broadcast to ff:ff:ff:ff:ff:ff with EtherType 0x0806 asking who has 10.0.0.20, and pc2 replied directly. The echo request and reply have EtherType 0x0800, so an IPv4 header follows: 0x45 means version 4 with a 20-byte header, the TTL was 0x40 (64), and the protocol field marks ICMP.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-capture',
        conceptId: 'w0-hex',
        title: 'Capture a conversation',
        objective:
          'The capture is empty. Make pc1 talk to pc2 (10.0.0.20) so the capture holds an address lookup and an echo exchange, then open the Packets tab and study the frames.',
        scenario: {
          seed: 11,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-LAB' },
            { kind: 'host', id: 'pc1', ip: '10.0.0.10/24' },
            { kind: 'host', id: 'pc2', ip: '10.0.0.20/24' },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
          ],
        },
        consoles: ['pc1', 'pc2'],
        checks: [
          {
            type: 'arp-entry',
            host: 'pc1',
            ip: '10.0.0.20',
            owner: 'pc2',
            description: 'pc1 has learned pc2’s MAC address',
          },
        ],
        hints: [
          'Which command sends traffic from one host to another and waits for an answer?',
          'Before the first echo request, pc1 has to discover pc2’s MAC address. That lookup is the frame you want to study.',
          'From pc1, send a single echo request to pc2 (the -c option sets the count).',
        ],
        solution: [{ device: 'pc1', command: 'ping -c 1 10.0.0.20' }],
        difficulty: 'easy',
        tags: ['capture', 'arp'],
        minutes: 5,
        story:
          'Training exercise: the capture on this small network is empty. Make pc1 talk to pc2 (10.0.0.20), then read the messages that crossed the cable in the Packets tab.',
        start:
          'Open the Packets tab first: it is empty. Then go to pc1’s console: what could make pc1 talk to pc2?',
        writeup:
          'A capture only shows traffic that exists, so the job is to cause some. A single `ping -c 1 10.0.0.20` from pc1 produces an ARP request (broadcast) and reply (unicast), then an ICMP echo request and echo reply. Reading them in order shows the core pattern of every LAN: find the MAC first, then send the IP packet. Lesson: when a network is quiet, make it talk and watch.',
      },
    ],
  },
];
