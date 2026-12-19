import { Concept, Mission } from '../../learning/mission.model';

/**
 * World 5 — Core Services: DHCP, DNS, NAT/PAT, HTTP and TLS, ending in a boss mission that
 * rebuilds a broken branch office. TLS is taught through concepts and questions only.
 */

export const W5_CONCEPTS: readonly Concept[] = [
  {
    id: 'w5-dhcp',
    worldId: 'w5',
    title: 'DHCP',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w5-dhcp-r1',
        conceptId: 'w5-dhcp',
        prompt: 'In which order do the four DHCP messages travel?',
        answer: {
          type: 'choice',
          correct: 'dora',
          options: [
            { id: 'dora', text: 'Discover, Offer, Request, Acknowledge' },
            {
              id: 'rado',
              text: 'Request, Acknowledge, Discover, Offer',
              feedback: 'The client cannot request an address before it knows a server exists.',
            },
            {
              id: 'odra',
              text: 'Offer, Discover, Request, Acknowledge',
              feedback: 'Servers do not offer addresses to clients they have never heard from.',
            },
          ],
        },
        hints: [
          'The client starts out knowing nothing: no address, no server.',
          'The server proposes, the client accepts.',
          'Network people remember it as “DORA”.',
        ],
        explanation:
          'Discover (client broadcasts “any servers?”), Offer (a server proposes an address), Request (the client asks for that address), Acknowledge (the server confirms the lease).',
      },
      {
        kind: 'question',
        id: 'w5-dhcp-r2',
        conceptId: 'w5-dhcp',
        prompt: 'Why is a DHCP Discover sent as a broadcast?',
        answer: {
          type: 'choice',
          correct: 'unknown',
          options: [
            { id: 'unknown', text: 'The client has no address yet and does not know the server' },
            {
              id: 'faster',
              text: 'Broadcasts are faster',
              feedback: 'Speed is not the reason: think about what the client knows.',
            },
            {
              id: 'all',
              text: 'Every host must learn the new address',
              feedback: 'Other hosts ignore DHCP traffic.',
            },
          ],
        },
        hints: [
          'What address could the client write as the destination?',
          'It does not know who the server is.',
          'It also has no address of its own to receive a unicast reply.',
        ],
        explanation:
          'With no address and no known server, the only way to reach “whoever can help” is the broadcast address. That is also why a DHCP server must sit on the same segment (or a router must relay).',
      },
    ],
  },
  {
    id: 'w5-dns',
    worldId: 'w5',
    title: 'DNS',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w5-dns-r1',
        conceptId: 'w5-dns',
        prompt: 'What does an A record map?',
        answer: {
          type: 'choice',
          correct: 'name-ip',
          options: [
            { id: 'name-ip', text: 'A host name to an IPv4 address' },
            {
              id: 'ip-mac',
              text: 'An IP address to a MAC address',
              feedback: 'That is ARP’s job, and it only works on the local segment.',
            },
            {
              id: 'mail',
              text: 'A domain to its mail server',
              feedback: 'That is an MX record.',
            },
          ],
        },
        hints: [
          'DNS exists so people can use names instead of numbers.',
          'IPv6 addresses use AAAA records.',
          'A is short for “address”.',
        ],
        explanation: 'An A record maps a name such as www.example.com to an IPv4 address.',
      },
      {
        kind: 'question',
        id: 'w5-dns-r2',
        conceptId: 'w5-dns',
        prompt:
          'nslookup says “connection timed out; no servers could be reached”, but ping to the web server’s IP works. What is wrong?',
        answer: {
          type: 'choice',
          correct: 'server',
          options: [
            { id: 'server', text: 'The host’s DNS server address is wrong or unreachable' },
            {
              id: 'record',
              text: 'The name does not exist',
              feedback: 'A missing name gives NXDOMAIN — an answer. Here no answer came at all.',
            },
            {
              id: 'web',
              text: 'The web server is down',
              feedback: 'The web server answers pings.',
            },
          ],
        },
        hints: [
          'Was there any answer from a DNS server?',
          'NXDOMAIN would be an answer.',
          'Which address does the host send its questions to?',
        ],
        explanation:
          'A timeout means nobody answered the query. Usually the host has the wrong DNS server address, or something blocks UDP 53 on the way.',
      },
    ],
  },
  {
    id: 'w5-nat',
    worldId: 'w5',
    title: 'NAT and PAT',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w5-nat-r1',
        conceptId: 'w5-nat',
        prompt:
          'With PAT, how does the router tell apart the replies for two inside PCs that share one public address?',
        answer: {
          type: 'choice',
          correct: 'port',
          options: [
            { id: 'port', text: 'By the port number in its translation table' },
            {
              id: 'mac',
              text: 'By the PCs’ MAC addresses',
              feedback: 'MACs never cross the router.',
            },
            {
              id: 'ttl',
              text: 'By the TTL',
              feedback: 'TTL only counts hops.',
            },
          ],
        },
        hints: [
          'Both replies arrive for the same public IP.',
          'The router changed more than the address on the way out.',
          'PAT stands for Port Address Translation.',
        ],
        explanation:
          'PAT records (inside IP, inside port) ↔ (public IP, public port) for each flow. Replies come back to a public port, which the table maps to the right inside host.',
      },
      {
        kind: 'question',
        id: 'w5-nat-r2',
        conceptId: 'w5-nat',
        prompt:
          'Why can a host on the internet not open a connection to a PC behind PAT, unless something is configured?',
        answer: {
          type: 'choice',
          correct: 'no-entry',
          options: [
            {
              id: 'no-entry',
              text: 'There is no translation entry for unsolicited inbound traffic',
            },
            {
              id: 'firewall',
              text: 'PAT includes a full firewall',
              feedback: 'PAT has no rules at all; the effect comes from how the table works.',
            },
          ],
        },
        hints: [
          'Translations are created by traffic going out.',
          'What does the router find in its table for a new inbound connection?',
          'A static entry (port forwarding) changes this.',
        ],
        explanation:
          'Dynamic entries only exist after an inside host starts a flow. A new inbound connection matches nothing and is dropped — unless a static entry (port forwarding) exposes an inside host on purpose.',
      },
    ],
  },
  {
    id: 'w5-web',
    worldId: 'w5',
    title: 'HTTP and TLS',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w5-web-r1',
        conceptId: 'w5-web',
        prompt: 'An HTTP response starts with “HTTP/1.1 404 Not Found”. What does that mean?',
        answer: {
          type: 'choice',
          correct: 'missing',
          options: [
            { id: 'missing', text: 'The server works but has no page at that path' },
            {
              id: 'down',
              text: 'The server is down',
              feedback: 'A down server sends no response at all.',
            },
            {
              id: 'denied',
              text: 'You are not allowed to see the page',
              feedback: 'That is 403 Forbidden (or 401).',
            },
          ],
        },
        hints: [
          '4xx codes mean the client asked for something wrong.',
          'The server did answer.',
          'The number is famous on error pages.',
        ],
        explanation:
          '2xx success, 3xx redirect, 4xx client error, 5xx server error. 404 means the server is fine but nothing exists at that path.',
      },
      {
        kind: 'question',
        id: 'w5-web-r2',
        conceptId: 'w5-web',
        prompt: 'What does TLS add to HTTP?',
        answer: {
          type: 'choice',
          correct: 'secure',
          options: [
            { id: 'secure', text: 'Encryption, integrity, and proof of the server’s identity' },
            {
              id: 'speed',
              text: 'Faster page loads',
              feedback: 'TLS adds a handshake; speed is not its purpose.',
            },
            {
              id: 'reliable',
              text: 'Reliable delivery',
              feedback: 'TCP already provides reliability underneath.',
            },
          ],
        },
        hints: [
          'HTTPS is HTTP inside TLS.',
          'Plain HTTP can be read and changed by anyone on the path.',
          'The server presents a certificate.',
        ],
        explanation:
          'TLS encrypts the conversation, detects tampering, and authenticates the server with a certificate signed by a trusted authority.',
      },
    ],
  },
];

export const W5_MISSIONS: readonly Mission[] = [
  {
    id: 'w5-m1-dhcp',
    worldId: 'w5',
    title: 'DHCP: Addresses on Demand',
    summary: 'Fix a DHCP pool so new PCs get a working address automatically.',
    minutes: 20,
    goals: [
      'You will be able to name the four DHCP messages: Discover, Offer, Request, Acknowledge.',
      'You will be able to get an address with `dhclient` and see who holds which address with `show ip dhcp binding`.',
      'You will be able to check that a DHCP pool matches the subnet it serves.',
    ],
    steps: [
      {
        kind: 'predict',
        id: 'predict-no-offer',
        conceptId: 'w5-dhcp',
        prompt:
          'A router’s interface is 192.168.5.1/24, but its only DHCP pool is for 192.168.50.0/24. A PC on that interface asks for an address. What happens?',
        options: [
          { id: 'fifty', text: 'It gets an address in 192.168.50.0/24' },
          { id: 'none', text: 'It gets no offer at all' },
          { id: 'five', text: 'It gets an address in 192.168.5.0/24 anyway' },
        ],
        correct: 'none',
        reveal:
          'The server picks the pool that matches the subnet the request arrived on. No pool covers 192.168.5.0/24, so the request goes unanswered and the client gives up after a few tries.',
      },
      {
        kind: 'explain',
        id: 'explain-dhcp',
        conceptId: 'w5-dhcp',
        title: 'How a PC gets its address',
        cards: [
          {
            text: 'Why this matters: when you check in at a hotel, reception gives you a room key and a map. You do not pick a room yourself. Your laptop does the same when it joins Wi-Fi: it asks the network for its settings and gets them in a second. That service is **[[DHCP|dhcp]]**. When it breaks, new laptops cannot get online at all.',
          },
          {
            text: 'To use a network, every device needs four settings: an **IP address**, a **subnet mask**, a **[[default gateway]]** and a **DNS server**. Typing them into every PC by hand is slow, and one typo breaks a machine. **DHCP** (Dynamic Host Configuration Protocol) hands all four out automatically.',
            widget: {
              kind: 'table',
              title: 'The four settings DHCP hands out',
              columns: ['Setting', 'Example'],
              rows: [
                {
                  cells: ['IP address', '192.168.5.20'],
                  text: 'Who this PC is on the network. It must be unique on the subnet.',
                },
                {
                  cells: ['Subnet mask', '255.255.255.0'],
                  text: 'Which addresses are on the same subnet, so the PC can reach them directly.',
                },
                {
                  cells: ['Default gateway', '192.168.5.1'],
                  text: 'Where to send everything that is not on the local subnet: the router.',
                },
                {
                  cells: ['DNS server', '192.168.5.53'],
                  text: 'Who to ask when a name like `intranet.corp` must become an address.',
                },
              ],
            },
          },
          {
            text: 'A brand-new PC has no address and does not know where the DHCP server is, so it **broadcasts**. The conversation always has four messages: **Discover, Offer, Request, Acknowledge**, often remembered as **DORA**.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc1', 'sw1', 'r1'],
              hops: [
                {
                  at: 0,
                  label: 'Discover (broadcast)',
                  text: 'pc1 sends from `0.0.0.0` to `255.255.255.255`: "Is there a DHCP server?" It has no address yet, so it uses the all-zeros source.',
                },
                {
                  at: 1,
                  label: 'Flooded',
                  text: 'A broadcast leaves every port of the switch, so every device on the LAN hears it, including the router R1.',
                },
                {
                  at: 2,
                  label: 'Offer',
                  text: 'R1 is the DHCP server. It picks a free address from its pool, for example `192.168.5.20`, and offers it with the mask, gateway and DNS server.',
                },
                {
                  at: 0,
                  label: 'Request (broadcast)',
                  text: 'pc1 broadcasts "I will take 192.168.5.20 from R1". Broadcasting tells any other server that offered something that it was not chosen.',
                },
                {
                  at: 2,
                  label: 'Acknowledge',
                  text: 'R1 confirms and writes down the **lease**: this address belongs to pc1 for a set time.',
                },
                {
                  at: 0,
                  label: 'Configured',
                  text: 'pc1 applies all four settings. On Linux the DHCP client is `dhclient`, and it prints each of these messages as it goes.',
                },
              ],
            },
            check: {
              prompt:
                'Why does the new PC broadcast its Discover instead of sending it straight to the server?',
              options: [
                {
                  id: 'unknown',
                  text: "It does not know the server's address yet, and has no address of its own",
                },
                {
                  id: 'faster',
                  text: 'Broadcasts are faster than normal packets',
                  feedback:
                    'Speed is not the reason. Think about what the new PC knows at that moment.',
                },
                {
                  id: 'everyone',
                  text: 'So that every PC on the LAN can offer it an address',
                  feedback: 'Ordinary PCs ignore a Discover. Only DHCP servers answer it.',
                },
              ],
              correct: 'unknown',
              why: 'Before DHCP finishes, the PC knows nothing about the network: no address, no gateway, no server. A broadcast reaches whoever is listening on the LAN.',
            },
          },
          {
            text: 'The address is a **[[lease]]**, not a gift: it expires after a set time unless the client renews it. That lets the server reuse the addresses of laptops that have left. On the router, `show ip dhcp binding` lists which client holds which address right now.',
          },
          {
            text: 'Now watch it for real. pc1 has just been plugged in and has no address. Router R1 is the DHCP server. Watch the four messages travel, then see what each side remembers.',
            widget: {
              kind: 'scenario',
              title: 'A new PC asks for an address',
              scenario: {
                seed: 541,
                devices: [
                  { kind: 'switch', id: 'sw1', name: 'SW1' },
                  { kind: 'host', id: 'pc1' },
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: { 'Gi0/0': { ip: '10.50.0.1/24' } },
                    config: [
                      'ip dhcp excluded-address 10.50.0.1 10.50.0.9',
                      'ip dhcp pool OFFICE',
                      'network 10.50.0.0 255.255.255.0',
                      'default-router 10.50.0.1',
                      'dns-server 10.50.0.53',
                      'exit',
                    ],
                  },
                ],
                links: [
                  { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
                  { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
                ],
              },
              beats: [
                {
                  device: 'pc1',
                  command: 'ip addr',
                  caption:
                    'pc1 has a MAC address (`link/ether`) but no `inet` line: no IP address yet. It cannot talk to anyone by IP.',
                },
                {
                  device: 'pc1',
                  command: 'dhclient',
                  caption:
                    'Four messages: **DISCOVER** (broadcast), **OFFER** of `10.50.0.10`, **REQUEST** (broadcast again), **ACK**. pc1 also learns its gateway `10.50.0.1` and its DNS server `10.50.0.53`. Addresses `.1` to `.9` are excluded, so `.10` is the first one handed out.',
                },
                {
                  device: 'r1',
                  command: 'show ip dhcp binding',
                  caption:
                    'The router wrote the lease down: address `10.50.0.10`, given to pc1’s MAC address, from pool OFFICE.',
                },
                {
                  device: 'pc1',
                  command: 'ip route',
                  caption:
                    'The `default via 10.50.0.1` line came from DHCP too. pc1 now knows where to send traffic for other networks.',
                },
              ],
            },
          },
          {
            text: '**Recap.** A new PC broadcasts because it knows nothing yet. Discover, Offer, Request, Acknowledge: after that it has an address, a mask, a gateway and a DNS server. The address is a lease, and `show ip dhcp binding` on the router shows who has which one.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-dhcp',
        conceptId: 'w5-dhcp',
        title: 'Try it: get an address by DHCP',
        objective:
          'Look at the pool on the router, let two PCs get their settings by DHCP, then check the leases.',
        scenario: {
          seed: 542,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW1' },
            { kind: 'host', id: 'pc1' },
            { kind: 'host', id: 'pc2' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.51.0.1/24' } },
              config: [
                'ip dhcp excluded-address 10.51.0.1 10.51.0.9',
                'ip dhcp pool OFFICE',
                'network 10.51.0.0 255.255.255.0',
                'default-router 10.51.0.1',
                'dns-server 10.51.0.53',
                'exit',
              ],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
          ],
        },
        consoles: ['pc1', 'pc2', 'r1'],
        tasks: [
          {
            device: 'pc1',
            command: 'ip addr',
            why: 'First, see what a brand-new PC has. Does it have an IP address?',
            explain:
              'Only a MAC address (`link/ether`). There is no `inet` line, so pc1 has no IP address yet.',
            accept: ['ip a', 'ip address', 'ip addr show'],
          },
          {
            device: 'r1',
            command: 'show ip dhcp pool',
            why: 'What will the router hand out? Read its pool.',
            explain:
              'Pool OFFICE serves `10.51.0.0/24`, the same subnet as R1’s interface. It gives clients the gateway `10.51.0.1` and the DNS server `10.51.0.53`. No addresses are leased yet.',
            accept: ['sh ip dhcp pool'],
          },
          {
            device: 'pc1',
            command: 'dhclient',
            why: 'Ask for an address. Watch for the four DORA messages.',
            explain:
              'DISCOVER, OFFER, REQUEST, ACK. pc1 is bound to `10.51.0.10/24`, with gateway `10.51.0.1` and nameserver `10.51.0.53`.',
          },
          {
            device: 'pc2',
            command: 'dhclient',
            why: 'A second PC asks too. Will it get the same address?',
            explain:
              'No: pc2 gets `10.51.0.11`. The server never hands out an address that is already leased.',
          },
          {
            device: 'r1',
            command: 'show ip dhcp binding',
            why: 'Back on the router: who holds which address now?',
            explain:
              'Two leases, one per MAC address. This is the first place to look when you need to find which PC has an address.',
            accept: ['sh ip dhcp binding', 'sh ip dhcp bind'],
          },
        ],
      },
      {
        kind: 'explain',
        id: 'explain-dhcp-pool',
        conceptId: 'w5-dhcp',
        title: 'Inside a DHCP pool',
        cards: [
          {
            text: 'On a Cisco router, a **pool** describes what to hand out. `ip dhcp pool <name>` enters it, and the prompt changes to `dhcp-config`. Open each line of this example pool to see what clients receive.',
            widget: {
              kind: 'table',
              title: 'An example pool for 10.1.1.0/24',
              columns: ['Command', 'Example'],
              rows: [
                {
                  cells: ['network <ip> <mask>', 'network 10.1.1.0 255.255.255.0'],
                  text: 'Addresses from this subnet. It also decides which requests the pool answers: those arriving on an interface in this subnet.',
                },
                {
                  cells: ['default-router <ip>', 'default-router 10.1.1.1'],
                  text: 'Their default gateway. Without it they can only talk to their own subnet.',
                },
                {
                  cells: ['dns-server <ip>', 'dns-server 10.1.1.53'],
                  text: 'The server that turns names into addresses.',
                },
                {
                  cells: [
                    'ip dhcp excluded-address',
                    'ip dhcp excluded-address 10.1.1.1 10.1.1.19',
                  ],
                  text: 'Nothing: these addresses are never leased, so routers, servers and printers can keep them. This line is typed in global configuration, not inside the pool.',
                },
              ],
            },
          },
          {
            text: "The router picks a pool by matching the **subnet the request arrived on**. If the interface is `10.1.1.1/24`, the pool's `network` line must describe that same /24. Start from /16 and slide to /24 to see the subnet that matches the interface.",
            widget: {
              kind: 'subnet',
              address: '10.1.1.1',
              prefix: 16,
              target: 24,
            },
            check: {
              prompt: 'How many addresses can a /24 pool lease, before any exclusions?',
              options: [
                {
                  id: '254',
                  text: '254',
                },
                {
                  id: '256',
                  text: '256',
                  feedback: 'Two addresses in every subnet are reserved and never go to a host.',
                },
                {
                  id: '255',
                  text: '255',
                  feedback:
                    'Count again how many addresses cannot go to a host: there is more than one.',
                },
              ],
              correct: '254',
              why: 'A /24 has 2^8 = 256 addresses. The first is the network address and the last is the broadcast address, which leaves 254 for hosts.',
            },
          },
          {
            text: '**Your mission.** The branch router R1 is the DHCP server for `192.168.5.0/24`, but a new PC comes up without a working address. Inspect the pool with `show ip dhcp pool` and `show running-config`, fix what does not match, then run `dhclient` on pc1 to get a fresh lease.',
          },
        ],
      },
      {
        kind: 'lab',
        id: 'lab-dhcp',
        conceptId: 'w5-dhcp',
        title: 'Repair the pool',
        objective:
          'Make pc1 get an address in 192.168.5.0/24 by DHCP, with R1 as its default gateway.',
        scenario: {
          seed: 51,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '192.168.5.1/24' } },
              config: [
                'ip dhcp excluded-address 192.168.5.1 192.168.5.19',
                'ip dhcp pool LAN',
                'network 192.168.50.0 255.255.255.0',
                'exit',
              ],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
          ],
        },
        consoles: ['pc1', 'r1'],
        checks: [
          {
            type: 'dhcp-leased',
            host: 'pc1',
            subnet: '192.168.5.0/24',
            description: 'pc1 leased an address in 192.168.5.0/24',
          },
          {
            type: 'host-gateway',
            host: 'pc1',
            gateway: '192.168.5.1',
            description: 'pc1 learned R1 as its default gateway',
          },
          {
            type: 'reach',
            from: 'pc1',
            to: '192.168.5.1',
            description: 'pc1 can reach R1',
          },
        ],
        hints: [
          'Try the DHCP client on pc1 first, then look at `show ip dhcp pool` on R1. Which network does the pool serve, and which gateway does it hand out?',
          'The pool’s network has a typo, and the pool gives clients no gateway at all. Both are set inside the pool.',
          'Enter the existing pool, set its network to 192.168.5.0 with a /24 mask and its gateway to R1’s address. Then ask for an address again on pc1.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'ip dhcp pool LAN' },
          { device: 'r1', command: 'network 192.168.5.0 255.255.255.0' },
          { device: 'r1', command: 'default-router 192.168.5.1' },
          { device: 'pc1', command: 'dhclient' },
        ],
        difficulty: 'easy',
        tags: ['dhcp'],
        minutes: 10,
        story:
          'Ticket #501: New laptops on the 192.168.5.0/24 LAN either get no address or can’t leave the subnet. R1 is the DHCP server for this floor.',
        writeup:
          'R1’s DHCP pool LAN described the wrong network and gave no gateway, so clients either got no offer or got an address with no way out. `show ip dhcp pool` shows the settings. In pool mode, `network 192.168.5.0 255.255.255.0` and `default-router 192.168.5.1` fix it, then the laptop renews with `dhclient`. Lesson: a DHCP pool must match the interface it serves and hand out every setting clients need.',
      },
      {
        kind: 'question',
        id: 'q-first-address',
        conceptId: 'w5-dhcp',
        prompt:
          'The pool excludes 192.168.5.1–192.168.5.19. Which address did pc1 receive? (just the last octet)',
        answer: {
          type: 'number',
          value: 20,
          misconceptions: [
            { match: ['2'], feedback: 'Some addresses are excluded from the pool.' },
            { match: ['1'], feedback: 'That is the router’s own address, and it is excluded.' },
          ],
        },
        hints: [
          'The server hands out the lowest free address.',
          'Excluded addresses are never handed out.',
          'What is the first address after the excluded range?',
        ],
        explanation:
          'The server gives the lowest address that is not excluded or in use: 192.168.5.20. Exclusions keep DHCP away from addresses that are set by hand (routers, servers, printers).',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain how pc1 got its address, and what was wrong with the pool.',
        rubric: [
          {
            idea: 'Discover, Offer, Request, Acknowledge',
            keywords: ['discover', 'offer', 'request', 'ack', 'dora'],
          },
          {
            idea: 'The pool’s network did not match the interface subnet',
            keywords: ['192.168.50', 'network', 'typo', 'wrong subnet'],
          },
          {
            idea: 'The pool gave no default gateway',
            keywords: ['default-router', 'gateway'],
          },
        ],
        modelAnswer:
          'pc1 broadcast a Discover; R1 had no pool for 192.168.5.0/24 because the network was typed as 192.168.50.0, so nobody offered an address. I set the pool’s network to 192.168.5.0/24 and added default-router 192.168.5.1. Now the Discover gets an Offer of 192.168.5.20, pc1 Requests it and R1 Acknowledges with the mask and gateway.',
      },
    ],
  },
  {
    id: 'w5-m2-dns',
    worldId: 'w5',
    title: 'DNS: Names to Numbers',
    summary: 'The intranet works by IP but not by name. Fix what DHCP tells the clients.',
    minutes: 20,
    goals: [
      'You will be able to explain how DNS turns a name into an IP address.',
      'You will be able to read `nslookup` output and tell a timeout from NXDOMAIN.',
      'You will be able to check which DNS server a PC uses with `resolvectl status`.',
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-resolver',
        conceptId: 'w5-dns',
        title: 'Point the server at DNS',
        objective:
          'The backup server bk1 must resolve nas.corp to the storage box at 10.5.20.40, using the company DNS server dns1.',
        scenario: {
          seed: 518,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-SERVERS' },
            { kind: 'host', id: 'bk1', name: 'backup', ip: '10.5.20.30/24', dns: '10.5.20.35' },
            {
              kind: 'host',
              id: 'dns1',
              ip: '10.5.20.53/24',
              services: [{ kind: 'dns', records: { 'nas.corp': '10.5.20.40' } }],
            },
            {
              kind: 'host',
              id: 'nas',
              ip: '10.5.20.40/24',
              services: [{ kind: 'tcp', port: 445, name: 'smb' }],
            },
          ],
          links: [
            { a: 'bk1:eth0', b: 'sw1:Fa0/1' },
            { a: 'dns1:eth0', b: 'sw1:Fa0/2' },
            { a: 'nas:eth0', b: 'sw1:Fa0/3' },
          ],
        },
        consoles: ['bk1', 'dns1'],
        checks: [
          {
            type: 'dns-resolves',
            host: 'bk1',
            name: 'nas.corp',
            ip: '10.5.20.40',
            description: 'bk1 resolves nas.corp',
          },
          {
            type: 'tcp-port',
            from: 'bk1',
            to: '10.5.20.40',
            port: 445,
            expect: 'open',
            description: 'bk1 reaches the file share on the NAS',
          },
        ],
        hints: [
          'The NAS answers on its address, so the network is fine. What does bk1 use to turn a name into an address, and who does it ask?',
          'bk1 asks a DNS server that is not there anymore. Find the address of the real DNS server: you have a console on it.',
          'Set bk1’s DNS server for eth0 to dns1’s address, 10.5.20.53, then look the name up again.',
        ],
        solution: [{ device: 'bk1', command: 'resolvectl dns eth0 10.5.20.53' }],
        difficulty: 'easy',
        tags: ['dns', 'troubleshooting'],
        minutes: 8,
        story:
          'Ticket #518: the nightly backup job fails with “could not resolve nas.corp”. The backup server bk1 was set up by hand last week from an old install template. The NAS itself is fine, and other servers resolve the name without trouble.',
        start:
          'On bk1, look up nas.corp and read the error. Then check which DNS server bk1 is configured to ask.',
        writeup:
          'bk1 was built from an old template that pointed it at 10.5.20.35, a DNS server that was retired long ago, so every lookup timed out. Machines that get their settings by DHCP were fine; a hand-configured server keeps whatever it was given. Setting the resolver to dns1 (10.5.20.53) with `resolvectl dns eth0 10.5.20.53` fixed it. Lesson: when names fail but addresses work, check which server the host asks before blaming DNS itself, and keep static servers out of old templates.',
      },
    ],
    steps: [
      {
        kind: 'predict',
        id: 'predict-dns-fail',
        conceptId: 'w5-dns',
        prompt:
          'A PC’s DNS server setting points at an address where no machine exists. What does `nslookup intranet.corp` report?',
        options: [
          { id: 'nx', text: 'NXDOMAIN: the name does not exist' },
          { id: 'timeout', text: 'A timeout: no server could be reached' },
          { id: 'other', text: 'The address of some other server' },
        ],
        correct: 'timeout',
        reveal:
          'Nobody receives the question, so nobody answers. NXDOMAIN would be a real answer from a working server that does not know the name.',
      },
      {
        kind: 'explain',
        id: 'explain-dns',
        conceptId: 'w5-dns',
        title: 'Names into addresses',
        cards: [
          {
            text: 'Why this matters: you call a friend by tapping their name, not by typing their number. Your phone looks the number up for you. Computers do the same with websites. If that look-up breaks, everybody says “the internet is down”, even though every cable and router works fine.',
          },
          {
            text: 'People remember names like `intranet.corp`; networks deliver packets to IP addresses. **[[DNS|dns]]** (Domain Name System) is the phone book that turns one into the other. Before almost every connection, your PC quietly asks a **DNS server** first.',
          },
          {
            text: 'Opening `http://intranet.corp/` is really two conversations: first a DNS **query**, then the web request to the address DNS returned. Step through it.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc1', 'dns1', 'web'],
              hops: [
                {
                  at: 0,
                  label: 'Query',
                  text: 'pc1 asks its configured DNS server: "What is the **[[A record|a record]]** (IPv4 address) of intranet.corp?" A normal query is a single small UDP packet.',
                },
                {
                  at: 1,
                  label: 'Answer',
                  text: 'dns1 looks the name up in its records and replies: intranet.corp is `192.168.6.80`.',
                },
                {
                  at: 0,
                  label: 'Cached',
                  text: 'pc1 keeps the answer for a while (its TTL, time to live), so the next visit does not need to ask again.',
                },
                {
                  at: 2,
                  label: 'Web request',
                  text: 'Only now does pc1 connect to `192.168.6.80` and ask for the page.',
                },
              ],
            },
            check: {
              prompt:
                'The web server answers pings by its IP address, but the browser says the name cannot be found. Which step failed?',
              options: [
                {
                  id: 'dns',
                  text: 'The DNS lookup',
                },
                {
                  id: 'http',
                  text: 'The web request',
                  feedback:
                    'The browser never got that far: it did not know which address to connect to.',
                },
                {
                  id: 'route',
                  text: 'Routing to the server',
                  feedback: 'Pinging the server by address works, so the path to it is fine.',
                },
              ],
              correct: 'dns',
              why: '"Name not found" means the name was never turned into an address. A ping by IP proves the network path; the lookup is what broke.',
            },
          },
          {
            text: 'DNS stores different **record types**, each answering a different question. Add the rows one by one.',
            widget: {
              kind: 'table',
              title: 'Common DNS record types',
              columns: ['Type', 'Example'],
              rows: [
                {
                  cells: ['A', 'intranet.corp -> 192.168.6.80'],
                  text: 'The IPv4 address for a name. This is what browsers usually ask for.',
                },
                {
                  cells: ['AAAA', 'www.example -> 2001:db8::80'],
                  text: 'The IPv6 address for a name.',
                },
                {
                  cells: ['CNAME', 'www.corp -> intranet.corp'],
                  text: 'An alias: "look up this other name instead".',
                },
                {
                  cells: ['MX', 'corp -> mail.corp'],
                  text: 'Which server accepts e-mail for the domain.',
                },
              ],
            },
          },
          {
            text: 'How does a PC know which DNS server to ask? Usually **DHCP** tells it, together with its address and gateway: that is the `dns-server` line of the pool. If the pool leaves it out, or points at the wrong address, every name lookup fails even though the network itself works.',
            check: {
              prompt:
                'A DHCP pool has no `dns-server` line. What still works on a PC that took a lease from it?',
              options: [
                {
                  id: 'ip',
                  text: 'Reaching servers by IP address',
                },
                {
                  id: 'names',
                  text: 'Opening sites by name',
                  feedback: 'Names need a DNS server, and this PC was never told about one.',
                },
                {
                  id: 'nothing',
                  text: 'Nothing: the PC has no address',
                  feedback:
                    'The pool still hands out an address, mask and gateway. Only one setting is missing.',
                },
              ],
              correct: 'ip',
              why: 'The PC has a valid address and gateway, so traffic to IP addresses works. It simply has nobody to ask about names.',
            },
          },
          {
            text: '`nslookup <name>` asks the DNS server directly and shows **which server answered** and **what it said**. A timeout means no server replied at all: a wrong or missing server address. "Can\'t find" ([[NXDOMAIN|nxdomain]]) means a server did answer but does not know that name.',
          },
          {
            text: 'Watch a look-up happen. pc1 knows its DNS server, dns1. It looks up a name that exists, opens the page by name, then looks up a name that does not exist.',
            widget: {
              kind: 'scenario',
              title: 'From a name to a page',
              scenario: {
                seed: 551,
                devices: [
                  { kind: 'switch', id: 'sw1', name: 'SW1' },
                  { kind: 'host', id: 'pc1', ip: '10.52.0.10/24', dns: '10.52.0.53' },
                  {
                    kind: 'host',
                    id: 'dns1',
                    ip: '10.52.0.53/24',
                    services: [{ kind: 'dns', records: { 'intranet.corp': '10.52.0.80' } }],
                  },
                  {
                    kind: 'host',
                    id: 'web',
                    ip: '10.52.0.80/24',
                    services: [{ kind: 'http', body: '<h1>Intranet</h1>' }],
                  },
                ],
                links: [
                  { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
                  { a: 'dns1:eth0', b: 'sw1:Fa0/2' },
                  { a: 'web:eth0', b: 'sw1:Fa0/3' },
                ],
              },
              beats: [
                {
                  device: 'pc1',
                  command: 'nslookup intranet.corp',
                  caption:
                    'One small question to dns1 on port 53, one small answer back. `Server:` shows who answered; `Address: 10.52.0.80` is the answer.',
                },
                {
                  device: 'pc1',
                  command: 'curl http://intranet.corp/',
                  caption:
                    'Two conversations: first the DNS question to dns1, then the TCP connection and web request to `10.52.0.80`. The web server never sees the name look-up.',
                },
                {
                  device: 'pc1',
                  command: 'nslookup wiki.corp',
                  caption:
                    'dns1 answers, but with **NXDOMAIN**: it has no record for that name. A server replied, so the DNS setting itself is fine.',
                },
              ],
            },
          },
          {
            text: "**Your mission.** Staff say the intranet is down, but the web server `192.168.6.80` answers pings. The DNS server is dns1 (`192.168.6.53`), and it knows intranet.corp. Clients get their DNS setting from R1's DHCP pool. Find where the lookup breaks and fix it so the settings still arrive by DHCP.",
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-dns',
        conceptId: 'w5-dns',
        title: 'Try it: when names stop working',
        objective:
          'pc1 can reach the web server by address but not by name. Find out why with `nslookup` and `resolvectl`, and point pc1 at the right DNS server.',
        scenario: {
          seed: 552,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW1' },
            { kind: 'host', id: 'pc1', ip: '10.53.0.10/24', dns: '10.53.0.35' },
            {
              kind: 'host',
              id: 'dns1',
              ip: '10.53.0.53/24',
              services: [{ kind: 'dns', records: { 'intranet.corp': '10.53.0.80' } }],
            },
            {
              kind: 'host',
              id: 'web',
              ip: '10.53.0.80/24',
              services: [{ kind: 'http', body: '<h1>Intranet</h1>' }],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'dns1:eth0', b: 'sw1:Fa0/2' },
            { a: 'web:eth0', b: 'sw1:Fa0/3' },
          ],
        },
        consoles: ['pc1'],
        tasks: [
          {
            device: 'pc1',
            command: 'curl http://10.53.0.80/',
            why: 'Start with the address. Does the web server answer at all?',
            explain:
              'The page arrives. The network and the web server both work, so the problem is not there.',
          },
          {
            device: 'pc1',
            command: 'nslookup intranet.corp',
            why: 'Now the name. Can pc1 turn it into an address?',
            explain:
              '“connection timed out; no servers could be reached”. Nobody answered at all. That is not NXDOMAIN: no server even heard the question.',
          },
          {
            device: 'pc1',
            command: 'resolvectl status',
            why: 'Which DNS server is pc1 asking?',
            explain:
              '`10.53.0.35`. But dns1 is `10.53.0.53`: two digits are swapped, and no machine lives at `.35`.',
            accept: ['resolvectl'],
          },
          {
            device: 'pc1',
            command: 'resolvectl dns eth0 10.53.0.53',
            why: 'Point pc1 at the real DNS server, by hand for now.',
            explain:
              'No output means it worked. In an office, this setting normally arrives by DHCP, so the real fix belongs in the DHCP pool.',
          },
          {
            device: 'pc1',
            command: 'nslookup intranet.corp',
            why: 'Ask again.',
            explain: 'dns1 answers: intranet.corp is `10.53.0.80`.',
          },
          {
            device: 'pc1',
            command: 'curl http://intranet.corp/',
            why: 'Finally, open the page by name, like a browser would.',
            explain: 'The name resolves and the page loads. Names work again.',
          },
        ],
      },
      {
        kind: 'lab',
        id: 'lab-dns',
        conceptId: 'w5-dns',
        title: 'Find the name server',
        objective:
          'Make pc1 able to resolve intranet.corp and load the intranet page, with its settings coming from DHCP.',
        scenario: {
          seed: 52,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1' },
            {
              kind: 'host',
              id: 'dns1',
              ip: '192.168.6.53/24',
              gateway: '192.168.6.1',
              services: [{ kind: 'dns', records: { 'intranet.corp': '192.168.6.80' } }],
            },
            {
              kind: 'host',
              id: 'web',
              ip: '192.168.6.80/24',
              gateway: '192.168.6.1',
              services: [{ kind: 'http', body: '<h1>Intranet</h1>' }],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '192.168.6.1/24' } },
              config: [
                'ip dhcp excluded-address 192.168.6.1 192.168.6.99',
                'ip dhcp pool LAN',
                'network 192.168.6.0 255.255.255.0',
                'default-router 192.168.6.1',
                'dns-server 192.168.6.35',
                'exit',
              ],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'dns1:eth0', b: 'sw1:Fa0/2' },
            { a: 'web:eth0', b: 'sw1:Fa0/3' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
          ],
        },
        consoles: ['pc1', 'dns1', 'r1'],
        checks: [
          {
            type: 'dhcp-leased',
            host: 'pc1',
            subnet: '192.168.6.0/24',
            description: 'pc1 got its settings by DHCP',
          },
          {
            type: 'dns-resolves',
            host: 'pc1',
            name: 'intranet.corp',
            ip: '192.168.6.80',
            description: 'pc1 resolves intranet.corp',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '192.168.6.80',
            contains: 'Intranet',
            description: 'pc1 loads the intranet page',
          },
        ],
        hints: [
          'Get pc1 an address first and read the “nameserver” line it prints. Then try `nslookup intranet.corp`. Is the server it asks really dns1?',
          'R1’s pool hands out the wrong DNS server address (two digits swapped). Fix it in the pool; pc1 only learns the new value when it asks DHCP again.',
          'Inside R1’s existing pool, set the DNS server to dns1’s address. Then renew the lease on pc1.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'ip dhcp pool LAN' },
          { device: 'r1', command: 'dns-server 192.168.6.53' },
          { device: 'pc1', command: 'dhclient' },
        ],
        difficulty: 'easy',
        tags: ['dns', 'dhcp'],
        minutes: 10,
        story:
          'Ticket #512: Users can ping the intranet server by IP, but the browser says “could not resolve intranet.corp”. Their network settings come from DHCP.',
        writeup:
          'The DHCP pool handed out the wrong DNS server, so every client asked a server that didn’t exist. `resolvectl status` and a failing `nslookup intranet.corp` show it. Setting `dns-server 192.168.6.53` in the pool and renewing with `dhclient` gives clients the real resolver. Lesson: when IP works but names don’t, check which DNS server the client is actually using and where that setting came from.',
      },
      {
        kind: 'question',
        id: 'q-dns-port',
        conceptId: 'w5-dns',
        prompt: 'Which UDP port must be open between clients and the DNS server?',
        answer: {
          type: 'number',
          value: 53,
          misconceptions: [
            { match: ['80'], feedback: 'That is HTTP, which comes after the lookup.' },
          ],
        },
        hints: [
          'It is a well-known port from World 4.',
          'The service is called “domain” in port lists.',
          'It is between 50 and 60.',
        ],
        explanation:
          'DNS listens on port 53 (UDP for ordinary queries, TCP for large answers and zone transfers). A firewall that blocks it breaks every name lookup while IP addresses still work.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain why the intranet “was down” for staff although the web server was fine, and how you fixed it.',
        rubric: [
          {
            idea: 'Clients could not resolve the name because DHCP gave them the wrong DNS server',
            keywords: ['dns server', '192.168.6.35', 'wrong', 'nameserver'],
          },
          {
            idea: 'Ping by IP worked, so the network and web server were fine',
            keywords: ['ip', 'ping', 'web server'],
          },
          {
            idea: 'Fixed the pool and renewed the lease',
            keywords: ['192.168.6.53', 'renew', 'lease', 'again'],
          },
        ],
        modelAnswer:
          'The web server answered pings, so the network was fine; the problem was the name. R1’s DHCP pool handed out 192.168.6.35 as DNS server, where nothing exists, so every lookup timed out. I changed the pool’s dns-server to 192.168.6.53 (dns1) and renewed pc1’s lease. Now intranet.corp resolves to 192.168.6.80 and the page loads.',
      },
    ],
  },
  {
    id: 'w5-m3-nat',
    worldId: 'w5',
    title: 'NAT and PAT',
    summary:
      'Share one public address with a whole office — once the router knows which side is which.',
    minutes: 25,
    goals: [
      'You will be able to explain why private addresses need translation to reach the internet.',
      'You will be able to read a PAT translation table with `show ip nat translations`.',
      'You will be able to check the three pieces of PAT on a router: inside, outside and the access list.',
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-port-forward',
        conceptId: 'w5-nat',
        title: 'Publish the booking site',
        objective:
          'Customers on the internet must load the booking site at http://198.51.100.2/ (port 80). The server’s SSH must not be reachable from the internet, and the office must keep browsing.',
        scenario: {
          seed: 527,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-BISTRO' },
            { kind: 'host', id: 'pc1', ip: '192.168.50.10/24', gateway: '192.168.50.1' },
            {
              kind: 'host',
              id: 'web',
              name: 'booking',
              ip: '192.168.50.20/24',
              gateway: '192.168.50.1',
              services: [
                { kind: 'http', body: '<h1>Book a table</h1>' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'BISTRO-GW',
              interfaces: {
                'Gi0/0': { ip: '192.168.50.1/24' },
                'Gi0/1': { ip: '198.51.100.2/24' },
              },
              config: [
                'access-list 1 permit 192.168.50.0 0.0.0.255',
                'interface Gi0/0',
                'ip nat inside',
                'interface Gi0/1',
                'ip nat outside',
                'exit',
                'ip nat inside source list 1 interface Gi0/1 overload',
                'ip nat inside source static tcp 192.168.50.21 80 198.51.100.2 8080',
              ],
            },
            {
              kind: 'host',
              id: 'ext',
              name: 'customer',
              ip: '198.51.100.77/24',
              services: [{ kind: 'http', body: 'isp portal' }],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'web:eth0', b: 'sw1:Fa0/2' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'r1:Gi0/1', b: 'ext:eth0' },
          ],
        },
        consoles: ['ext', 'pc1', 'r1'],
        checks: [
          {
            type: 'http',
            from: 'ext',
            to: '198.51.100.2',
            contains: 'Book',
            description: 'customers load the booking site on port 80',
          },
          {
            type: 'tcp-port',
            from: 'ext',
            to: '198.51.100.2',
            port: 22,
            expect: 'closed',
            description: 'the internet cannot reach the server’s SSH',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '198.51.100.77',
            contains: 'isp',
            description: 'the office still browses the internet',
          },
          {
            type: 'nat-translates',
            routerId: 'r1',
            insideIp: '192.168.50.10',
            description: 'BISTRO-GW still translates the office',
          },
        ],
        hints: [
          'From the customer, try the site on port 80 and on 8080. Then read the NAT table on BISTRO-GW: which inside host and which ports does the static entry name?',
          'The port forward points at the wrong inside address and publishes the wrong outside port. A one-to-one static NAT (no ports) would “work” too, but it would also publish SSH and every other port of the server.',
          'Remove the existing static entry exactly as it is written, then add a static TCP entry from 192.168.50.20 port 80 to 198.51.100.2 port 80.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          {
            device: 'r1',
            command: 'no ip nat inside source static tcp 192.168.50.21 80 198.51.100.2 8080',
          },
          {
            device: 'r1',
            command: 'ip nat inside source static tcp 192.168.50.20 80 198.51.100.2 80',
          },
        ],
        difficulty: 'medium',
        tags: ['nat', 'troubleshooting', 'http'],
        minutes: 15,
        story:
          'Ticket #527: the bistro launched online bookings today. Their printed flyers say http://198.51.100.2/, but customers only get an error. The IT contractor set up “port forwarding” on the router before leaving for holiday.',
        start:
          'On the customer machine, try loading the site. Then compare what the flyer promises (address and port) with the NAT table on BISTRO-GW.',
        writeup:
          'The contractor’s static PAT entry forwarded outside port 8080 to 192.168.50.21, a host that does not exist, while the flyers promised port 80 and the site lives on .20. Replacing it with `ip nat inside source static tcp 192.168.50.20 80 198.51.100.2 80` publishes exactly one port of exactly one server; SSH stays unreachable because nothing forwards port 22. A one-to-one static NAT would also have “fixed” the site, but it would expose every port of the server. Lesson: a port forward is two addresses and two ports; check all four, and publish the smallest thing that works.',
      },
    ],
    steps: [
      {
        kind: 'predict',
        id: 'predict-nat-missing',
        conceptId: 'w5-nat',
        prompt: 'Without NAT, pc1 (192.168.5.10) sends a request to 203.0.113.80. What happens?',
        options: [
          { id: 'works', text: 'It works: private addresses are fine' },
          {
            id: 'lost-reply',
            text: 'The request arrives, but the reply to 192.168.5.10 is dropped',
          },
          { id: 'no-leave', text: 'R1 refuses to forward private addresses' },
        ],
        correct: 'lost-reply',
        reveal:
          'The request can travel out, but the server replies to 192.168.5.10. The ISP has no route for that private network, so the reply dies there. NAT fixes this by making the request come from R1’s outside address.',
      },
      {
        kind: 'explain',
        id: 'explain-private',
        conceptId: 'w5-nat',
        title: 'Private addresses',
        cards: [
          {
            text: 'Why this matters: an office has one phone number, but fifty people work there. Callers ring the one number, and the switchboard puts them through to the right desk. Your home router does the same with addresses: every device at home shares one public address. In this mission you set that up on a company router.',
          },
          {
            text: 'Some address blocks are **[[private|private address]]**: anyone may use them at home or in an office, so thousands of networks reuse the same numbers. The internet therefore cannot route traffic back to them, and an ISP drops packets whose return address is private.',
            check: {
              prompt: 'Which of these addresses is private?',
              options: [
                {
                  id: 'a',
                  text: '`172.20.1.5`',
                },
                {
                  id: 'b',
                  text: '`172.32.1.5`',
                  feedback: 'The private 172 block stops at 172.31. Check the second number.',
                },
                {
                  id: 'c',
                  text: '`8.8.8.8`',
                  feedback: 'This is a well-known public address, a public DNS resolver.',
                },
              ],
              correct: 'a',
              why: 'Private 172 addresses run from 172.16.0.0 to 172.31.255.255. 172.20.1.5 is inside that block; 172.32.1.5 is just outside it.',
            },
          },
          {
            text: 'There are three private blocks: `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`. The middle one is the odd one out. Slide the prefix to /12 to see how far the 172 block reaches.',
            widget: {
              kind: 'subnet',
              address: '172.16.0.0',
              prefix: 16,
              target: 12,
            },
          },
        ],
      },
      {
        kind: 'explain',
        id: 'explain-pat',
        conceptId: 'w5-nat',
        title: 'Address translation (PAT)',
        cards: [
          {
            text: 'With **[[PAT|pat]]** (Port Address Translation, also called NAT overload), the router rewrites the **source** of each outgoing packet to its own public address and a port. It writes the mapping in a table, so replies can find their way back. Follow one request from a home network.',
            widget: {
              kind: 'packet-walk',
              nodes: ['laptop', 'home-router', 'server'],
              hops: [
                {
                  at: 0,
                  label: 'Leaves the laptop',
                  text: 'Source `192.168.1.10:49152`, destination `203.0.113.80:80`. The source is private.',
                },
                {
                  at: 1,
                  label: 'Translated',
                  text: 'The router swaps the source for its public address, `198.51.100.7:1024`, and records `192.168.1.10:49152 <-> 198.51.100.7:1024`.',
                },
                {
                  at: 2,
                  label: 'Reaches the server',
                  text: 'The server sees a request from `198.51.100.7:1024`, an address it can route to, and replies there.',
                },
                {
                  at: 1,
                  label: 'Reply translated back',
                  text: 'The router looks up port 1024 in its table and rewrites the destination back to `192.168.1.10:49152`.',
                },
                {
                  at: 0,
                  label: 'Delivered',
                  text: 'The laptop gets its reply and never knows the translation happened.',
                },
              ],
            },
          },
          {
            text: '`show ip nat translations` shows the table. Each row is one conversation: the inside address and port, the public address and port it became, and who it is talking to.',
            widget: {
              kind: 'table',
              title: 'A PAT translation table',
              columns: ['Inside local', 'Inside global', 'Outside'],
              rows: [
                {
                  cells: ['192.168.1.10:49152', '198.51.100.7:1024', '203.0.113.80:80'],
                  text: "The laptop's web connection from the walk-through.",
                },
                {
                  cells: ['192.168.1.11:49152', '198.51.100.7:1025', '203.0.113.80:80'],
                  text: 'A second PC happens to use the same source port. The router gives it a different public port, so the replies cannot get mixed up.',
                },
                {
                  cells: ['192.168.1.10:49153', '198.51.100.7:1026', '203.0.113.25:443'],
                  text: 'Another connection from the first laptop gets its own entry. One public address serves everybody, told apart by port.',
                },
              ],
            },
          },
          {
            text: 'Watch two office PCs share one public address. Both load a page from a public web server through R1, which does PAT. Look at the source address of each packet before and after R1.',
            widget: {
              kind: 'scenario',
              title: 'Two PCs, one public address',
              scenario: {
                seed: 561,
                devices: [
                  { kind: 'switch', id: 'sw1', name: 'SW1' },
                  { kind: 'host', id: 'pc1', ip: '192.168.56.10/24', gateway: '192.168.56.1' },
                  { kind: 'host', id: 'pc2', ip: '192.168.56.11/24', gateway: '192.168.56.1' },
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: {
                      'Gi0/0': { ip: '192.168.56.1/24' },
                      'Gi0/1': { ip: '198.51.100.2/24' },
                    },
                    config: [
                      'access-list 1 permit 192.168.56.0 0.0.0.255',
                      'interface Gi0/0',
                      'ip nat inside',
                      'exit',
                      'interface Gi0/1',
                      'ip nat outside',
                      'exit',
                      'ip nat inside source list 1 interface Gi0/1 overload',
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'web',
                    ip: '198.51.100.80/24',
                    services: [{ kind: 'http', body: '<h1>Public site</h1>' }],
                  },
                ],
                links: [
                  { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
                  { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
                  { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
                  { a: 'r1:Gi0/1', b: 'web:eth0' },
                ],
              },
              beats: [
                {
                  device: 'pc1',
                  command: 'curl http://198.51.100.80/',
                  caption:
                    'pc1’s packets leave from `192.168.56.10`. After R1 they come from `198.51.100.2`, R1’s own public address. The reply goes back to R1, which hands it to pc1.',
                },
                {
                  device: 'pc2',
                  command: 'curl http://198.51.100.80/',
                  caption:
                    'pc2 also leaves as `198.51.100.2`. It picked the same source port as pc1, so R1 gives it a different public port to keep the two apart.',
                },
                {
                  device: 'r1',
                  command: 'show ip nat translations',
                  caption:
                    'One row per connection. **Inside local** is the real PC; **inside global** is the public address and port it became. Same public address, two different ports.',
                },
              ],
            },
          },
          {
            text: 'On IOS, PAT needs three pieces. Mark the LAN-facing interface `ip nat inside` and the ISP-facing one `ip nat outside`. Write a standard **[[access list]]** naming which inside sources to translate. Then enable it with `ip nat inside source list <n> interface <outside-if> overload`. If any piece is missing or wrong, packets leave untranslated and their replies never come back.',
            check: {
              prompt: 'Which piece decides *which* inside addresses get translated?',
              options: [
                {
                  id: 'acl',
                  text: 'The access list named by `list <n>`',
                },
                {
                  id: 'overload',
                  text: 'The `overload` keyword',
                  feedback:
                    'That keyword lets many hosts share one address by using ports. It does not choose who is translated.',
                },
                {
                  id: 'outside',
                  text: 'The `ip nat outside` interface',
                  feedback:
                    'Interface roles tell the router which direction is in and which is out, not which sources qualify.',
                },
              ],
              correct: 'acl',
              why: 'Only sources that the access list permits are translated. Anything else leaves with its private source, and its replies are lost.',
            },
          },
          {
            text: '**Your mission.** R1 connects the office `192.168.5.0/24` to the ISP over `100.64.0.0/30`, and a web server sits at `203.0.113.80` beyond the ISP. pc1 cannot load the page, and there is more than one problem. Check each of the three pieces with `show running-config`, `show access-lists` and `show ip nat translations`.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-pat',
        conceptId: 'w5-nat',
        title: 'Try it: read a working PAT set-up',
        objective:
          'Find the three pieces of PAT on a working router, then watch a translation appear when pc1 loads a page.',
        scenario: {
          seed: 562,
          devices: [
            { kind: 'host', id: 'pc1', ip: '192.168.57.10/24', gateway: '192.168.57.1' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: {
                'Gi0/0': { ip: '192.168.57.1/24' },
                'Gi0/1': { ip: '198.51.100.2/24' },
              },
              config: [
                'access-list 1 permit 192.168.57.0 0.0.0.255',
                'interface Gi0/0',
                'ip nat inside',
                'exit',
                'interface Gi0/1',
                'ip nat outside',
                'exit',
                'ip nat inside source list 1 interface Gi0/1 overload',
              ],
            },
            {
              kind: 'host',
              id: 'web',
              ip: '198.51.100.80/24',
              services: [{ kind: 'http', body: '<h1>Public site</h1>' }],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'r1:Gi0/0' },
            { a: 'r1:Gi0/1', b: 'web:eth0' },
          ],
        },
        consoles: ['pc1', 'r1', 'web'],
        tasks: [
          {
            device: 'r1',
            command: 'show running-config',
            why: 'Find the interface roles and the PAT rule in the configuration.',
            explain:
              'Gi0/0 (the office side) has `ip nat inside`, Gi0/1 (the public side) has `ip nat outside`, and the rule `ip nat inside source list 1 interface GigabitEthernet0/1 overload` ties them together.',
            accept: ['sh run', 'show run', 'sh running-config'],
          },
          {
            device: 'r1',
            command: 'show access-lists',
            why: 'The rule says `list 1`. Which inside addresses does access list 1 select?',
            explain:
              '`192.168.57.0` with wildcard `0.0.0.255`: the whole office subnet. pc1 at `192.168.57.10` is included.',
            accept: ['sh access-lists', 'sh access-list', 'show access-list'],
          },
          {
            device: 'r1',
            command: 'show ip nat translations',
            why: 'Before any traffic, is there anything in the table?',
            explain: 'Only the column headings. Entries are created by traffic going out.',
            accept: ['sh ip nat trans', 'sh ip nat translations', 'show ip nat trans'],
          },
          {
            device: 'pc1',
            command: 'curl http://198.51.100.80/',
            why: 'Now send some traffic out: load the public page.',
            explain: 'The page arrives, so the reply found its way back to a private address.',
          },
          {
            device: 'r1',
            command: 'show ip nat translations',
            why: 'Look at the table again.',
            explain:
              'One row: inside local `192.168.57.10:49152` became inside global `198.51.100.2:49152`, talking to `198.51.100.80:80`.',
            accept: ['sh ip nat trans', 'sh ip nat translations', 'show ip nat trans'],
          },
          {
            device: 'web',
            command: 'ip neigh',
            why: 'Which neighbour did the web server talk to?',
            explain:
              'Only R1’s public address, `198.51.100.2`. The server never saw pc1’s private address.',
            accept: ['ip n', 'ip neigh show', 'arp -n'],
          },
        ],
      },
      {
        kind: 'lab',
        id: 'lab-nat',
        conceptId: 'w5-nat',
        title: 'Translate the office',
        objective:
          'Make pc1 able to load the web page on 203.0.113.80, with its traffic translated by R1. There is more than one problem.',
        scenario: {
          seed: 53,
          devices: [
            { kind: 'host', id: 'pc1', ip: '192.168.5.10/24', gateway: '192.168.5.1' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '192.168.5.1/24' }, 'Gi0/1': { ip: '100.64.0.2/30' } },
              routes: [{ network: '0.0.0.0/0', via: '100.64.0.1' }],
              config: [
                'access-list 1 permit 192.168.50.0 0.0.0.255',
                'interface Gi0/0',
                'ip nat inside',
                'exit',
                'ip nat inside source list 1 interface Gi0/1 overload',
              ],
            },
            {
              kind: 'router',
              id: 'isp',
              name: 'ISP',
              interfaces: { 'Gi0/0': { ip: '100.64.0.1/30' }, 'Gi0/1': { ip: '203.0.113.1/24' } },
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
            { a: 'pc1:eth0', b: 'r1:Gi0/0' },
            { a: 'r1:Gi0/1', b: 'isp:Gi0/0' },
            { a: 'isp:Gi0/1', b: 'web:eth0' },
          ],
        },
        consoles: ['pc1', 'r1'],
        checks: [
          {
            type: 'http',
            from: 'pc1',
            to: '203.0.113.80',
            contains: 'Example',
            description: 'pc1 loads the page on 203.0.113.80',
          },
          {
            type: 'nat-translates',
            routerId: 'r1',
            insideIp: '192.168.5.10',
            description: 'R1 translates pc1’s traffic',
          },
        ],
        hints: [
          'Check the three parts of the NAT setup on R1: `show running-config` shows the interface roles and the PAT rule, `show access-lists` shows which sources are selected.',
          'One interface has no NAT role, and the access list selects a network that does not exist in this office.',
          'Mark the ISP-facing interface as the outside, and replace access list 1 so it permits 192.168.5.0 with wildcard 0.0.0.255.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'no access-list 1' },
          { device: 'r1', command: 'access-list 1 permit 192.168.5.0 0.0.0.255' },
          { device: 'r1', command: 'interface gi0/1' },
          { device: 'r1', command: 'ip nat outside' },
        ],
        difficulty: 'medium',
        tags: ['nat', 'acl'],
        minutes: 15,
        story:
          'Ticket #520: The office was moved behind a new edge router with address translation, and now no one can browse the web. There is more than one mistake in the config.',
        writeup:
          'Two faults: access list 1, which selects traffic for PAT, matched the wrong network, and the internet-facing interface wasn’t marked as NAT outside. `show ip nat translations` stays empty and `show running-config` shows both. The fix is `access-list 1 permit 192.168.5.0 0.0.0.255` and `ip nat outside` on Gi0/1. Lesson: PAT needs three things to agree: an inside interface, an outside interface, and an ACL that matches the real inside addresses.',
      },
      {
        kind: 'question',
        id: 'q-nat-table',
        missionOnly: true,
        conceptId: 'w5-nat',
        prompt:
          'Look at `show ip nat translations` on R1 after loading the page. Which address does the web server see as the source of pc1’s request?',
        answer: {
          type: 'text',
          accept: ['100.64.0.2'],
          misconceptions: [
            {
              match: ['192.168.5.10'],
              feedback: 'That is the inside local address. What did R1 change it to?',
            },
          ],
          placeholder: 'a.b.c.d',
        },
        hints: [
          'The “Inside global” column shows the address used on the outside.',
          'PAT uses the outside interface’s own address.',
          'Which address does R1 have on the link to the ISP?',
        ],
        explanation:
          'R1 rewrote the source to its outside interface address 100.64.0.2 (with a port), so the reply comes back to R1, which translates it to 192.168.5.10.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain why the page did not load, and how PAT makes it work now.',
        rubric: [
          {
            idea: 'Private source addresses cannot be routed back from the internet',
            keywords: ['private', 'route back', 'no route', 'reply'],
          },
          {
            idea: 'The outside interface was not marked for NAT',
            keywords: ['outside', 'gi0/1', 'interface role'],
          },
          {
            idea: 'The access list selected the wrong network',
            keywords: ['access list', 'access-list', '192.168.50', 'acl'],
          },
          {
            idea: 'PAT rewrites the source to R1’s public address and port, and maps replies back',
            keywords: ['100.64.0.2', 'port', 'translation', 'table'],
          },
        ],
        modelAnswer:
          'pc1’s packets left with the private source 192.168.5.10, and the ISP cannot route replies to private addresses. NAT was not happening because Gi0/1 had no ip nat outside, and access list 1 selected 192.168.50.0 instead of 192.168.5.0. After fixing both, R1 rewrites each outgoing flow to 100.64.0.2 and a port, records it in the translation table, and uses the table to send replies back to pc1.',
      },
    ],
  },
  {
    id: 'w5-m4-web',
    worldId: 'w5',
    title: 'HTTP and TLS',
    summary: 'What a browser and a web server say to each other, and how TLS protects it.',
    minutes: 15,
    goals: [
      'You will be able to read an HTTP request and the status line of its response with `curl -i`.',
      'You will be able to explain what TLS adds to HTTP, and what a certificate proves.',
    ],
    steps: [
      {
        kind: 'predict',
        id: 'predict-cafe',
        conceptId: 'w5-web',
        prompt:
          'On café Wi-Fi, you log in to a site over plain HTTP. What can another guest with a packet sniffer see?',
        options: [
          { id: 'all', text: 'Your username and password' },
          { id: 'site', text: 'Only which site you visit' },
          { id: 'nothing', text: 'Nothing: Wi-Fi is encrypted' },
        ],
        correct: 'all',
        reveal:
          'Plain HTTP sends the form in clear text. Wi-Fi encryption only protects the hop to the access point, and on open networks often not even that. With HTTPS the sniffer would see only the server’s name and the amount of data.',
      },
      {
        kind: 'explain',
        id: 'explain-http',
        conceptId: 'w5-web',
        title: 'How the web talks',
        cards: [
          {
            text: 'Why this matters: ordering in a café is a short, fixed conversation. You ask for something, and the waiter brings it or says it has run out. Your browser has the same kind of conversation with a web server, many times on every page. If you can read it, you can tell whether a broken site is the network’s fault or the server’s.',
          },
          {
            text: '**[[HTTP|http]]** is plain text sent over a TCP connection, normally to port **80**. The browser sends a **request**, the server sends back a **response**, and a person can read both.',
          },
          {
            text: 'An HTTP request is just a few lines of text. Open each part.',
            widget: {
              kind: 'header',
              title: 'HTTP request',
              fields: [
                {
                  name: 'Method',
                  value: 'GET',
                  text: 'What the client wants to do. `GET` fetches a page; `POST` sends form data.',
                },
                {
                  name: 'Path',
                  value: '/index.html',
                  text: 'Which resource on the server.',
                },
                {
                  name: 'Version',
                  value: 'HTTP/1.1',
                  text: 'The protocol version the client speaks.',
                },
                {
                  name: 'Host header',
                  value: 'Host: intranet.corp',
                  text: 'The site name. One server can host many sites on one address, so the client says which one it wants.',
                },
                {
                  name: 'Blank line',
                  value: '(empty)',
                  text: 'An empty line ends the headers, so the server knows the request is complete.',
                },
              ],
            },
          },
          {
            text: 'The response starts with a **status line** such as `HTTP/1.1 200 OK`. The first digit of the **[[status code]]** tells you the family of the answer. `curl -i <url>` shows the status line and headers as well as the page.',
            widget: {
              kind: 'table',
              title: 'Status codes you will meet',
              columns: ['Code', 'Meaning'],
              rows: [
                {
                  cells: ['200 OK', 'Success'],
                  text: 'The page follows in the body of the response.',
                },
                {
                  cells: ['301 / 302', 'Redirect'],
                  text: 'The `Location` header names where to go instead, and the browser follows it.',
                },
                {
                  cells: ['404 Not Found', 'No such page'],
                  text: 'The server is up, but has nothing at that path.',
                },
                {
                  cells: ['500 Internal Server Error', 'Server failure'],
                  text: 'The server itself failed while building the answer.',
                },
              ],
            },
            check: {
              prompt: '`curl -i` shows `HTTP/1.1 404 Not Found`. What does that prove?',
              options: [
                {
                  id: 'up',
                  text: 'The server is running and reachable, but nothing exists at that path',
                },
                {
                  id: 'down',
                  text: 'The server is down',
                  feedback:
                    'Something answered with a status line, and a server that is down cannot do that.',
                },
                {
                  id: 'dns',
                  text: 'The name lookup failed',
                  feedback:
                    'If the name had not resolved, no HTTP exchange would have happened at all.',
                },
              ],
              correct: 'up',
              why: "Getting any status line means DNS, routing and the TCP connection all worked. 404 is the server's own answer about that one path.",
            },
          },
          {
            text: 'Plain HTTP has no protection. Anyone on the path, such as another guest on café Wi-Fi or a compromised router, can **read** passwords and cookies, and even **change** the page. **HTTPS** is the same HTTP wrapped in **[[TLS|tls]]** encryption, normally on port **443**.',
            check: {
              prompt: 'You browse a site over HTTPS on café Wi-Fi. What can a sniffer still learn?',
              options: [
                {
                  id: 'meta',
                  text: 'Which server you talk to, and roughly how much data flows',
                },
                {
                  id: 'password',
                  text: 'The password you type into the site',
                  feedback: 'Everything inside the TLS session, forms included, is encrypted.',
                },
                {
                  id: 'nothing',
                  text: 'Absolutely nothing',
                  feedback:
                    "Packets still need addresses, and the site's name is sent during the handshake.",
                },
              ],
              correct: 'meta',
              why: 'TLS hides the content, but not the fact that you are talking to that server, nor the size and timing of the traffic.',
            },
          },
          {
            text: 'Before any HTTP is sent, TLS runs a **handshake**. Step through it.',
            widget: {
              kind: 'packet-walk',
              nodes: ['browser', 'server'],
              hops: [
                {
                  at: 0,
                  label: 'Client hello',
                  text: 'The browser proposes encryption methods and names the site it wants.',
                },
                {
                  at: 1,
                  label: 'Certificate',
                  text: 'The server sends its **[[certificate]]**: its name and public key, signed by a **[[certificate authority]]** (CA).',
                },
                {
                  at: 0,
                  label: 'Verify',
                  text: 'The browser checks the signature against the CAs it trusts, and that the name matches the site. If either check fails, it shows a warning.',
                },
                {
                  at: 1,
                  label: 'Keys agreed',
                  text: 'Both sides derive the same secret session keys. Nobody watching the exchange can compute them.',
                },
                {
                  at: 0,
                  label: 'Encrypted HTTP',
                  text: 'Now the normal HTTP request flows, encrypted and tamper-evident.',
                },
              ],
            },
          },
          {
            text: 'Watch a whole page load. The client opens `http://shop.example/`: first a DNS look-up, then a TCP handshake, then the HTTP request and response. Then it checks port 443, where HTTPS would run.',
            widget: {
              kind: 'scenario',
              title: 'Loading one web page',
              scenario: {
                seed: 571,
                devices: [
                  { kind: 'switch', id: 'sw1', name: 'SW1' },
                  { kind: 'host', id: 'client', ip: '10.57.0.10/24', dns: '10.57.0.53' },
                  {
                    kind: 'host',
                    id: 'dns1',
                    ip: '10.57.0.53/24',
                    services: [{ kind: 'dns', records: { 'shop.example': '10.57.0.80' } }],
                  },
                  {
                    kind: 'host',
                    id: 'web',
                    ip: '10.57.0.80/24',
                    services: [
                      { kind: 'http', body: '<h1>Shop</h1>' },
                      { kind: 'tcp', port: 443, name: 'https' },
                    ],
                  },
                ],
                links: [
                  { a: 'client:eth0', b: 'sw1:Fa0/1' },
                  { a: 'dns1:eth0', b: 'sw1:Fa0/2' },
                  { a: 'web:eth0', b: 'sw1:Fa0/3' },
                ],
              },
              beats: [
                {
                  device: 'client',
                  command: 'curl -i http://shop.example/',
                  caption:
                    'DNS turns `shop.example` into `10.57.0.80`. Then SYN, SYN-ACK, ACK to port 80, a `GET /` request, and the answer: status line `HTTP/1.1 200 OK`, a few headers, a blank line, and the page. All of it is readable text.',
                },
                {
                  device: 'client',
                  command: 'nc -z shop.example 443',
                  caption:
                    'Port 443 is open too: that is where HTTPS listens. A browser would now start the TLS handshake on this connection, and everything after it would be encrypted.',
                },
              ],
            },
          },
          {
            text: '**Recap.** HTTP is a text request (method, path, `Host`) and a text response that starts with a status code. Anyone on the path can read plain HTTP. HTTPS puts the same HTTP inside TLS on port 443: the server proves who it is with a certificate, and the traffic is encrypted.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-http',
        conceptId: 'w5-web',
        title: 'Try it: talk to a web server',
        objective:
          'See which ports the web server listens on, fetch a page with and without headers, and check the HTTPS port.',
        scenario: {
          seed: 572,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW1' },
            { kind: 'host', id: 'client', ip: '10.58.0.10/24', dns: '10.58.0.53' },
            {
              kind: 'host',
              id: 'dns1',
              ip: '10.58.0.53/24',
              services: [{ kind: 'dns', records: { 'shop.example': '10.58.0.80' } }],
            },
            {
              kind: 'host',
              id: 'web',
              ip: '10.58.0.80/24',
              services: [
                { kind: 'http', body: '<h1>Shop</h1>' },
                { kind: 'tcp', port: 443, name: 'https' },
              ],
            },
          ],
          links: [
            { a: 'client:eth0', b: 'sw1:Fa0/1' },
            { a: 'dns1:eth0', b: 'sw1:Fa0/2' },
            { a: 'web:eth0', b: 'sw1:Fa0/3' },
          ],
        },
        consoles: ['client', 'web'],
        tasks: [
          {
            device: 'web',
            command: 'ss -tl',
            why: 'On the web server: which TCP ports have a program listening?',
            explain: 'Port 80 for plain HTTP and port 443 for HTTPS.',
            accept: ['ss -lt', 'ss -t -l'],
          },
          {
            device: 'client',
            command: 'curl http://shop.example/',
            why: 'Fetch the page by name, the way a browser would.',
            explain:
              'You see only the body of the response, the page itself: `<h1>Shop</h1>`. The name was looked up in DNS first.',
          },
          {
            device: 'client',
            command: 'curl -i http://shop.example/',
            why: 'Now ask for the headers too. What did the server say before the page?',
            explain:
              'The status line `HTTP/1.1 200 OK` means success. Then headers such as `Server: nginx` and `Content-Length: 13`, a blank line, and the page.',
            accept: ['curl -I http://shop.example/'],
          },
          {
            device: 'client',
            command: 'nc -z shop.example 443',
            why: 'Is the HTTPS port open from the client?',
            explain:
              '“succeeded!”: the TCP handshake on port 443 works. A browser would now run the TLS handshake and send the same HTTP, encrypted.',
          },
        ],
      },
      {
        kind: 'worked-example',
        id: 'worked-http',
        conceptId: 'w5-web',
        title: 'Reading an HTTP exchange',
        problem: 'A client fetches http://shop.example/cart.',
        lines: [
          { kind: 'shown', text: 'Client: GET /cart HTTP/1.1' },
          {
            kind: 'shown',
            text: 'Client: Host: shop.example',
            why: 'One server can host many sites.',
          },
          { kind: 'shown', text: 'Server: HTTP/1.1 302 Found, Location: /login' },
          {
            kind: 'blank',
            prompt: 'A 3xx code is a redirect. Which path does the browser request next?',
            answer: { type: 'text', accept: ['/login', 'login'], placeholder: '/path' },
          },
          {
            kind: 'blank',
            prompt: 'Which TCP port does the browser connect to for http:// URLs without a port?',
            answer: {
              type: 'number',
              value: 80,
              misconceptions: [{ match: ['443'], feedback: 'That is the default for https://.' }],
            },
          },
        ],
        hints: [
          'The Location header names the new target.',
          'Browsers follow redirects automatically.',
          'Plain HTTP has its own well-known port, different from HTTPS.',
        ],
      },
      {
        kind: 'question',
        id: 'q-cert',
        conceptId: 'w5-web',
        prompt:
          'A browser warns that a site’s certificate is not trusted. What is the safest interpretation?',
        answer: {
          type: 'choice',
          correct: 'mitm',
          options: [
            {
              id: 'ignore',
              text: 'Harmless: the connection is still encrypted',
              feedback: 'Encrypted to whom? Without trust you may be encrypting to an attacker.',
            },
            { id: 'mitm', text: 'You may not be talking to the real server (a man-in-the-middle)' },
            {
              id: 'slow',
              text: 'The site is slow',
              feedback: 'Certificate checks are about identity, not performance.',
            },
          ],
        },
        hints: [
          'What does the certificate prove?',
          'Encryption is only useful if the other end is who you think.',
          'An interceptor can present its own certificate.',
        ],
        explanation:
          'The certificate is the server’s proof of identity. If it is not trusted, someone in the middle may be presenting their own certificate to read and alter the traffic. Clicking through the warning defeats TLS.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain what HTTP looks like on the wire and what TLS adds.',
        rubric: [
          {
            idea: 'HTTP is a text request (method, path, Host) and a status response',
            keywords: ['get', 'request', 'status', 'host'],
          },
          {
            idea: 'Plain HTTP can be read and modified on the path',
            keywords: ['clear text', 'plain', 'read', 'sniff'],
          },
          {
            idea: 'TLS encrypts, protects integrity, and authenticates the server with a certificate',
            keywords: ['encrypt', 'certificate', 'integrity', 'authentic'],
          },
        ],
        modelAnswer:
          'The browser opens TCP port 80 and sends a text request such as GET /cart with a Host header; the server answers with a status line like 200 OK or 302, headers and the body. Everything is clear text, so anyone on the path can read or change it. HTTPS runs the same HTTP inside TLS: the server proves its identity with a certificate signed by a trusted authority, the two sides agree on keys, and the traffic is encrypted and tamper-evident.',
      },
    ],
  },
  {
    id: 'w5-m5-boss-branch',
    worldId: 'w5',
    title: 'Boss: Rebuild the Branch Office',
    summary: 'New PCs get no gateway, names do not resolve, and nothing reaches the internet.',
    minutes: 35,
    goals: [
      'You will be able to troubleshoot a branch in order: lease, gateway, name, translation, page.',
      'You will be able to find and fix several DHCP, DNS and NAT faults on one router.',
    ],
    steps: [
      {
        kind: 'predict',
        id: 'predict-order',
        conceptId: 'w5-dhcp',
        prompt:
          'Several things are broken. Which should you check first when a PC “cannot reach the internet”?',
        options: [
          { id: 'bottom', text: 'Its own address, gateway and DNS settings' },
          { id: 'top', text: 'The web server’s logs' },
          { id: 'isp', text: 'Call the ISP' },
        ],
        correct: 'bottom',
        reveal:
          'Work from the client outwards: address and gateway, then name resolution, then the path out (routing and NAT), then the server. Each layer depends on the ones below it.',
      },
      {
        kind: 'explain',
        id: 'explain-branch-plan',
        conceptId: 'w5-dhcp',
        title: 'Troubleshooting a whole branch',
        cards: [
          {
            text: 'Why this matters: when a car will not start, a mechanic does not open the engine first. They check the fuel, then the battery, then the spark plugs, one by one. A branch office where “nothing works” is the same. On Monday morning, checking things in a fixed order gets everybody back online fastest.',
          },
          {
            text: 'When "the internet is down", any layer could be at fault. Work in the order the PC itself does things: get settings, reach the gateway, resolve the name, get translated, load the page. The **first step that fails** is where to dig.',
          },
          {
            text: 'Add each step of the checklist. You know every tool from Worlds 3 to 5.',
            widget: {
              kind: 'table',
              title: 'Branch checklist',
              columns: ['Step', 'Check with'],
              rows: [
                {
                  cells: ['1. Lease', '`dhclient` on the PC'],
                  text: 'Healthy: an address in the office subnet, with a gateway and a DNS server.',
                },
                {
                  cells: ['2. Gateway', '`ping <gateway>`'],
                  text: 'Healthy: replies from the router.',
                },
                {
                  cells: ['3. Name', '`nslookup <name>`'],
                  text: 'Healthy: an answer from the office DNS server.',
                },
                {
                  cells: ['4. Translation', '`show ip nat translations`'],
                  text: "Healthy: an entry for the PC's connection.",
                },
                {
                  cells: ['5. Page', '`curl -i <url>`'],
                  text: 'Healthy: `HTTP/1.1 200 OK` and the page.',
                },
              ],
            },
            check: {
              prompt: '`dhclient` gives the PC an address but no default gateway. What fails?',
              options: [
                {
                  id: 'outside',
                  text: 'Reaching anything outside the office subnet',
                },
                {
                  id: 'nothing',
                  text: 'Nothing: the gateway is optional',
                  feedback: 'Without a gateway the PC can only reach its own subnet.',
                },
                {
                  id: 'dns',
                  text: 'Only DNS lookups',
                  feedback:
                    'A DNS server on the local subnet can still be reached. It is traffic leaving the subnet that has nowhere to go.',
                },
              ],
              correct: 'outside',
              why: 'The gateway is the only exit from the subnet. Local servers still answer, but the page beyond the ISP is unreachable.',
            },
          },
          {
            text: 'Fix one thing at a time and **re-test from the top** after each fix. A PC only sees changed DHCP settings after it takes a new lease, so run `dhclient` again.',
          },
          {
            text: '**Your mission.** The branch router BR-LEEDS was replaced over the weekend, and its configuration was typed in from memory. The office is `192.168.7.0/24`: BR-LEEDS is `.1` and serves DHCP, the DNS server dns1 is `.53`. The router reaches the ISP over `100.64.7.0/30` and translates the office with PAT. A fresh PC must get a lease with a working gateway and DNS server, resolve `www.example`, and load its page at `203.0.113.80`. Several things are broken.',
          },
        ],
      },
      {
        kind: 'lab',
        id: 'lab-branch',
        conceptId: 'w5-nat',
        title: 'Bring the branch back',
        objective:
          'Make pc1 get its settings by DHCP, resolve www.example, and load the page at 203.0.113.80 through BR-LEEDS’s address translation. There are several problems.',
        scenario: {
          seed: 55,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-LEEDS' },
            { kind: 'host', id: 'pc1' },
            {
              kind: 'host',
              id: 'dns1',
              ip: '192.168.7.53/24',
              gateway: '192.168.7.1',
              services: [{ kind: 'dns', records: { 'www.example': '203.0.113.80' } }],
            },
            {
              kind: 'router',
              id: 'br1',
              name: 'BR-LEEDS',
              interfaces: { 'Gi0/0': { ip: '192.168.7.1/24' }, 'Gi0/1': { ip: '100.64.7.2/30' } },
              routes: [{ network: '0.0.0.0/0', via: '100.64.7.1' }],
              config: [
                'ip dhcp excluded-address 192.168.7.1 192.168.7.99',
                'ip dhcp pool LEEDS',
                'network 192.168.7.0 255.255.255.0',
                'dns-server 192.168.7.35',
                'exit',
                'access-list 1 permit 192.168.7.0 0.0.0.255',
                'interface Gi0/1',
                'ip nat outside',
                'exit',
                'ip nat inside source list 1 interface Gi0/1 overload',
              ],
            },
            {
              kind: 'router',
              id: 'isp',
              name: 'ISP',
              interfaces: { 'Gi0/0': { ip: '100.64.7.1/30' }, 'Gi0/1': { ip: '203.0.113.1/24' } },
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
            { a: 'br1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'br1:Gi0/1', b: 'isp:Gi0/0' },
            { a: 'isp:Gi0/1', b: 'web:eth0' },
          ],
        },
        consoles: ['pc1', 'dns1', 'br1'],
        checks: [
          {
            type: 'dhcp-leased',
            host: 'pc1',
            subnet: '192.168.7.0/24',
            description: 'pc1 got its address by DHCP',
          },
          {
            type: 'host-gateway',
            host: 'pc1',
            gateway: '192.168.7.1',
            description: 'pc1 learned BR-LEEDS as its gateway',
          },
          {
            type: 'dns-resolves',
            host: 'pc1',
            name: 'www.example',
            ip: '203.0.113.80',
            description: 'pc1 resolves www.example',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '203.0.113.80',
            contains: 'Example',
            description: 'pc1 loads the www.example home page',
          },
          {
            type: 'nat-translates',
            routerId: 'br1',
            insideIp: '192.168.7.100',
            description: 'BR-LEEDS translates pc1’s traffic',
          },
        ],
        hints: [
          'Start on pc1: ask DHCP for an address and read every line it prints (gateway? nameserver?). Then compare with `show ip dhcp pool` and `show running-config` on BR-LEEDS.',
          'Three problems: the pool hands out no gateway, the pool hands out the wrong DNS server (digits swapped), and the office-facing interface has no NAT role, so nothing gets translated.',
          'In the LEEDS pool: set the gateway to the router’s LAN address and the DNS server to dns1. Then mark GigabitEthernet0/0 as the NAT inside interface, and renew pc1’s lease.',
        ],
        solution: [
          { device: 'br1', command: 'conf t' },
          { device: 'br1', command: 'ip dhcp pool LEEDS' },
          { device: 'br1', command: 'default-router 192.168.7.1' },
          { device: 'br1', command: 'dns-server 192.168.7.53' },
          { device: 'br1', command: 'interface gi0/0' },
          { device: 'br1', command: 'ip nat inside' },
          { device: 'pc1', command: 'dhclient' },
        ],
        difficulty: 'hard',
        tags: ['dhcp', 'dns', 'nat', 'troubleshooting'],
        minutes: 25,
        story:
          'Incident #540: The Leeds branch was rebuilt over the weekend. On Monday nobody gets online. The router does DHCP and translation for the whole site, and several things are wrong.',
        writeup:
          'Three faults on BR-LEEDS: the pool gave no default gateway, it handed out the wrong DNS server, and the LAN interface wasn’t marked as NAT inside. Work up the stack: `dhclient` output shows the missing gateway, `nslookup www.example` fails, then `show ip nat translations` stays empty. The fix is `default-router 192.168.7.1` and `dns-server 192.168.7.53` in pool LEEDS, `ip nat inside` on Gi0/0, then renewing the lease. Lesson: troubleshoot layer by layer: address, gateway, name resolution, then translation.',
      },
      {
        kind: 'question',
        id: 'q-dependency',
        missionOnly: true,
        conceptId: 'w5-dns',
        prompt:
          'Suppose you had fixed only NAT and the gateway, but not the DNS server. Which would work?',
        answer: {
          type: 'choice',
          correct: 'by-ip',
          options: [
            {
              id: 'by-ip',
              text: 'Loading http://203.0.113.80/ by address, but not http://www.example/',
            },
            {
              id: 'by-name',
              text: 'Loading by name, but not by address',
              feedback: 'A name needs a lookup before any connection can start.',
            },
            {
              id: 'neither',
              text: 'Neither',
              feedback: 'The path to the server would work; only one step before it fails.',
            },
          ],
        },
        hints: [
          'Using a name adds one step before the connection.',
          'Which service does that step depend on?',
          'Using an address skips that step.',
        ],
        explanation:
          'Connecting by address needs only routing and NAT. Connecting by name first needs DNS. That is why “ping the IP, then the name” is a quick way to split network faults from DNS faults.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Write the handover note for the branch: each fault, the evidence that revealed it, and the fix, in the order you found them.',
        rubric: [
          {
            idea: 'The DHCP pool gave no default gateway',
            keywords: ['gateway', 'default-router'],
          },
          {
            idea: 'The DHCP pool gave the wrong DNS server',
            keywords: ['dns', '192.168.7.35', 'nameserver'],
          },
          {
            idea: 'The LAN interface was not marked as NAT inside',
            keywords: ['inside', 'nat', 'gi0/0', 'translation'],
          },
          {
            idea: 'The client renewed its lease after the fixes',
            keywords: ['renew', 'lease', 'again', 'dhcp'],
          },
        ],
        modelAnswer:
          'pc1’s DHCP output showed no gateway and nameserver 192.168.7.35: the LEEDS pool had no default-router and a mistyped DNS server. I added default-router 192.168.7.1 and set dns-server 192.168.7.53. Names then resolved, but the page still did not load: show running-config showed Gi0/1 as NAT outside but no ip nat inside on Gi0/0, so nothing was translated and the ISP dropped replies to the private address. After marking Gi0/0 as inside and renewing pc1’s lease, pc1 got 192.168.7.100, resolved www.example and loaded the page through PAT.',
      },
    ],
  },
];
