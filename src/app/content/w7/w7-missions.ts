import { Concept, Mission } from '../../learning/mission.model';

/**
 * World 7 — Defensive Architecture: ACLs and firewall patterns, segmentation and a DMZ, VPNs and
 * zero trust (concepts only), IDS rules and switch port security, ending in a boss mission that
 * hardens a small office.
 */

export const W7_CONCEPTS: readonly Concept[] = [
  {
    id: 'w7-firewall',
    worldId: 'w7',
    title: 'ACLs and firewalls',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w7-firewall-r1',
        conceptId: 'w7-firewall',
        prompt:
          'An inbound ACL on the internet interface contains only “permit tcp any host 10.7.20.80 eq 80”. What happens to a ping from the internet to 10.7.20.80?',
        answer: {
          type: 'choice',
          correct: 'denied',
          options: [
            { id: 'denied', text: 'It is dropped by the implicit deny at the end' },
            {
              id: 'allowed',
              text: 'It is allowed, because the host is permitted',
              feedback: 'The entry permits TCP to port 80 only; a ping is ICMP.',
            },
            {
              id: 'nothing',
              text: 'The ACL has no effect on ICMP',
              feedback: 'Every IPv4 packet entering the interface is checked.',
            },
          ],
        },
        hints: [
          'Which protocol does ping use?',
          'Does any entry match that protocol?',
          'What happens to packets that match no entry?',
        ],
        explanation:
          'Entries are checked top-down and the first match wins; a packet that matches nothing hits the invisible “deny any” at the end. The single entry only matches TCP to port 80, so ICMP is dropped.',
      },
      {
        kind: 'question',
        id: 'w7-firewall-r2',
        conceptId: 'w7-firewall',
        prompt: 'What does the keyword “established” match in an extended ACL entry?',
        answer: {
          type: 'choice',
          correct: 'ack',
          options: [
            { id: 'ack', text: 'TCP segments with ACK or RST set: replies within a connection' },
            {
              id: 'state',
              text: 'Any packet of a connection the router has seen before',
              feedback: 'The router keeps no state here; it only looks at flags in each segment.',
            },
            {
              id: 'syn',
              text: 'New connection attempts (SYN)',
              feedback: 'A first SYN has no ACK — it is exactly what “established” does not match.',
            },
          ],
        },
        hints: [
          'Which flag is missing only from the very first segment of a connection?',
          'The router looks at flags, not at a connection table.',
          'Replies always acknowledge something.',
        ],
        explanation:
          '“established” matches TCP segments with ACK or RST set. Only the first SYN of a connection lacks both, so the entry lets replies in while blocking new connections from outside. A stateful firewall does the same job more strictly, by tracking each connection.',
      },
    ],
  },
  {
    id: 'w7-dmz',
    worldId: 'w7',
    title: 'Segmentation and DMZ',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w7-dmz-r1',
        conceptId: 'w7-dmz',
        prompt: 'Why put the public web server in a DMZ instead of the internal LAN?',
        answer: {
          type: 'choice',
          correct: 'contain',
          options: [
            {
              id: 'contain',
              text: 'If it is hacked, the attacker is not yet inside the internal network',
            },
            {
              id: 'faster',
              text: 'It makes the website faster',
              feedback: 'A DMZ is about limiting damage, not speed.',
            },
            {
              id: 'hide',
              text: 'It hides the server from the internet',
              feedback: 'The opposite: DMZ servers are meant to be reachable from the internet.',
            },
          ],
        },
        hints: [
          'Which server is most likely to be attacked?',
          'Think about what an attacker can reach after taking it over.',
          'The DMZ is a separate segment with its own rules.',
        ],
        explanation:
          'Internet-facing servers are the most exposed. In a DMZ, the firewall allows the internet to reach only their public service, and does not let the DMZ open connections into the internal LAN — so a compromised web server is contained.',
      },
    ],
  },
  {
    id: 'w7-trust',
    worldId: 'w7',
    title: 'VPNs and zero trust',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w7-trust-r1',
        conceptId: 'w7-trust',
        prompt: 'What does a site-to-site VPN protect?',
        answer: {
          type: 'choice',
          correct: 'transit',
          options: [
            {
              id: 'transit',
              text: 'Traffic between the two sites while it crosses the internet',
            },
            {
              id: 'hosts',
              text: 'The hosts at each site from malware',
              feedback: 'A VPN encrypts traffic in transit; it does not scan or protect hosts.',
            },
            {
              id: 'all',
              text: 'All traffic to every website',
              feedback: 'Only traffic between the two VPN endpoints goes through the tunnel.',
            },
          ],
        },
        hints: [
          'A VPN is a tunnel between two endpoints.',
          'Which part of the path is untrusted?',
          'It encrypts and authenticates.',
        ],
        explanation:
          'A VPN encrypts and authenticates traffic between its two endpoints, so traffic between the sites can cross the untrusted internet safely. It does nothing for a host that is already infected.',
      },
      {
        kind: 'question',
        id: 'w7-trust-r2',
        conceptId: 'w7-trust',
        prompt: 'What is the core idea of zero trust?',
        answer: {
          type: 'choice',
          correct: 'verify',
          options: [
            {
              id: 'verify',
              text: 'Never trust a request just because it comes from inside the network',
            },
            {
              id: 'block',
              text: 'Block all traffic, always',
              feedback: 'Zero trust still allows access — after verifying who and what asks.',
            },
            {
              id: 'vpn',
              text: 'Put everything behind one VPN',
              feedback: 'A VPN alone recreates the trusted “inside” that zero trust removes.',
            },
          ],
        },
        hints: [
          'Classic networks have a trusted inside and an untrusted outside.',
          'What if an attacker is already inside?',
          'Every request is checked on its own merits.',
        ],
        explanation:
          'Zero trust drops the idea of a trusted inside: each request is authenticated and authorised (user, device, context) no matter where it comes from, and each service gets only the access it needs.',
      },
    ],
  },
  {
    id: 'w7-ids',
    worldId: 'w7',
    title: 'IDS rules',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w7-ids-r1',
        conceptId: 'w7-ids',
        prompt: 'What is the difference between an IDS and a firewall?',
        answer: {
          type: 'choice',
          correct: 'detect',
          options: [
            { id: 'detect', text: 'An IDS detects and alerts; a firewall allows or blocks' },
            {
              id: 'same',
              text: 'They are the same thing',
              feedback: 'One watches a copy of the traffic, the other sits in its path.',
            },
            {
              id: 'reverse',
              text: 'An IDS blocks traffic; a firewall only logs it',
              feedback: 'The other way round.',
            },
          ],
        },
        hints: [
          'IDS stands for Intrusion Detection System.',
          'Where does each one sit relative to the traffic?',
          'One raises alerts, the other enforces rules.',
        ],
        explanation:
          'An IDS watches a copy of the traffic (a tap or mirror port) and raises alerts when rules match; it never drops anything. A firewall sits in the path and enforces allow/deny decisions. An IPS is an IDS placed in the path so it can block.',
      },
      {
        kind: 'question',
        id: 'w7-ids-r2',
        conceptId: 'w7-ids',
        prompt:
          'In the rule “alert tcp any any -> 10.7.30.80 22 (msg:"SSH probe"; flags:S; sid:1000010;)”, what does flags:S restrict it to?',
        answer: {
          type: 'choice',
          correct: 'syn',
          options: [
            { id: 'syn', text: 'Connection attempts (segments with only SYN set)' },
            {
              id: 'secure',
              text: 'Encrypted SSH traffic',
              feedback: 'S is a TCP flag, not a protocol property.',
            },
            {
              id: 'small',
              text: 'Small packets',
              feedback: 'Size is not involved.',
            },
          ],
        },
        hints: [
          'S is one of the TCP flags.',
          'Which flag opens a connection?',
          'Without it, every segment of every SSH session would alert.',
        ],
        explanation:
          'flags:S matches segments with exactly the SYN flag — new connection attempts. The rule alerts once per attempt instead of on every packet of an SSH session.',
      },
    ],
  },
  {
    id: 'w7-l2sec',
    worldId: 'w7',
    title: 'Port security',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w7-l2sec-r1',
        conceptId: 'w7-l2sec',
        prompt:
          'A switch port has port security with a maximum of 1 MAC address and violation mode shutdown. A second MAC appears on it. What happens?',
        answer: {
          type: 'choice',
          correct: 'errdisable',
          options: [
            { id: 'errdisable', text: 'The port shuts itself down (err-disabled)' },
            {
              id: 'drop',
              text: 'Only the frames of the new MAC are dropped',
              feedback: 'That is the “restrict” or “protect” mode.',
            },
            {
              id: 'learn',
              text: 'The switch learns both MACs',
              feedback: 'The maximum is 1.',
            },
          ],
        },
        hints: [
          'The mode is named after what happens.',
          'It is the default violation mode.',
          'An administrator has to bring the port back.',
        ],
        explanation:
          'In shutdown mode a violation err-disables the whole port; it stays down until someone shuts and re-enables it. restrict drops the offending frames and counts them; protect drops them silently.',
      },
      {
        kind: 'question',
        id: 'w7-l2sec-r2',
        conceptId: 'w7-l2sec',
        prompt: 'Which attack does port security stop most directly?',
        answer: {
          type: 'choice',
          correct: 'starve',
          options: [
            { id: 'starve', text: 'DHCP starvation with thousands of fake MAC addresses' },
            {
              id: 'scan',
              text: 'A port scan',
              feedback: 'A scan uses one MAC address; port security does not see a problem.',
            },
            {
              id: 'dns',
              text: 'DNS spoofing',
              feedback: 'DNS works at a much higher layer.',
            },
          ],
        },
        hints: [
          'Port security counts MAC addresses.',
          'Which attack invents many MAC addresses?',
          'It empties the address pool.',
        ],
        explanation:
          'DHCP starvation sends requests from many invented MAC addresses to empty the pool. Port security allows only a few MACs per port, so the attacker’s port is shut down after the first fake address.',
      },
    ],
  },
];

export const W7_MISSIONS: readonly Mission[] = [
  {
    id: 'w7-m1-firewall',
    worldId: 'w7',
    title: 'Firewall Rules That Work',
    summary: 'Let replies in, keep strangers out: an ACL with “established”.',
    minutes: 20,
    goals: [
      'You will be able to explain what a firewall rule list (ACL) checks, and in which order.',
      'You will be able to let replies in while blocking new connections from the internet.',
      'You will be able to test a filter from both sides.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-acl',
        conceptId: 'w7-firewall',
        title: 'How an ACL filters traffic',
        cards: [
          {
            text: 'Why this matters: at home, nobody on the internet can open a connection to your laptop, yet the web pages you ask for still arrive. Your home router does that for you. A company router must do the same, and someone has to set it up. In this mission, that someone is you.',
          },
          {
            text: 'R1 joins the office (`10.7.1.0/24`) to the internet (`203.0.113.0/24`) and forwards everything. Anyone outside can open a connection to any office machine, including the **[[SSH|ssh]] server** on pc1.',
            widget: {
              kind: 'packet-walk',
              nodes: ['internet host', 'r1', 'pc1'],
              hops: [
                {
                  at: 0,
                  label: 'Connection attempt',
                  text: 'A host on the internet sends a TCP SYN to pc1, port `22` (SSH).',
                },
                {
                  at: 1,
                  label: 'No filter',
                  text: 'R1 has no rules on its internet interface, so it simply routes the SYN on.',
                },
                {
                  at: 2,
                  label: 'Exposed',
                  text: 'pc1 answers. Anyone on the internet can now try passwords on its SSH server.',
                },
              ],
            },
          },
          {
            text: 'An **[[access control list (ACL)|acl]]** is an ordered list of **permit** and **deny** entries. An **extended** ACL matches protocol, source, destination and ports. Applied to an interface **[[inbound]]** or **[[outbound]]**, it decides which packets that interface lets through.',
            widget: {
              kind: 'table',
              title: 'An example extended ACL (not your lab)',
              columns: ['Entry', 'Action', 'Matches'],
              rows: [
                {
                  cells: ['10', 'permit', 'tcp any host 10.9.0.5 eq 80'],
                  text: 'Web traffic to the server matches here and is allowed. Checking stops at this entry.',
                },
                {
                  cells: ['20', 'deny', 'tcp any any eq 23'],
                  text: 'Telnet to anywhere is dropped.',
                },
                {
                  cells: ['(end)', 'deny', 'everything else'],
                  text: 'The **[[implicit deny]]**: a packet that matches no entry is dropped, even though nobody wrote this line.',
                },
              ],
            },
          },
          {
            text: 'Entries are checked from the top line down (**top-down**) and the **first match wins**. Order matters: a broad permit above a specific deny makes the deny useless.',
            check: {
              prompt:
                'An ACL has `10 permit ip any any` and then `20 deny tcp any any eq 22`. An SSH packet arrives. What happens?',
              options: [
                {
                  id: 'deny20',
                  text: 'Entry 20 denies it',
                  feedback:
                    'Checking stops at the first entry that matches, and entry 10 matches every IP packet.',
                },
                {
                  id: 'permit10',
                  text: 'Entry 10 permits it',
                },
                {
                  id: 'implicit',
                  text: 'The implicit deny drops it',
                  feedback: 'The implicit deny only applies when no entry matched at all.',
                },
              ],
              correct: 'permit10',
              why: 'Entry 10 matches all IP traffic, so the packet is permitted and entry 20 is never even read.',
            },
          },
          {
            text: 'Blocking everything inbound would also block the **replies** to connections the office opened itself. TCP flags tell the two apart: a new connection starts with **SYN** alone, and every later packet carries **ACK**.',
            widget: {
              kind: 'header',
              title: 'TCP ports and flags of a web reply to pc1',
              fields: [
                {
                  name: 'Source port',
                  value: '443',
                  text: 'The web server answers from its own port: `443` (HTTPS) or `80` (HTTP).',
                },
                {
                  name: 'Destination port',
                  value: '51514',
                  text: 'The temporary (**ephemeral**) port pc1 picked when it opened the connection.',
                },
                {
                  name: 'SYN',
                  value: '0',
                  text: 'Set only on the first packets of the handshake. A reply in mid-conversation has it off.',
                },
                {
                  name: 'ACK',
                  value: '1',
                  text: 'Set on every packet after the very first one. This marks the packet as part of an existing conversation.',
                },
                {
                  name: 'RST',
                  value: '0',
                  text: 'Set to abort a connection, for example “nothing listens on that port”.',
                },
              ],
            },
          },
          {
            text: 'The keyword `[[established]]` matches TCP packets with **ACK or RST** set: replies, never new attempts. A rule that permits established TCP towards the office lets answers in but keeps unsolicited connections out.',
            check: {
              prompt: 'Which packet does `established` match?',
              options: [
                {
                  id: 'syn',
                  text: 'A SYN from the internet to pc1 port 22',
                  feedback: 'A first packet has only SYN set; `established` looks for ACK or RST.',
                },
                {
                  id: 'reply',
                  text: 'A web server’s reply to pc1, with ACK set',
                },
                {
                  id: 'udp',
                  text: 'Any UDP packet',
                  feedback: '`established` reads TCP flags, and UDP has no flags at all.',
                },
              ],
              correct: 'reply',
              why: 'Replies carry ACK, so they match. New attempts carry only SYN, so they fall through to the implicit deny.',
            },
          },
          {
            text: 'Next, **Try it** on a small practice office, `10.70.5.0/24`, behind router R9. Today R9 lets the whole internet in. You will write one rule, put it on the internet side, and test from both sides.',
          },
          {
            text: 'Watch a working filter. R9 already has the rule `permit tcp any 10.70.5.0 0.0.0.255 established`, inbound on its internet side (`Gi0/1`). Watch for two things: the web page pc5 asks for comes back, but a connection attempt from outside stops at the router.',
            widget: {
              kind: 'scenario',
              title: 'One rule: replies in, strangers out',
              scenario: {
                seed: 702,
                devices: [
                  {
                    kind: 'host',
                    id: 'pc5',
                    ip: '10.70.5.10/24',
                    gateway: '10.70.5.1',
                    services: [
                      {
                        kind: 'tcp',
                        port: 22,
                        name: 'ssh',
                        banner: 'SSH-2.0-OpenSSH_9.6',
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'out',
                    name: 'internet-host',
                    ip: '198.51.100.20/24',
                    gateway: '198.51.100.1',
                    services: [
                      {
                        kind: 'http',
                        body: '<h1>A page on the internet</h1>',
                      },
                    ],
                  },
                  {
                    kind: 'router',
                    id: 'r9',
                    name: 'R9',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.70.5.1/24',
                      },
                      'Gi0/1': {
                        ip: '198.51.100.1/24',
                      },
                    },
                    config: [
                      'access-list 120 permit tcp any 10.70.5.0 0.0.0.255 established',
                      'interface Gi0/1',
                      'ip access-group 120 in',
                      'exit',
                    ],
                  },
                ],
                links: [
                  {
                    a: 'pc5:eth0',
                    b: 'r9:Gi0/0',
                  },
                  {
                    a: 'r9:Gi0/1',
                    b: 'out:eth0',
                  },
                ],
              },
              beats: [
                {
                  device: 'pc5',
                  command: 'curl http://198.51.100.20',
                  caption:
                    'pc5 opens a web connection. Its first packet (SYN) goes **out**, and the rule only checks traffic coming **in**. Every reply carries the ACK flag, so the rule lets it in, and the page arrives.',
                },
                {
                  device: 'out',
                  command: 'nc -z -w 1 10.70.5.10 22',
                  caption:
                    'Now the internet host tries to open a connection to pc5’s SSH port. Its first packet has only SYN set, no ACK. No line permits it, so the implicit deny drops it at R9. pc5 never sees it.',
                },
                {
                  device: 'r9',
                  command: 'show access-lists',
                  caption:
                    'The router counts how many packets matched each line. The matches are the replies from the web server.',
                },
              ],
            },
            check: {
              prompt:
                'In the animation, why did the web page reach pc5 but the SSH attempt did not?',
              options: [
                {
                  id: 'dir',
                  text: 'Replies carry ACK, so they match `established`; a new attempt has only SYN',
                },
                {
                  id: 'port',
                  text: 'The rule blocks port 22 by name',
                  feedback:
                    'The rule never mentions port 22. Look at which packets it permits, and what happens to the rest.',
                },
                {
                  id: 'pc5',
                  text: 'pc5 refused the SSH connection',
                  feedback: 'pc5 never even saw the attempt: it was dropped on the way, at R9.',
                },
              ],
              correct: 'dir',
              why: 'The rule permits TCP packets with ACK (or RST) set. Replies always have ACK. A brand-new attempt from outside has only SYN, matches nothing, and hits the implicit deny.',
            },
          },
          {
            text: 'Recap: an ACL is a list of **permit** and **deny** lines. The router reads it from the top and stops at the first match. Anything that matches no line is dropped. `established` lets replies in but not new connections. You put the list on the interface where the traffic **arrives**, in the **in** direction.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-acl',
        conceptId: 'w7-firewall',
        title: 'Try it: let only replies in',
        objective:
          'Protect the practice office 10.70.5.0/24: write one ACL line on R9, apply it on the internet side, then test from outside and from inside.',
        scenario: {
          seed: 703,
          devices: [
            {
              kind: 'host',
              id: 'pc5',
              ip: '10.70.5.10/24',
              gateway: '10.70.5.1',
              services: [
                {
                  kind: 'tcp',
                  port: 22,
                  name: 'ssh',
                  banner: 'SSH-2.0-OpenSSH_9.6',
                },
              ],
            },
            {
              kind: 'host',
              id: 'out',
              name: 'internet-host',
              ip: '198.51.100.20/24',
              gateway: '198.51.100.1',
              services: [
                {
                  kind: 'http',
                  body: '<h1>A page on the internet</h1>',
                },
              ],
            },
            {
              kind: 'router',
              id: 'r9',
              name: 'R9',
              interfaces: {
                'Gi0/0': {
                  ip: '10.70.5.1/24',
                },
                'Gi0/1': {
                  ip: '198.51.100.1/24',
                },
              },
            },
          ],
          links: [
            {
              a: 'pc5:eth0',
              b: 'r9:Gi0/0',
            },
            {
              a: 'r9:Gi0/1',
              b: 'out:eth0',
            },
          ],
        },
        consoles: ['pc5', 'out', 'r9'],
        tasks: [
          {
            device: 'r9',
            command: 'configure terminal',
            why: 'Rules are part of the router’s settings, so first you enter configuration mode.',
            explain:
              'The prompt changes to `R9(config)#`. Commands you type now change the configuration.',
            accept: ['conf t', 'config t', 'configure t'],
          },
          {
            device: 'r9',
            command: 'access-list 120 permit tcp any 10.70.5.0 0.0.0.255 established',
            why: 'Write the only line you need: permit TCP from anywhere to the office network, but only packets that belong to a connection that already exists.',
            explain:
              'Read it word by word: list number `120`, `permit`, protocol `tcp`, source `any`, destination `10.70.5.0` with wildcard `0.0.0.255` (the whole /24), and `established` (ACK or RST set). The silent implicit deny follows after it.',
          },
          {
            device: 'r9',
            command: 'interface Gi0/1',
            why: 'A list does nothing until it sits on an interface. Gi0/1 is the side that faces the internet.',
            explain: 'The prompt is now `R9(config-if)#`: the next command applies to Gi0/1 only.',
            accept: ['int gi0/1', 'int Gi0/1', 'interface gi0/1'],
          },
          {
            device: 'r9',
            command: 'ip access-group 120 in',
            why: 'Attach list 120 to Gi0/1 in the **in** direction, so packets are checked as they arrive from the internet.',
            explain:
              'No message means it worked. From now on, every packet entering Gi0/1 is compared with list 120.',
          },
          {
            device: 'out',
            command: 'nc -z -w 1 10.70.5.10 22',
            why: 'Test from outside: can the internet still open a connection to pc5’s SSH port?',
            explain:
              'The attempt fails now. Its first packet had only SYN set, so it matched nothing and was dropped at R9.',
          },
          {
            device: 'pc5',
            command: 'curl http://198.51.100.20',
            why: 'Test from inside: can pc5 still load a web page from the internet?',
            explain:
              'The page arrives. pc5’s request went out freely, and every reply had ACK set, so `established` let it in.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-direction',
        missionOnly: true,
        conceptId: 'w7-firewall',
        prompt: 'In which direction did you apply the ACL on the internet interface? (in or out)',
        answer: {
          type: 'text',
          accept: ['in', 'inbound'],
          misconceptions: [
            {
              match: ['out', 'outbound'],
              feedback:
                'Outbound would check traffic leaving towards the internet, not arriving from it.',
            },
          ],
        },
        hints: [
          'Which traffic do you want to judge?',
          'It arrives on that interface from the internet.',
          'Filter it before the router routes it.',
        ],
        explanation:
          'Traffic from the internet enters R1 on its internet interface, so the ACL goes inbound there: packets are judged before R1 routes them into the office.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain how your single ACL entry lets web pages load but blocks the internet.',
        rubric: [
          {
            idea: 'established matches replies (ACK/RST), not new SYNs',
            keywords: ['established', 'ack', 'reply', 'replies', 'syn'],
          },
          {
            idea: 'Everything else hits the implicit deny',
            keywords: ['implicit deny', 'deny any', 'everything else', 'no match'],
          },
          {
            idea: 'Applied inbound on the internet interface',
            keywords: ['inbound', 'in ', 'gi0/1', 'internet interface'],
          },
        ],
        modelAnswer:
          'ACL 120 permits only TCP to 10.70.5.0/24 with ACK or RST set (“established”), applied inbound on Gi0/1, the internet side. pc5’s own connections go out freely, and the server’s SYN-ACK and data all carry ACK, so they match. A connection attempt from outside starts with a bare SYN, matches nothing and hits the implicit deny — as does ICMP.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-firewall',
        conceptId: 'w7-firewall',
        title: 'Only replies may enter',
        objective:
          'Stop the internet from opening connections to the office, while office machines can still load web pages outside.',
        scenario: {
          seed: 71,
          devices: [
            { kind: 'switch', id: 'sw1' },
            {
              kind: 'host',
              id: 'pc1',
              ip: '10.7.1.10/24',
              gateway: '10.7.1.1',
              services: [{ kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' }],
            },
            {
              kind: 'host',
              id: 'ext',
              name: 'internet-host',
              ip: '203.0.113.80/24',
              gateway: '203.0.113.1',
              services: [{ kind: 'http', body: '<h1>Outside world</h1>' }],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.7.1.1/24' }, 'Gi0/1': { ip: '203.0.113.1/24' } },
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'r1:Gi0/1', b: 'ext:eth0' },
          ],
        },
        consoles: ['pc1', 'ext', 'r1'],
        checks: [
          {
            type: 'tcp-port',
            from: 'ext',
            to: '10.7.1.10',
            port: 22,
            expect: 'closed',
            description: 'the internet cannot open SSH connections to pc1',
          },
          {
            type: 'no-reach',
            from: 'ext',
            to: '10.7.1.10',
            description: 'the internet cannot ping pc1',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '203.0.113.80',
            contains: 'Outside',
            description: 'pc1 still loads web pages outside',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/1',
            direction: 'in',
            description: 'R1 filters traffic arriving from the internet',
          },
        ],
        hints: [
          'From ext, try nc -z to pc1’s SSH port. Which R1 interface does that traffic enter, and in which direction should a filter look at it?',
          'One permit entry is enough: TCP from anywhere to the office subnet, but only segments that belong to connections already started from inside. The implicit deny handles the rest.',
          'Create an extended access list with that single “established” entry for 10.7.1.0 0.0.0.255, then apply it inbound on the internet interface.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          {
            device: 'r1',
            command: 'access-list 101 permit tcp any 10.7.1.0 0.0.0.255 established',
          },
          { device: 'r1', command: 'interface Gi0/1' },
          { device: 'r1', command: 'ip access-group 101 in' },
        ],
        difficulty: 'medium',
        tags: ['acl', 'firewall', 'tcp'],
        minutes: 15,
        story:
          'A security check found a problem: anyone on the internet can open a connection to the computers in the office. Office staff must still be able to visit websites. Make the router let replies in, and nothing new.',
        start:
          'First, see the problem for yourself. On `ext` (the internet host), run `nc -z 10.7.1.10 22` to check whether pc1’s SSH port can be reached. Then, on R1, run `show ip interface brief` to see which interface faces the internet.',
        writeup:
          'The router let all inbound traffic through. An inbound ACL on the internet-facing interface that permits only TCP segments with ACK or RST set, `access-list 101 permit tcp any 10.7.1.0 0.0.0.255 established` applied with `ip access-group 101 in`, allows replies to office-initiated connections and drops new ones (the implicit deny handles the rest). Lesson: `established` is a simple, stateless approximation of a stateful firewall: replies in, new connections out only.',
      },
      {
        kind: 'lab',
        id: 'lab-monitor',
        conceptId: 'w7-firewall',
        title: 'Let monitoring ping',
        objective:
          'The monitoring server nms must be able to ping the web server again. Nobody else may ping it, and nothing else may change for the office.',
        scenario: {
          seed: 735,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-OPS' },
            {
              kind: 'host',
              id: 'nms',
              name: 'monitoring',
              ip: '10.7.50.5/24',
              gateway: '10.7.50.1',
            },
            { kind: 'host', id: 'pc1', ip: '10.7.50.20/24', gateway: '10.7.50.1' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.7.50.1/24' }, 'Gi0/1': { ip: '10.7.60.1/24' } },
              config: [
                'access-list 120 permit tcp 10.7.50.0 0.0.0.255 host 10.7.60.80 eq 80',
                'interface Gi0/0',
                'ip access-group 120 in',
              ],
            },
            {
              kind: 'host',
              id: 'web',
              ip: '10.7.60.80/24',
              gateway: '10.7.60.1',
              services: [
                { kind: 'http', body: '<h1>Shop status: OK</h1>' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
          ],
          links: [
            { a: 'nms:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc1:eth0', b: 'sw1:Fa0/2' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'r1:Gi0/1', b: 'web:eth0' },
          ],
        },
        consoles: ['nms', 'pc1', 'r1'],
        checks: [
          {
            type: 'reach',
            from: 'nms',
            to: '10.7.60.80',
            description: 'monitoring can ping the web server',
          },
          {
            type: 'no-reach',
            from: 'pc1',
            to: '10.7.60.80',
            description: 'other office PCs still cannot ping it',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '10.7.60.80',
            contains: 'Shop',
            description: 'the office still loads the website',
          },
          {
            type: 'tcp-port',
            from: 'nms',
            to: '10.7.60.80',
            port: 22,
            expect: 'closed',
            description: 'SSH to the web server stays blocked',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/0',
            direction: 'in',
            description: 'R1 still filters the office',
          },
        ],
        hints: [
          'Ping uses ICMP, not TCP. Read R1’s access list: which protocols does it let through?',
          'The list only permits TCP port 80, and everything else hits the implicit deny at the end. One more entry is needed, as narrow as possible: from which source, to which destination, which protocol?',
          'Append an entry to list 120 that permits ICMP from host 10.7.50.5 to host 10.7.60.80.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'access-list 120 permit icmp host 10.7.50.5 host 10.7.60.80' },
        ],
        difficulty: 'easy',
        tags: ['acl', 'firewall', 'troubleshooting'],
        minutes: 10,
        story:
          'Ticket #735: since yesterday’s firewall change on R1, the monitoring dashboard shows the web server as DOWN in red, all night. Customers say the website works fine. The on-call engineer wants the false alarm gone, without opening anything more than monitoring needs.',
        start:
          'From nms, ping the web server and load its page. Then read R1’s access list and its match counters.',
        writeup:
          'The new list allowed only `tcp ... eq 80` to the web server, so the implicit deny also dropped the monitoring pings: the site was up, but the health check said down. Appending `access-list 120 permit icmp host 10.7.50.5 host 10.7.60.80` lets exactly the monitoring server ping exactly the web server; other PCs still cannot, and SSH stays closed. Lesson: every firewall change needs a list of the flows that must keep working, including the boring ones like monitoring, backups and DNS.',
      },
      {
        kind: 'lab',
        id: 'lab-acl-order',
        conceptId: 'w7-firewall',
        title: 'The deny that never fires',
        objective:
          'Guest Wi-Fi must not reach the finance network at all, but guests must keep their internet access.',
        scenario: {
          seed: 742,
          devices: [
            {
              kind: 'host',
              id: 'guest',
              name: 'guest-laptop',
              ip: '10.7.80.20/24',
              gateway: '10.7.80.1',
            },
            {
              kind: 'host',
              id: 'fin',
              name: 'finance',
              ip: '10.7.90.10/24',
              gateway: '10.7.90.1',
              services: [
                { kind: 'http', body: '<h1>Finance portal</h1>' },
                { kind: 'tcp', port: 445, name: 'smb' },
              ],
            },
            {
              kind: 'host',
              id: 'ext',
              name: 'internet-host',
              ip: '203.0.113.50/24',
              gateway: '203.0.113.1',
              services: [{ kind: 'http', body: 'outside' }],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: {
                'Gi0/0': { ip: '10.7.80.1/24' },
                'Gi0/1': { ip: '10.7.90.1/24' },
                'Gi0/2': { ip: '203.0.113.1/24' },
              },
              config: [
                'access-list 130 permit ip 10.7.80.0 0.0.0.255 any',
                'access-list 130 deny ip 10.7.80.0 0.0.0.255 10.7.90.0 0.0.0.255',
                'interface Gi0/0',
                'ip access-group 130 in',
              ],
            },
          ],
          links: [
            { a: 'guest:eth0', b: 'r1:Gi0/0' },
            { a: 'fin:eth0', b: 'r1:Gi0/1' },
            { a: 'ext:eth0', b: 'r1:Gi0/2' },
          ],
        },
        consoles: ['guest', 'r1'],
        checks: [
          {
            type: 'no-reach',
            from: 'guest',
            to: '10.7.90.10',
            description: 'guests cannot ping finance',
          },
          {
            type: 'tcp-port',
            from: 'guest',
            to: '10.7.90.10',
            port: 445,
            expect: 'closed',
            description: 'guests cannot open the finance file share',
          },
          {
            type: 'http',
            from: 'guest',
            to: '203.0.113.50',
            contains: 'outside',
            description: 'guests still reach the internet',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/0',
            direction: 'in',
            description: 'R1 filters the guest network',
          },
        ],
        hints: [
          'Read the access list with its match counters, then try to reach finance from the guest laptop and read the counters again. Which entry matched?',
          'An access list is checked top-down and the first match wins. The first entry already matches every guest packet, so the deny below it can never be reached. New entries always go to the bottom, so you cannot just add a better line.',
          'Delete list 130 completely and write it again in the right order: first deny 10.7.80.0 0.0.0.255 to 10.7.90.0 0.0.0.255, then permit 10.7.80.0 0.0.0.255 to any. The interface keeps using list 130.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'no access-list 130' },
          {
            device: 'r1',
            command: 'access-list 130 deny ip 10.7.80.0 0.0.0.255 10.7.90.0 0.0.0.255',
          },
          { device: 'r1', command: 'access-list 130 permit ip 10.7.80.0 0.0.0.255 any' },
        ],
        difficulty: 'medium',
        tags: ['acl', 'firewall'],
        minutes: 15,
        story:
          'Pen-test finding PT-07 (high): from the guest Wi-Fi, the tester opened the finance portal and its file share. The admin points at the firewall: “there is a deny rule for exactly that.” Its match counter says zero.',
        start:
          'From the guest laptop, load the finance portal. Then read R1’s access lists and look at the match counter of every entry.',
        writeup:
          'Access lists are evaluated top-down and stop at the first match. Entry 1, `permit ip 10.7.80.0 0.0.0.255 any`, matched every guest packet, including those to finance, so the deny on line 2 never fired (zero matches). Because new entries are always appended at the bottom, the only fix with numbered lists is to delete the list and write it again: the specific deny first, then the broad permit. Lesson: order matters more than content; specific rules go above general ones, and a rule with zero matches is a rule to question.',
      },
    ],
  },
  {
    id: 'w7-m2-dmz',
    worldId: 'w7',
    title: 'Segmentation and the DMZ',
    summary: 'Publish the web server without publishing the office.',
    minutes: 25,
    goals: [
      'You will be able to explain why public servers live in their own zone, the DMZ.',
      'You will be able to publish one service and keep everything else closed.',
      'You will be able to say what a VPN and zero trust add.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-dmz',
        conceptId: 'w7-dmz',
        title: 'Zones and the DMZ',
        cards: [
          {
            text: 'Why this matters: a shop has a front room for customers and a back office for staff. Customers may walk into the front room, but never into the back office. A company network works the same way. The public website is the front room, and it is called the **[[DMZ|dmz]]** (demilitarised zone).',
          },
          {
            text: 'R1 now has three interfaces, and each one is a separate **[[zone]]** with its own level of trust.',
            widget: {
              kind: 'table',
              title: 'R1’s zones',
              columns: ['Zone', 'Interface', 'Network', 'Trust'],
              rows: [
                {
                  cells: ['Office', 'Gi0/0', '10.7.10.0/24', 'High'],
                  text: 'Staff machines. Nothing from outside should ever reach them directly.',
                },
                {
                  cells: ['DMZ', 'Gi0/1', '10.7.20.0/24', 'Medium'],
                  text: 'Public servers. Reachable from outside, but only on the services they offer.',
                },
                {
                  cells: ['Internet', 'Gi0/2', '203.0.113.0/24', 'None'],
                  text: 'Anyone. Every packet is hostile until a rule says otherwise.',
                },
              ],
            },
          },
          {
            text: '**[[Segmentation|segmentation]]** means each zone gets only the access it needs. The internet needs the website, port `80` on `10.7.20.80`, and nothing else.',
            check: {
              prompt:
                'A visitor on the internet tries SSH (port 22) to the web server. With good segmentation, what happens?',
              options: [
                {
                  id: 'allowed',
                  text: 'It is allowed, because the server is public',
                  feedback:
                    'Public means reachable for the published service only, not for every service on the machine.',
                },
                {
                  id: 'blocked',
                  text: 'It is blocked: only port 80 is published',
                },
              ],
              correct: 'blocked',
              why: 'The DMZ rule publishes exactly one service. SSH, databases and everything else stay closed to the internet.',
            },
          },
          {
            text: 'Why a separate zone? Public servers are the machines most likely to be attacked. If the web server falls, the attacker should land in a small room with no door into the office.',
            widget: {
              kind: 'packet-walk',
              nodes: ['internet', 'r1', 'web server (DMZ)', 'office pc'],
              hops: [
                {
                  at: 0,
                  label: 'Attack',
                  text: 'An attacker exploits a bug in the website.',
                },
                {
                  at: 2,
                  label: 'Foothold',
                  text: 'They now control the web server in the DMZ.',
                },
                {
                  at: 1,
                  label: 'Blocked',
                  text: 'Their next move, a connection from the DMZ into the office, hits R1’s rules and is dropped. The office pc is never reached.',
                },
              ],
            },
          },
          {
            text: 'The office must stay unreachable from outside, yet office machines still need the **replies** to connections they open. That is the same `established` idea as before, now on a router with three zones.',
          },
          {
            text: 'Beyond the perimeter: a **[[VPN|vpn]]** (virtual private network) encrypts traffic between sites, or between a remote worker and the office, across the internet. **[[Zero trust|zero trust]]** goes further: no zone is trusted by default, and every request is authenticated and authorised, even from inside.',
            check: {
              prompt:
                'A laptop is plugged into the office LAN. Under zero trust, can it reach the payroll server without signing in?',
              options: [
                {
                  id: 'yes',
                  text: 'Yes, it is inside the office',
                  feedback:
                    'That is the old perimeter model, where inside means trusted. Zero trust drops exactly that assumption.',
                },
                {
                  id: 'no',
                  text: 'No, every request must prove who is asking',
                },
              ],
              correct: 'no',
              why: 'Zero trust checks identity and device on every request, wherever it comes from.',
            },
          },
          {
            text: 'Watch a DMZ at work. R8 has three sides: staff (`10.80.1.0/24`), the DMZ with the website `www` (`10.80.2.80`), and the internet. Its internet side already has two permit lines: new web connections to `www` port 80, and replies to staff. Watch what a visitor from the internet can and cannot reach.',
            widget: {
              kind: 'scenario',
              title: 'A visitor meets the DMZ',
              scenario: {
                seed: 712,
                devices: [
                  {
                    kind: 'host',
                    id: 'staff',
                    ip: '10.80.1.10/24',
                    gateway: '10.80.1.1',
                  },
                  {
                    kind: 'host',
                    id: 'www',
                    ip: '10.80.2.80/24',
                    gateway: '10.80.2.1',
                    services: [
                      {
                        kind: 'http',
                        body: '<h1>Our public website</h1>',
                      },
                      {
                        kind: 'tcp',
                        port: 22,
                        name: 'ssh',
                        banner: 'SSH-2.0-OpenSSH_9.6',
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'guest',
                    name: 'internet-visitor',
                    ip: '198.51.100.7/24',
                    gateway: '198.51.100.1',
                  },
                  {
                    kind: 'router',
                    id: 'r8',
                    name: 'R8',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.80.1.1/24',
                      },
                      'Gi0/1': {
                        ip: '10.80.2.1/24',
                      },
                      'Gi0/2': {
                        ip: '198.51.100.1/24',
                      },
                    },
                    config: [
                      'access-list 130 permit tcp any host 10.80.2.80 eq 80',
                      'access-list 130 permit tcp any 10.80.1.0 0.0.0.255 established',
                      'interface Gi0/2',
                      'ip access-group 130 in',
                      'exit',
                    ],
                  },
                ],
                links: [
                  {
                    a: 'staff:eth0',
                    b: 'r8:Gi0/0',
                  },
                  {
                    a: 'www:eth0',
                    b: 'r8:Gi0/1',
                  },
                  {
                    a: 'guest:eth0',
                    b: 'r8:Gi0/2',
                  },
                ],
              },
              beats: [
                {
                  device: 'guest',
                  command: 'curl http://10.80.2.80',
                  caption:
                    'The visitor asks for the website. The first line permits new TCP connections to `www` on port 80, so the page loads. This is the one published service.',
                },
                {
                  device: 'guest',
                  command: 'nc -z -w 1 10.80.2.80 22',
                  caption:
                    'The visitor tries SSH (port 22) on the same server. No line permits it, so R8 drops it. Public means public for one service, not for the whole machine.',
                },
                {
                  device: 'guest',
                  command: 'ping -c 1 10.80.1.10',
                  caption:
                    'The visitor tries to reach a staff PC. The ping is not TCP, and it is not a reply, so nothing permits it. The staff zone stays invisible from outside.',
                },
                {
                  device: 'staff',
                  command: 'curl http://10.80.2.80',
                  caption:
                    'Staff can use the website too. Their traffic enters R8 on the staff side, where there is no filter. The filter on the internet side lets the replies back in.',
                },
              ],
            },
          },
          {
            text: 'Recap: split the network into **zones** with different trust. Put public servers in a **DMZ**. On the internet side, permit only the published service (here, port 80 on one server) and replies to staff. Everything else falls to the implicit deny. A VPN protects traffic between sites; zero trust checks every request, even from inside.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-dmz',
        conceptId: 'w7-dmz',
        title: 'Try it: publish one service',
        objective:
          'On R8, publish only the website on www (port 80), let replies reach staff, and block everything else coming from the internet.',
        scenario: {
          seed: 713,
          devices: [
            {
              kind: 'host',
              id: 'staff',
              ip: '10.80.1.10/24',
              gateway: '10.80.1.1',
            },
            {
              kind: 'host',
              id: 'www',
              ip: '10.80.2.80/24',
              gateway: '10.80.2.1',
              services: [
                {
                  kind: 'http',
                  body: '<h1>Our public website</h1>',
                },
                {
                  kind: 'tcp',
                  port: 22,
                  name: 'ssh',
                  banner: 'SSH-2.0-OpenSSH_9.6',
                },
              ],
            },
            {
              kind: 'host',
              id: 'guest',
              name: 'internet-visitor',
              ip: '198.51.100.7/24',
              gateway: '198.51.100.1',
            },
            {
              kind: 'router',
              id: 'r8',
              name: 'R8',
              interfaces: {
                'Gi0/0': {
                  ip: '10.80.1.1/24',
                },
                'Gi0/1': {
                  ip: '10.80.2.1/24',
                },
                'Gi0/2': {
                  ip: '198.51.100.1/24',
                },
              },
            },
          ],
          links: [
            {
              a: 'staff:eth0',
              b: 'r8:Gi0/0',
            },
            {
              a: 'www:eth0',
              b: 'r8:Gi0/1',
            },
            {
              a: 'guest:eth0',
              b: 'r8:Gi0/2',
            },
          ],
        },
        consoles: ['guest', 'staff', 'r8'],
        tasks: [
          {
            device: 'r8',
            command: 'configure terminal',
            why: 'Enter configuration mode to add rules.',
            explain: 'The prompt shows `R8(config)#`.',
            accept: ['conf t', 'config t', 'configure t'],
          },
          {
            device: 'r8',
            command: 'access-list 140 permit tcp any host 10.80.2.80 eq 80',
            why: 'Line 1 publishes the website: anyone may open a TCP connection to `www`, but only on port 80.',
            explain:
              '`host 10.80.2.80` means this one address. `eq 80` means destination port equal to 80. Port 22 on the same server is not included.',
          },
          {
            device: 'r8',
            command: 'access-list 140 permit tcp any 10.80.1.0 0.0.0.255 established',
            why: 'Line 2 lets replies reach staff, so they can still use the internet.',
            explain:
              'This is the same `established` idea as the last mission. New connections to staff match neither line and are dropped.',
          },
          {
            device: 'r8',
            command: 'interface Gi0/2',
            why: 'Gi0/2 faces the internet. That is where unwanted traffic arrives.',
            explain: 'The prompt shows `R8(config-if)#`.',
            accept: ['int gi0/2', 'int Gi0/2', 'interface gi0/2'],
          },
          {
            device: 'r8',
            command: 'ip access-group 140 in',
            why: 'Attach the list to Gi0/2, checking packets as they come in.',
            explain:
              'From now on every packet from the internet is compared with list 140, top to bottom.',
          },
          {
            device: 'guest',
            command: 'nc -z -w 1 10.80.2.80 22',
            why: 'Test the closed door: can the visitor still reach SSH on the web server?',
            explain:
              'The attempt fails: port 22 is not published, so the implicit deny drops it. A `curl http://10.80.2.80` from the visitor would still load the page.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-vpn',
        conceptId: 'w7-trust',
        prompt:
          'Example Ltd opens a branch office. Which technology lets the two sites exchange internal traffic safely across the internet?',
        answer: {
          type: 'choice',
          correct: 'vpn',
          options: [
            { id: 'vpn', text: 'A site-to-site VPN' },
            {
              id: 'nat',
              text: 'NAT',
              feedback: 'NAT translates addresses; it does not encrypt anything.',
            },
            {
              id: 'dmz',
              text: 'A second DMZ',
              feedback:
                'A DMZ separates zones at one site; it does not protect traffic in transit.',
            },
          ],
        },
        hints: [
          'The traffic must cross a network you do not control.',
          'It needs to be encrypted and authenticated in transit.',
          'Think of a tunnel between two routers.',
        ],
        explanation:
          'A site-to-site VPN builds an encrypted, authenticated tunnel between the two sites’ routers or firewalls; internal traffic travels inside it across the internet.',
      },
      {
        kind: 'question',
        id: 'q-zero-trust',
        conceptId: 'w7-trust',
        prompt:
          'An attacker phishes an office user and controls pc1. Which approach limits what pc1 can then reach inside?',
        answer: {
          type: 'choice',
          correct: 'zt',
          options: [
            { id: 'zt', text: 'Zero trust: every service checks who and what is asking' },
            {
              id: 'perimeter',
              text: 'A stronger perimeter firewall',
              feedback: 'The attacker is already inside the perimeter.',
            },
            {
              id: 'vpn',
              text: 'A VPN',
              feedback: 'A VPN protects traffic in transit, not services from an inside attacker.',
            },
          ],
        },
        hints: [
          'The perimeter has already been passed.',
          'Being “inside” should not be enough.',
          'Each request is verified on its own.',
        ],
        explanation:
          'With zero trust, being on the office network grants nothing by itself: each service authenticates the user and device and allows only what they need, so a compromised pc1 cannot reach everything.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain your DMZ rules and why the web server lives in its own segment.',
        rubric: [
          {
            idea: 'The internet may only start connections to port 80 on the web server',
            keywords: ['port 80', 'eq 80', 'www', 'only the website'],
          },
          {
            idea: 'Office replies allowed with established; everything else denied',
            keywords: ['established', 'implicit deny', 'replies'],
          },
          {
            idea: 'A hacked DMZ server cannot reach the office (containment)',
            keywords: ['contain', 'separate', 'blast radius', 'segment', 'cannot reach the office'],
          },
        ],
        modelAnswer:
          'ACL 140, inbound on the internet interface, permits new TCP connections only to 10.80.2.80 port 80 and established TCP to the office; everything else, including SSH to the web server and anything new towards the office, hits the implicit deny. The web server is in its own DMZ segment so that if it is compromised, the attacker is contained there instead of landing on the office LAN.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-dmz',
        conceptId: 'w7-dmz',
        title: 'Publish only port 80',
        objective:
          'From the internet, only the website in the DMZ may be reachable; office machines must keep working.',
        scenario: {
          seed: 72,
          devices: [
            { kind: 'host', id: 'pc1', ip: '10.7.10.10/24', gateway: '10.7.10.1' },
            {
              kind: 'host',
              id: 'web',
              ip: '10.7.20.80/24',
              gateway: '10.7.20.1',
              services: [
                { kind: 'http', body: '<h1>Welcome to Example Ltd</h1>' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
            {
              kind: 'host',
              id: 'ext',
              name: 'internet-host',
              ip: '203.0.113.50/24',
              gateway: '203.0.113.1',
              services: [{ kind: 'http', body: 'outside' }],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: {
                'Gi0/0': { ip: '10.7.10.1/24' },
                'Gi0/1': { ip: '10.7.20.1/24' },
                'Gi0/2': { ip: '203.0.113.1/24' },
              },
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'r1:Gi0/0' },
            { a: 'web:eth0', b: 'r1:Gi0/1' },
            { a: 'ext:eth0', b: 'r1:Gi0/2' },
          ],
        },
        consoles: ['pc1', 'ext', 'r1'],
        checks: [
          {
            type: 'http',
            from: 'ext',
            to: '10.7.20.80',
            contains: 'Welcome',
            description: 'the internet loads the public website',
          },
          {
            type: 'tcp-port',
            from: 'ext',
            to: '10.7.20.80',
            port: 22,
            expect: 'closed',
            description: 'the internet cannot reach the web server’s SSH',
          },
          {
            type: 'no-reach',
            from: 'ext',
            to: '10.7.10.10',
            description: 'the internet cannot reach the office',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '203.0.113.50',
            contains: 'outside',
            description: 'pc1 can still browse the internet',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '10.7.20.80',
            contains: 'Welcome',
            description: 'pc1 can still load the company website',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/2',
            direction: 'in',
            description: 'R1 filters traffic arriving from the internet',
          },
        ],
        hints: [
          'Write the policy down zone by zone first: what may the internet start, and what must only come back as a reply?',
          'Two permit entries are enough: new web connections to the one DMZ server and port, and established TCP to the office subnet. Apply the list where the internet enters R1.',
          'The first entry permits TCP from anywhere to host 10.7.20.80 on port 80; the second permits established TCP to 10.7.10.0 0.0.0.255. Apply it inbound on Gi0/2.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'access-list 110 permit tcp any host 10.7.20.80 eq 80' },
          {
            device: 'r1',
            command: 'access-list 110 permit tcp any 10.7.10.0 0.0.0.255 established',
          },
          { device: 'r1', command: 'interface Gi0/2' },
          { device: 'r1', command: 'ip access-group 110 in' },
        ],
        difficulty: 'medium',
        tags: ['acl', 'firewall'],
        minutes: 20,
        story:
          'Project ticket #714: the company website now lives in a DMZ. Only the site itself may be reachable from the internet, and the office must keep working normally.',
        start:
          'First, list what the internet can reach today. On `ext`, try `curl http://10.7.20.80` and `nc -z 10.7.20.80 22`, and ping the office PC at 10.7.10.10. Write down what works now and what should not.',
        writeup:
          'The internet-facing interface had no filter, so everything in the DMZ and office was exposed. An inbound ACL permits only `tcp any host 10.7.20.80 eq 80` to the web server plus established replies to the office network, and is applied with `ip access-group 110 in` on Gi0/2. Everything else hits the implicit deny. Lesson: a DMZ is only as good as the rules in front of it; publish exactly one service and let the default deny do the rest.',
      },
      {
        kind: 'lab',
        id: 'lab-shop',
        conceptId: 'w7-dmz',
        title: 'Open the shop',
        objective:
          'Launch the online shop: the internet loads it at http://198.51.100.10/ and reaches nothing else on that address (not SSH, not the database), while the office keeps browsing through the same router. Several parts of the launch are missing or wrong.',
        scenario: {
          seed: 757,
          devices: [
            { kind: 'host', id: 'pc1', ip: '10.70.10.10/24', gateway: '10.70.10.1' },
            {
              kind: 'host',
              id: 'shop',
              ip: '10.70.20.80/24',
              gateway: '10.70.20.1',
              services: [
                { kind: 'http', body: '<h1>Spring sale</h1>' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
                { kind: 'tcp', port: 3306, name: 'mysql' },
              ],
            },
            {
              kind: 'host',
              id: 'ext',
              name: 'internet-host',
              ip: '198.51.100.200/24',
              services: [{ kind: 'http', body: 'isp portal' }],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'EDGE',
              interfaces: {
                'Gi0/0': { ip: '10.70.10.1/24' },
                'Gi0/1': { ip: '10.70.20.1/24' },
                'Gi0/2': { ip: '198.51.100.10/24' },
              },
              config: [
                'access-list 1 permit 10.70.10.0 0.0.0.255',
                'access-list 150 permit tcp any host 10.70.20.80 eq 80',
                'interface Gi0/0',
                'ip nat inside',
                'interface Gi0/2',
                'ip nat outside',
                'ip access-group 150 in',
                'exit',
                'ip nat inside source list 1 interface Gi0/2 overload',
              ],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'r1:Gi0/0' },
            { a: 'shop:eth0', b: 'r1:Gi0/1' },
            { a: 'ext:eth0', b: 'r1:Gi0/2' },
          ],
        },
        consoles: ['ext', 'pc1', 'shop', 'r1'],
        checks: [
          {
            type: 'http',
            from: 'ext',
            to: '198.51.100.10',
            contains: 'Spring',
            description: 'the internet loads the shop',
          },
          {
            type: 'tcp-port',
            from: 'ext',
            to: '198.51.100.10',
            port: 22,
            expect: 'closed',
            description: 'the internet cannot reach the shop’s SSH',
          },
          {
            type: 'tcp-port',
            from: 'ext',
            to: '198.51.100.10',
            port: 3306,
            expect: 'closed',
            description: 'the internet cannot reach the shop’s database',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '198.51.100.200',
            contains: 'isp',
            description: 'the office still browses the internet',
          },
          {
            type: 'nat-translates',
            routerId: 'r1',
            insideIp: '10.70.10.10',
            description: 'EDGE translates the office',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/2',
            direction: 'in',
            description: 'EDGE filters what arrives from the internet',
          },
        ],
        hints: [
          'Follow one customer packet through EDGE in order: it arrives on Gi0/2, the inbound access list looks at it, then NAT may rewrite its destination, then it is routed. At each step, what address does the packet carry? Then follow the reply back out, and do the same for the office’s browsing.',
          'Four gaps: nothing forwards port 80 of 198.51.100.10 to the shop; the shop’s interface has no NAT role, so its replies leave untranslated; the inbound list names the shop’s private address, but it runs before NAT and only ever sees the public one; and the list permits no replies, which breaks the office’s browsing.',
          'Rewrite list 150 against the public address: permit TCP to host 198.51.100.10 port 80, and permit established TCP to host 198.51.100.10. Add a static TCP entry from 10.70.20.80 port 80 to 198.51.100.10 port 80, and mark Gi0/1 as NAT inside.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'no access-list 150' },
          { device: 'r1', command: 'access-list 150 permit tcp any host 198.51.100.10 eq 80' },
          {
            device: 'r1',
            command: 'access-list 150 permit tcp any host 198.51.100.10 established',
          },
          {
            device: 'r1',
            command: 'ip nat inside source static tcp 10.70.20.80 80 198.51.100.10 80',
          },
          { device: 'r1', command: 'interface Gi0/1' },
          { device: 'r1', command: 'ip nat inside' },
        ],
        difficulty: 'hard',
        tags: ['nat', 'acl', 'firewall', 'dmz'],
        minutes: 35,
        story:
          'Launch day, 08:00: marketing has already emailed every customer the shop link, http://198.51.100.10/. The shop server sits in the DMZ behind EDGE, which also connects the office to the internet with its only public address. The firewall rules were “prepared last week”. The shop is unreachable, and since the rules went live this morning, the office cannot browse either.',
        start:
          'From ext, try the shop on port 80. From pc1, try ext’s page. Then read EDGE’s configuration, NAT table and access-list counters, and write down what is there and what a working launch needs.',
        writeup:
          'Four faults across NAT and filtering. (1) No static PAT published the shop, so port 80 of the public address went nowhere; `ip nat inside source static tcp 10.70.20.80 80 198.51.100.10 80` fixes that. (2) Gi0/1 had no NAT role, so the shop’s replies would leave with its private address; `ip nat inside` on Gi0/1. (3) The inbound list permitted 10.70.20.80, but an inbound ACL on the outside interface runs before NAT and only sees the public destination, so it had to be rewritten for 198.51.100.10. (4) It permitted no replies, so the office’s PAT traffic died on the way back; `permit tcp any host 198.51.100.10 established` restores it. Everything else (SSH, MySQL) hits the implicit deny. Lesson: on an edge router, know the order of operations, and write each rule for the address the packet carries at that moment.',
      },
    ],
  },
  {
    id: 'w7-m3-ids',
    worldId: 'w7',
    title: 'Writing IDS Rules',
    summary: 'Someone probes the server’s SSH port. Teach the sensor to notice.',
    minutes: 20,
    goals: [
      'You will be able to explain what an intrusion detection system (IDS) does, and what it cannot do.',
      'You will be able to read and write a simple IDS rule.',
      'You will be able to check alerts after traffic has passed.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-ids',
        conceptId: 'w7-ids',
        title: 'How an IDS sees attacks',
        cards: [
          {
            text: 'Why this matters: a camera in a shop does not stop a thief. But it tells you that something is happening, and who did it. An **IDS** is a camera for network traffic. In this mission you teach it what to look for.',
          },
          {
            text: 'An **[[intrusion detection system (IDS)|ids]]** watches traffic and raises an **alert** when it matches a rule. It never blocks: it is an alarm, not a lock. An **[[IPS|ips]]** (intrusion prevention system) sits inline and can drop traffic.',
            check: {
              prompt: 'Which device could stop a matching packet from reaching the server?',
              options: [
                {
                  id: 'mirror',
                  text: 'An IDS on a mirror port',
                  feedback:
                    'A mirror port only receives copies; the original packets are already on their way.',
                },
                {
                  id: 'inline',
                  text: 'An IPS placed inline',
                },
              ],
              correct: 'inline',
              why: 'Only a device that traffic must pass through can drop it. An IDS on a mirror port sees copies.',
            },
          },
          {
            text: 'Here `ids1` sits on a **[[mirror port]]**: the switch sends it a copy of every frame to and from the server srv (`10.7.30.80`). The originals still reach srv untouched.',
            widget: {
              kind: 'packet-walk',
              nodes: ['laptop-x', 'sw1', 'srv', 'ids1'],
              hops: [
                {
                  at: 0,
                  label: 'Probe sent',
                  text: 'laptop-x sends a TCP SYN to srv.',
                },
                {
                  at: 1,
                  label: 'Switch copies',
                  text: 'sw1 forwards the frame to srv and sends a copy out of the mirror port.',
                },
                {
                  at: 2,
                  label: 'Delivered',
                  text: 'srv receives the original, exactly as if no sensor existed.',
                },
                {
                  at: 3,
                  label: 'Inspected',
                  text: 'ids1 compares the copy with its rules. With no rules loaded, it stays silent.',
                },
              ],
            },
          },
          {
            text: 'Rules follow the **[[Snort|snort rule]]** format: `alert <proto> <src> <sport> -> <dst> <dport> (msg:"..."; flags:S; sid:<number>;)`. Open each part of this example rule.',
            widget: {
              kind: 'header',
              title: 'An example rule (not your lab)',
              fields: [
                {
                  name: 'Action',
                  value: 'alert',
                  text: 'What to do on a match. An IDS only raises alerts.',
                },
                {
                  name: 'Protocol',
                  value: 'tcp',
                  text: 'Which protocol to inspect: `tcp`, `udp`, `icmp` or `ip`.',
                },
                {
                  name: 'Source',
                  value: 'any any',
                  text: 'Source address and port. `any` matches everything.',
                },
                {
                  name: 'Direction',
                  value: '->',
                  text: 'From the source on the left to the destination on the right.',
                },
                {
                  name: 'Destination',
                  value: '10.9.0.5 23',
                  text: 'The address and port to watch: here, telnet on one server.',
                  size: 2,
                },
                {
                  name: 'Options',
                  value: '(msg:"..."; flags:S; sid:1000001;)',
                  text: '`msg` is the alert text, `flags:S` matches packets with only SYN set (new connection attempts), and `sid` is the rule’s unique number.',
                  size: 3,
                },
              ],
            },
          },
          {
            text: 'On the sensor, `ids add <rule>` loads a rule, `ids rules` lists them and `ids alerts` shows what fired. Each rule needs its own **[[sid]]** (signature id), so every alert can be traced to the rule behind it.',
          },
          {
            text: 'A rule only sees traffic that arrives **after** it is added: an IDS cannot alert on the past. Probes arrive every few hundred milliseconds, and simulated time only moves while a command waits for the network.',
            check: {
              prompt: 'You add a rule and immediately run `ids alerts`. The list is empty. Why?',
              options: [
                {
                  id: 'wrong',
                  text: 'The rule must be wrong',
                  feedback:
                    'Maybe, but you cannot tell yet: no new traffic has passed since you added it.',
                },
                {
                  id: 'time',
                  text: 'No time has passed, so no new probes arrived',
                },
              ],
              correct: 'time',
              why: 'Let a few seconds pass, for example with a `ping -c 5`, and then read the alerts again.',
            },
          },
          {
            text: 'Watch an IDS raise an alert. The sensor `sensor7` gets a copy of every frame to and from the server `srv7`. It has one rule: alert on new telnet connections (port 23) to `10.70.30.80`. A scanner is about to knock on several ports. Watch the copies reach the sensor, then read its alerts.',
            widget: {
              kind: 'scenario',
              title: 'A rule fires',
              scenario: {
                seed: 721,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw7',
                  },
                  {
                    kind: 'host',
                    id: 'srv7',
                    ip: '10.70.30.80/24',
                    services: [
                      {
                        kind: 'tcp',
                        port: 23,
                        name: 'telnet',
                        banner: 'Ubuntu 24.04 LTS login:',
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'scanner',
                    ip: '10.70.30.66/24',
                  },
                  {
                    kind: 'host',
                    id: 'sensor7',
                    ip: '10.70.30.99/24',
                    ids: {
                      watch: ['srv7'],
                      rules: [
                        'alert tcp any any -> 10.70.30.80 23 (msg:"Telnet attempt"; flags:S; sid:1000101;)',
                      ],
                    },
                  },
                ],
                links: [
                  {
                    a: 'srv7:eth0',
                    b: 'sw7:Fa0/1',
                  },
                  {
                    a: 'scanner:eth0',
                    b: 'sw7:Fa0/2',
                  },
                  {
                    a: 'sensor7:eth0',
                    b: 'sw7:Fa0/3',
                  },
                ],
                attacks: [
                  {
                    kind: 'port-scan',
                    from: 'scanner',
                    target: '10.70.30.80',
                    ports: [22, 23, 80],
                    startMs: 300,
                    delayMs: 300,
                  },
                ],
              },
              beats: [
                {
                  device: 'sensor7',
                  command: 'ids rules',
                  caption:
                    'First, the rule the sensor has loaded. It watches for packets with only SYN set (a new connection) going to port 23.',
                },
                {
                  device: 'sensor7',
                  command: 'sleep 2',
                  caption:
                    'Time passes and the scanner sends SYNs to ports 22, 23 and 80. The server answers each one. The sensor sees copies of everything, but stays silent unless a packet matches its rule.',
                },
                {
                  device: 'sensor7',
                  command: 'ids alerts',
                  caption:
                    'One alert: the SYN to port 23 matched. The probes to ports 22 and 80 matched no rule, so they raised nothing. Note: the scan still reached the server. An IDS reports; it does not block.',
                },
              ],
              watch: [
                {
                  device: 'sw7',
                  table: 'mac',
                },
              ],
            },
          },
          {
            text: 'Recap: an **IDS** watches copies of traffic and raises an **alert** when a packet matches a rule. It never blocks traffic. A rule says what to match: protocol, addresses, ports, and options like `flags:S` (new connections only). Each rule has its own `sid`. Rules only see traffic that arrives after you add them, so let time pass before you read `ids alerts`.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-ids',
        conceptId: 'w7-ids',
        title: 'Try it: write a rule and see it fire',
        objective:
          'Teach the sensor to alert on new web connections to the server 10.70.31.80, make some traffic, and read the alert.',
        scenario: {
          seed: 722,
          devices: [
            {
              kind: 'switch',
              id: 'sw7',
            },
            {
              kind: 'host',
              id: 'pc7',
              ip: '10.70.31.10/24',
            },
            {
              kind: 'host',
              id: 'web7',
              ip: '10.70.31.80/24',
              services: [
                {
                  kind: 'http',
                  body: 'staff portal',
                },
              ],
            },
            {
              kind: 'host',
              id: 'sensor7',
              ip: '10.70.31.99/24',
              ids: {
                watch: ['web7'],
              },
            },
          ],
          links: [
            {
              a: 'pc7:eth0',
              b: 'sw7:Fa0/1',
            },
            {
              a: 'web7:eth0',
              b: 'sw7:Fa0/2',
            },
            {
              a: 'sensor7:eth0',
              b: 'sw7:Fa0/3',
            },
          ],
        },
        consoles: ['sensor7', 'pc7'],
        tasks: [
          {
            device: 'sensor7',
            command: 'ids rules',
            why: 'First find out what the sensor already looks for.',
            explain:
              'The list is empty. With no rules, the sensor sees every copy but never raises an alert.',
          },
          {
            device: 'sensor7',
            command:
              'ids add alert tcp any any -> 10.70.31.80 80 (msg:"New web connection"; flags:S; sid:1000102;)',
            why: 'Add a rule that alerts on every **new** web connection (port 80) to the server.',
            explain:
              'Read the rule from left to right: `alert` on `tcp`, from any address and port, `->` to 10.70.31.80 port 80. `flags:S` keeps only first packets. `msg` is the alert text and `sid` its number.',
          },
          {
            device: 'pc7',
            command: 'curl http://10.70.31.80',
            why: 'Make some traffic that the rule should catch: pc7 opens the staff portal.',
            explain:
              'The page loads. The IDS did not slow it down or stop it: it only received a copy.',
          },
          {
            device: 'sensor7',
            command: 'ids alerts',
            why: 'Now check whether the rule fired.',
            explain:
              'One alert with your `msg` text and `sid:1000102`, from pc7’s address to 10.70.31.80 port 80. One connection, one alert, because only the first packet had SYN alone.',
          },
          {
            device: 'sensor7',
            command: 'tcpdump -c 5 tcp port 80',
            why: 'Look at the packets behind the alert.',
            explain:
              'The first line is the SYN that matched. The rest of the conversation (SYN-ACK, ACK and data) did not match `flags:S`, so it raised no extra alerts.',
            accept: ['tcpdump tcp port 80', 'tcpdump -c 5 port 80'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-ids-sid',
        missionOnly: true,
        conceptId: 'w7-ids',
        prompt:
          'Why does the rule in the Try it use flags:S instead of matching every TCP segment to port 80?',
        answer: {
          type: 'choice',
          correct: 'once',
          options: [
            { id: 'once', text: 'So each connection attempt alerts once, not every packet' },
            {
              id: 'faster',
              text: 'So the server answers faster',
              feedback: 'The IDS does not touch the traffic at all.',
            },
            {
              id: 'required',
              text: 'Rules without flags are invalid',
              feedback: 'flags is optional; without it the rule matches every segment.',
            },
          ],
        },
        hints: [
          'How many segments does one web page download have?',
          'Which segment starts a connection?',
          'Think about alert fatigue.',
        ],
        explanation:
          'A busy web or SSH session has thousands of segments. Matching only the SYN alerts once per connection attempt, which is what an analyst wants to see — too many alerts and real ones get missed.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain how you chose what your rule matches, and what the IDS can and cannot do.',
        rubric: [
          {
            idea: 'The rule targets new connections (SYN) to one service on one server',
            keywords: ['port 80', 'port 22', 'syn', 'one server', 'connection attempt'],
          },
          {
            idea: 'Rule: TCP to the server port 22 with flags:S',
            keywords: ['flags:s', 'flags', 'alert tcp', 'sid'],
          },
          {
            idea: 'The IDS only detects; it does not block',
            keywords: ['only detects', 'does not block', 'cannot block', 'alert only', 'firewall'],
          },
        ],
        modelAnswer:
          'In the Try it the sensor had no rules, so it saw everything and reported nothing. I added `alert tcp any any -> 10.70.31.80 80 (msg:"New web connection"; flags:S; sid:1000102;)`. It matches only the first packet of each new web connection to that one server, so pc7’s page load raised exactly one alert instead of one per packet. The IDS only reports: the traffic reached the server unchanged. Stopping an attack is the job of a firewall rule, an IPS, or a person acting on the alert.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-ids',
        conceptId: 'w7-ids',
        title: 'Alert on SSH probes',
        objective:
          'Make ids1 raise an alert about the host that is probing the server’s SSH port, without alerting on normal users.',
        scenario: {
          seed: 73,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '10.7.30.10/24' },
            { kind: 'host', id: 'intruder', name: 'laptop-x', ip: '10.7.30.66/24' },
            { kind: 'host', id: 'ids1', ip: '10.7.30.99/24', ids: { watch: ['srv'] } },
            {
              kind: 'host',
              id: 'srv',
              ip: '10.7.30.80/24',
              services: [
                { kind: 'http', body: 'server' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'intruder:eth0', b: 'sw1:Fa0/2' },
            { a: 'ids1:eth0', b: 'sw1:Fa0/3' },
            { a: 'srv:eth0', b: 'sw1:Fa0/4' },
          ],
          attacks: [
            {
              kind: 'port-scan',
              from: 'intruder',
              target: '10.7.30.80',
              ports: [21, 22, 23, 22, 80, 22, 443, 22, 3389, 22, 8080, 22, 25, 22, 110, 22],
              startMs: 500,
              delayMs: 300,
            },
          ],
        },
        consoles: ['pc1', 'ids1', 'srv'],
        checks: [
          {
            type: 'ids-alert',
            sensor: 'ids1',
            src: '10.7.30.66',
            description: 'ids1 alerted about the prober',
          },
          {
            type: 'ids-alert',
            sensor: 'ids1',
            src: '10.7.30.10',
            expect: 'none',
            description: 'ids1 raised no alert about pc1',
          },
        ],
        hints: [
          'Start with `ids rules` and `ids alerts` on ids1, then capture on ids1 to see what reaches the server. Which port is being probed again and again?',
          'A good rule matches TCP to the server’s SSH port with only the SYN flag set, so each connection attempt alerts once. Give it a message and a sid of 1000000 or more.',
          'Add an alert rule for tcp from any to 10.7.30.80 port 22 with flags:S, then let a few seconds pass with a ping and check the alerts.',
        ],
        solution: [
          {
            device: 'ids1',
            command:
              'ids add alert tcp any any -> 10.7.30.80 22 (msg:"SSH connection attempt"; flags:S; sid:1000010;)',
          },
          { device: 'pc1', command: 'ping -c 5 10.7.30.80' },
        ],
        difficulty: 'easy',
        tags: ['ids', 'capture', 'attack'],
        minutes: 10,
        story:
          'SOC ticket #731: someone keeps knocking on the server’s SSH port. The sensor ids1 is watching the segment but has stayed silent. Make it speak up, without flooding the team with false alarms.',
        start:
          'First, look at what the sensor sees. On `ids1`, run `ids rules` (it is empty), then `sleep 3` to let time pass, then `tcpdump` to list the frames that reached srv. Look for one address that knocks on many ports.',
        writeup:
          'The sensor had no rule for SSH probes. A rule like `alert tcp any any -> 10.7.30.80 22 (msg:"SSH probe"; threshold ...)` with a per-source threshold catches repeated attempts from the prober but not a normal user’s single login; letting time pass (for example `ping -c 5`) lets the probes arrive. `ids alerts` then shows the alert. Lesson: IDS rules need thresholds tuned to behaviour, otherwise they either miss scans or bury analysts in noise.',
      },
    ],
  },
  {
    id: 'w7-m4-portsec',
    worldId: 'w7',
    title: 'Locking Down the Switch',
    summary: 'Something empties the DHCP pool. Make the switch refuse invented MAC addresses.',
    minutes: 20,
    goals: [
      'You will be able to explain how one machine can pretend to be many (DHCP starvation).',
      'You will be able to turn on port security on a switch port.',
      'You will be able to read port-security status and recognise an err-disabled port.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-portsec',
        conceptId: 'w7-l2sec',
        title: 'Port security',
        cards: [
          {
            text: 'Why this matters: imagine a ticket machine that gives one free ticket per person. One person keeps changing hats and takes every ticket, so nobody else gets one. On a network, one computer can pretend to be dozens of computers. A desk socket normally serves **one** computer, and the switch can enforce that.',
          },
          {
            text: 'A switch learns every source MAC it sees and records it in its **MAC address table**. It never asks whether one port should really have that many devices.',
            widget: {
              kind: 'table',
              title: 'sw1’s MAC table during an attack',
              columns: ['Port', 'MAC address', 'Comment'],
              rows: [
                {
                  cells: ['Fa0/1', 'aa:bb:cc:00:00:10', 'one PC'],
                  text: 'Normal: one PC on one desk socket.',
                },
                {
                  cells: ['Fa0/5', '02:00:00:00:00:01', 'invented'],
                  text: 'The guest desk port learns a new MAC…',
                },
                {
                  cells: ['Fa0/5', '02:00:00:00:00:02', 'invented'],
                  text: '…and another…',
                },
                {
                  cells: ['Fa0/5', '02:00:00:00:00:03', 'invented'],
                  text: '…and dozens more, all invented. The switch accepts every one.',
                },
              ],
            },
          },
          {
            text: '**[[DHCP starvation|dhcp starvation]]** abuses that: one machine pretends to be dozens of new clients, each with an invented MAC. Each fake request takes a lease until R1’s small pool is empty, and real clients get nothing.',
            widget: {
              kind: 'packet-walk',
              nodes: ['guest-desk', 'sw1', 'r1', 'pc2'],
              hops: [
                {
                  at: 0,
                  label: 'Fake Discovers',
                  text: 'guest-desk sends DHCP Discovers from many invented MACs.',
                },
                {
                  at: 2,
                  label: 'Pool drained',
                  text: 'R1 leases an address to each fake client until none is left.',
                },
                {
                  at: 3,
                  label: 'Real client fails',
                  text: 'pc2 asks for an address and gets no Offer at all.',
                },
              ],
            },
          },
          {
            text: '**[[Port security|port security]]** limits how many MAC addresses a port accepts. The default maximum is **1**. In interface mode, `switchport port-security` turns it on and `switchport port-security maximum <n>` changes the limit.',
            check: {
              prompt: 'Why is a maximum of 1 a sensible default for an office access port?',
              options: [
                {
                  id: 'desk',
                  text: 'One desk socket normally serves one computer',
                },
                {
                  id: 'hw',
                  text: 'A switch can only store one MAC per port',
                  feedback:
                    'Without port security a switch happily learns many MACs per port; that is exactly the weakness.',
                },
              ],
              correct: 'desk',
              why: 'Anything beyond one device on a desk socket is unusual, so it is worth stopping by default.',
            },
          },
          {
            text: 'When a port sees one MAC too many, the **[[violation mode]]** decides what happens (`switchport port-security violation shutdown|restrict|protect`).',
            widget: {
              kind: 'table',
              title: 'Violation modes',
              columns: ['Mode', 'Extra frames', 'Counted', 'Port'],
              rows: [
                {
                  cells: ['shutdown', 'dropped', 'yes', 'err-disabled'],
                  text: 'The default. The whole port shuts itself down until an administrator re-enables it.',
                },
                {
                  cells: ['restrict', 'dropped', 'yes', 'stays up'],
                  text: 'Frames from extra MACs are dropped and each violation is counted.',
                },
                {
                  cells: ['protect', 'dropped', 'no', 'stays up'],
                  text: 'Frames from extra MACs are dropped silently.',
                },
              ],
            },
          },
          {
            text: 'In the **Try it** you will switch on port security yourself and read its status. Remember the order in real life: protect the ports **first**, because an attack starts the moment someone plugs in.',
          },
          {
            text: 'Watch port security stop an attack. Port `Fa0/3` on switch sw6 has port security switched on (maximum 1 MAC address). The `visitor` laptop on that port starts asking for DHCP leases from invented MAC addresses. Watch the switch MAC table and what happens to the port.',
            widget: {
              kind: 'scenario',
              title: 'One MAC too many',
              scenario: {
                seed: 741,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw6',
                    name: 'SW6',
                    config: ['interface Fa0/3', 'switchport port-security', 'exit'],
                  },
                  {
                    kind: 'host',
                    id: 'pca',
                    ip: '10.76.0.10/24',
                    gateway: '10.76.0.1',
                  },
                  {
                    kind: 'host',
                    id: 'visitor',
                  },
                  {
                    kind: 'router',
                    id: 'r6',
                    name: 'R6',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.76.0.1/24',
                      },
                    },
                    config: [
                      'ip dhcp excluded-address 10.76.0.1 10.76.0.240',
                      'ip dhcp pool OFFICE',
                      'network 10.76.0.0 255.255.255.0',
                      'default-router 10.76.0.1',
                      'exit',
                    ],
                  },
                ],
                links: [
                  {
                    a: 'pca:eth0',
                    b: 'sw6:Fa0/1',
                  },
                  {
                    a: 'visitor:eth0',
                    b: 'sw6:Fa0/3',
                  },
                  {
                    a: 'r6:Gi0/0',
                    b: 'sw6:Fa0/8',
                  },
                ],
                attacks: [
                  {
                    kind: 'dhcp-starvation',
                    from: 'visitor',
                    count: 5,
                    startMs: 200,
                    delayMs: 200,
                  },
                ],
              },
              beats: [
                {
                  device: 'pca',
                  command: 'sleep 2',
                  caption:
                    'Time passes. The visitor sends a DHCP request from an invented MAC. The switch learns it: one MAC on Fa0/3 is allowed. Then a request from a second invented MAC arrives. That is one too many, so the switch shuts the port.',
                },
                {
                  device: 'sw6',
                  command: 'show port-security',
                  caption:
                    'The switch reports Fa0/3: maximum 1 address, and a security violation was counted.',
                },
                {
                  device: 'sw6',
                  command: 'show interfaces status',
                  caption:
                    'Fa0/3 is now `err-disabled`: the switch turned the port off by itself. The other invented requests never reached the router.',
                },
              ],
              watch: [
                {
                  device: 'sw6',
                  table: 'mac',
                },
              ],
            },
          },
          {
            text: 'Recap: a switch learns every MAC address it sees, so one machine can pretend to be many. **DHCP starvation** uses that to empty the address pool. **Port security** limits how many MAC addresses a port accepts (1 by default). On a violation the default mode, `shutdown`, puts the port in the `err-disabled` state until an administrator brings it back.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-portsec',
        conceptId: 'w7-l2sec',
        title: 'Try it: protect a switch port',
        objective: 'Switch on port security for the desk port Fa0/4 on sw6, then check its status.',
        scenario: {
          seed: 742,
          devices: [
            {
              kind: 'switch',
              id: 'sw6',
              name: 'SW6',
            },
            {
              kind: 'host',
              id: 'pca',
              ip: '10.76.0.10/24',
              gateway: '10.76.0.1',
            },
            {
              kind: 'host',
              id: 'pcb',
              ip: '10.76.0.11/24',
              gateway: '10.76.0.1',
            },
            {
              kind: 'router',
              id: 'r6',
              name: 'R6',
              interfaces: {
                'Gi0/0': {
                  ip: '10.76.0.1/24',
                },
              },
              config: [
                'ip dhcp excluded-address 10.76.0.1 10.76.0.240',
                'ip dhcp pool OFFICE',
                'network 10.76.0.0 255.255.255.0',
                'default-router 10.76.0.1',
                'exit',
              ],
            },
          ],
          links: [
            {
              a: 'pca:eth0',
              b: 'sw6:Fa0/1',
            },
            {
              a: 'pcb:eth0',
              b: 'sw6:Fa0/4',
            },
            {
              a: 'r6:Gi0/0',
              b: 'sw6:Fa0/8',
            },
          ],
        },
        consoles: ['sw6', 'pcb'],
        tasks: [
          {
            device: 'sw6',
            command: 'show port-security',
            why: 'First find out which ports are protected today.',
            explain:
              'No port is listed: port security is off everywhere, so any port accepts any number of MAC addresses.',
            accept: ['sh port-security', 'show port-sec'],
          },
          {
            device: 'sw6',
            command: 'configure terminal',
            why: 'Port security is a setting, so enter configuration mode.',
            explain: 'The prompt shows `SW6(config)#`.',
            accept: ['conf t', 'config t', 'configure t'],
          },
          {
            device: 'sw6',
            command: 'interface Fa0/4',
            why: 'pcb sits on Fa0/4. Settings you type next apply to that port only.',
            explain: 'The prompt shows `SW6(config-if)#`.',
            accept: ['int fa0/4', 'int Fa0/4', 'interface fa0/4'],
          },
          {
            device: 'sw6',
            command: 'switchport port-security',
            why: 'Switch on port security with the defaults: maximum 1 MAC, violation mode shutdown.',
            explain:
              'No message means it worked. The first MAC address seen on Fa0/4 becomes its only allowed address.',
          },
          {
            device: 'sw6',
            command: 'end',
            why: 'Go back to the normal (exec) prompt to check your work.',
            explain: 'The prompt shows `SW6#` again.',
          },
          {
            device: 'sw6',
            command: 'show port-security',
            why: 'Check the result.',
            explain:
              'Fa0/4 is now listed with a maximum of 1 address and no violations. One desk, one computer.',
            accept: ['sh port-security', 'show port-sec'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-errdisabled',
        missionOnly: true,
        conceptId: 'w7-l2sec',
        prompt:
          'In the animation, `show interfaces status` on sw6 listed Fa0/3 with which status? (as the switch prints it)',
        answer: {
          type: 'text',
          accept: ['err-disabled', 'errdisabled', 'err disabled'],
          misconceptions: [
            {
              match: ['disabled', 'down'],
              feedback:
                'Close — but the switch uses a special status for ports it shut down itself.',
            },
          ],
        },
        hints: [
          'The switch shut the port down itself, not an administrator.',
          'The status names the reason: an error.',
          'Look at the visitor’s port, Fa0/3, in the status list.',
        ],
        explanation:
          'A security violation puts the port into err-disabled state. It stays down until an administrator shuts it and enables it again — ideally after finding out who plugged in what.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain how the starvation attack worked and how port security stopped it.',
        rubric: [
          {
            idea: 'Many invented MAC addresses requested leases until the pool was empty',
            keywords: ['fake mac', 'invented mac', 'many mac', 'starvation', 'empty', 'exhaust'],
          },
          {
            idea: 'Port security allows one MAC per port',
            keywords: ['port-security', 'port security', 'one mac', 'maximum'],
          },
          {
            idea: 'The violation err-disabled the attacker’s port',
            keywords: ['err-disabled', 'errdisable', 'shut down', 'violation'],
          },
        ],
        modelAnswer:
          'A single machine sent DHCP requests from many invented MAC addresses, each taking one address from the small pool, so real clients would find the pool empty. With port security (maximum 1) on the access ports, the first invented MAC became the port’s only allowed address. The second one was a violation and err-disabled the port, so the attack stopped after one lease and real clients could still get addresses.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-portsec',
        conceptId: 'w7-l2sec',
        title: 'Secure the access ports',
        objective:
          'Turn on port security on sw1’s access ports Fa0/1, Fa0/2 and Fa0/5 (one MAC each), and get pc2 an address by DHCP.',
        scenario: {
          seed: 74,
          devices: [
            {
              kind: 'switch',
              id: 'sw1',
            },
            { kind: 'host', id: 'pc1', ip: '10.7.40.10/24', gateway: '10.7.40.1' },
            { kind: 'host', id: 'pc2' },
            { kind: 'host', id: 'guest', name: 'guest-desk', ip: '10.7.40.66/24' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.7.40.1/24' } },
              config: [
                'ip dhcp excluded-address 10.7.40.1 10.7.40.249',
                'ip dhcp pool LAN',
                'network 10.7.40.0 255.255.255.0',
                'default-router 10.7.40.1',
                'exit',
              ],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
            { a: 'guest:eth0', b: 'sw1:Fa0/5' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
          ],
          attacks: [{ kind: 'dhcp-starvation', from: 'guest', count: 10 }],
        },
        consoles: ['pc2', 'sw1', 'r1'],
        checks: [
          {
            type: 'port-security',
            switchId: 'sw1',
            port: 'Fa0/1',
            maximum: 1,
            description: 'Fa0/1 accepts a single MAC address',
          },
          {
            type: 'port-security',
            switchId: 'sw1',
            port: 'Fa0/2',
            maximum: 1,
            description: 'Fa0/2 accepts a single MAC address',
          },
          {
            type: 'port-security',
            switchId: 'sw1',
            port: 'Fa0/5',
            maximum: 1,
            description: 'Fa0/5 accepts a single MAC address',
          },
          {
            type: 'dhcp-leased',
            host: 'pc2',
            subnet: '10.7.40.0/24',
            description: 'pc2 leased an address',
          },
        ],
        hints: [
          'Look at `show ip dhcp pool` and `show ip dhcp binding` on R1: how many addresses can the pool hand out at all?',
          'The protection lives on the switch, one access port at a time, and the default allows a single MAC. Enable it on all three ports before pc2 asks again.',
          'In interface mode on sw1, enable port security on Fa0/1, Fa0/2 and Fa0/5; then request an address on pc2 and look at show port-security.',
        ],
        solution: [
          { device: 'sw1', command: 'conf t' },
          { device: 'sw1', command: 'interface Fa0/1' },
          { device: 'sw1', command: 'switchport port-security' },
          { device: 'sw1', command: 'interface Fa0/2' },
          { device: 'sw1', command: 'switchport port-security' },
          { device: 'sw1', command: 'interface Fa0/5' },
          { device: 'sw1', command: 'switchport port-security' },
          { device: 'pc2', command: 'dhclient' },
        ],
        difficulty: 'medium',
        tags: ['port-security', 'switching', 'dhcp'],
        minutes: 15,
        story:
          'Ticket #740: Last week someone exhausted the DHCP pool from a desk port. Lock down sw1’s access ports so each desk can hold only one device, then get pc2 back online.',
        start:
          'First, look before you touch anything. On sw1, run `show mac address-table` and `show port-security` to see which ports exist and which are protected. Do not let time pass yet: the attack starts as soon as it does.',
        writeup:
          'Without port security, one port can present thousands of fake MAC addresses, which is how DHCP starvation empties a pool. Enabling `switchport port-security` (one MAC by default) on Fa0/1, Fa0/2 and Fa0/5 limits each desk port; `show port-security` confirms it, and violating ports go err-disabled. pc2 then renews with `dhclient`. Lesson: access-port hardening stops whole classes of layer-2 attacks at the edge.',
      },
    ],
  },
  {
    id: 'w7-m5-boss',
    worldId: 'w7',
    title: 'Boss: Harden the Office',
    summary: 'Firewall, DMZ, IDS and port security — all at once, before the scanner comes back.',
    minutes: 35,
    goals: [
      'You will be able to combine firewall rules, IDS alerts and port security.',
      'You will be able to explain defense in depth: several layers, each covering a different risk.',
      'You will be able to check each layer with its own command.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-audit',
        conceptId: 'w7-firewall',
        title: 'Audit day: the plan',
        cards: [
          {
            text: 'Why this matters: a bank does not trust one lock. It has a locked door, cameras, a vault, and staff badges. If one of them fails, the others still protect the money. A network is protected the same way, in layers.',
          },
          {
            text: 'Example Ltd failed its security audit. R1 joins three zones with no filtering: the office (`Gi0/0`, `10.7.50.0/24`, behind sw1), the DMZ with the public web server (`Gi0/1`, `10.7.60.0/24`) and the internet (`Gi0/2`, `203.0.113.0/24`). An internet host keeps scanning the web server.',
          },
          {
            text: 'The auditors gave a list. Each requirement belongs to a different layer, and each layer has its own tool.',
            widget: {
              kind: 'table',
              title: 'Audit requirements',
              columns: ['Requirement', 'Layer', 'Tool'],
              rows: [
                {
                  cells: [
                    'Website reachable from the internet, port 80 only',
                    'Network',
                    'Extended ACL, inbound on the internet interface',
                  ],
                  text: 'Publish one service and nothing else in the DMZ.',
                },
                {
                  cells: [
                    'Office unreachable from outside, but able to use the website',
                    'Network',
                    'Replies allowed with `established`',
                  ],
                  text: 'New connections from outside are dropped; answers to the office’s own connections pass.',
                },
                {
                  cells: [
                    'Alert when someone outside tries the web server’s SSH port',
                    'Detection',
                    'IDS rule on ids1, which sees everything through R1',
                  ],
                  text: 'Blocked attempts are still worth knowing about.',
                },
                {
                  cells: [
                    'Only known devices on Fa0/1 and Fa0/2',
                    'Layer 2',
                    'Port security on sw1',
                  ],
                  text: 'Stops a stranger’s laptop or a MAC flood on the office ports.',
                },
              ],
            },
          },
          {
            text: 'This is **[[defense in depth]]**: several independent layers, so one mistake does not open everything. The firewall blocks, the IDS notices what is tried, and port security guards the wires inside.',
            check: {
              prompt: 'A visitor plugs a laptop into an office socket. Which layer stops it?',
              options: [
                {
                  id: 'acl',
                  text: 'The internet ACL',
                  feedback:
                    'That ACL filters traffic arriving on the internet interface; a laptop inside the office never crosses it.',
                },
                {
                  id: 'portsec',
                  text: 'Port security on the access ports',
                },
                {
                  id: 'ids',
                  text: 'The IDS',
                  feedback: 'An IDS only raises alerts; it never stops traffic.',
                },
              ],
              correct: 'portsec',
              why: 'Port security works where the laptop connects: the switch port itself.',
            },
          },
          {
            text: 'Order matters. IDS rules only see traffic that arrives **after** they are added, and time only moves while a command waits for the network. When you finish, test from both sides: a rule you never tested is a guess.',
          },
          {
            text: 'Watch three layers work together. R10’s internet side only lets in web traffic to `www` and replies to staff. A sensor watches every link of R10 and alerts on SSH attempts to `www`. An outsider tries both doors.',
            widget: {
              kind: 'scenario',
              title: 'Blocked, but still seen',
              scenario: {
                seed: 751,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw10',
                    name: 'SW10',
                    config: ['interface Fa0/1', 'switchport port-security', 'exit'],
                  },
                  {
                    kind: 'host',
                    id: 'staff',
                    ip: '10.90.1.10/24',
                    gateway: '10.90.1.1',
                  },
                  {
                    kind: 'host',
                    id: 'sensor',
                    ip: '10.90.1.99/24',
                    ids: {
                      watch: ['r10'],
                      rules: [
                        'alert tcp any any -> 10.90.2.80 22 (msg:"SSH attempt from outside"; flags:S; sid:1000150;)',
                      ],
                    },
                  },
                  {
                    kind: 'host',
                    id: 'www',
                    ip: '10.90.2.80/24',
                    gateway: '10.90.2.1',
                    services: [
                      {
                        kind: 'http',
                        body: '<h1>Public website</h1>',
                      },
                      {
                        kind: 'tcp',
                        port: 22,
                        name: 'ssh',
                        banner: 'SSH-2.0-OpenSSH_9.6',
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'outsider',
                    ip: '198.51.100.66/24',
                    gateway: '198.51.100.1',
                  },
                  {
                    kind: 'router',
                    id: 'r10',
                    name: 'R10',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.90.1.1/24',
                      },
                      'Gi0/1': {
                        ip: '10.90.2.1/24',
                      },
                      'Gi0/2': {
                        ip: '198.51.100.1/24',
                      },
                    },
                    config: [
                      'access-list 150 permit tcp any host 10.90.2.80 eq 80',
                      'access-list 150 permit tcp any 10.90.1.0 0.0.0.255 established',
                      'interface Gi0/2',
                      'ip access-group 150 in',
                      'exit',
                    ],
                  },
                ],
                links: [
                  {
                    a: 'staff:eth0',
                    b: 'sw10:Fa0/1',
                  },
                  {
                    a: 'sensor:eth0',
                    b: 'sw10:Fa0/3',
                  },
                  {
                    a: 'r10:Gi0/0',
                    b: 'sw10:Fa0/8',
                  },
                  {
                    a: 'r10:Gi0/1',
                    b: 'www:eth0',
                  },
                  {
                    a: 'r10:Gi0/2',
                    b: 'outsider:eth0',
                  },
                ],
              },
              beats: [
                {
                  device: 'outsider',
                  command: 'curl http://10.90.2.80',
                  caption:
                    'The outsider loads the public website. This is allowed: port 80 on `www` is the one published service.',
                },
                {
                  device: 'outsider',
                  command: 'nc -z -w 1 10.90.2.80 22',
                  caption:
                    'The outsider tries SSH on the same server. R10’s ACL drops the packet. But the sensor saw a copy as it arrived at R10.',
                },
                {
                  device: 'sensor',
                  command: 'ids alerts',
                  caption:
                    'The IDS logged the blocked attempt. The firewall **blocks**, the IDS **tells you** someone tried. Together you know about attacks that failed, before one succeeds.',
                },
              ],
            },
          },
          {
            text: 'Recap: **defense in depth** means several independent layers. The firewall (ACL) decides what may cross the router. The IDS reports what was tried, even if it was blocked. Port security protects the switch ports inside, where the firewall never looks. Test every layer: a rule you never tested is only a guess.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-audit',
        conceptId: 'w7-l2sec',
        title: 'Try it: check every layer',
        objective:
          'The practice office is already hardened. Check each layer with its own command, then test it from outside.',
        scenario: {
          seed: 752,
          devices: [
            {
              kind: 'switch',
              id: 'sw10',
              name: 'SW10',
              config: ['interface Fa0/1', 'switchport port-security', 'exit'],
            },
            {
              kind: 'host',
              id: 'staff',
              ip: '10.90.1.10/24',
              gateway: '10.90.1.1',
            },
            {
              kind: 'host',
              id: 'sensor',
              ip: '10.90.1.99/24',
              ids: {
                watch: ['r10'],
                rules: [
                  'alert tcp any any -> 10.90.2.80 22 (msg:"SSH attempt from outside"; flags:S; sid:1000150;)',
                ],
              },
            },
            {
              kind: 'host',
              id: 'www',
              ip: '10.90.2.80/24',
              gateway: '10.90.2.1',
              services: [
                {
                  kind: 'http',
                  body: '<h1>Public website</h1>',
                },
                {
                  kind: 'tcp',
                  port: 22,
                  name: 'ssh',
                  banner: 'SSH-2.0-OpenSSH_9.6',
                },
              ],
            },
            {
              kind: 'host',
              id: 'outsider',
              ip: '198.51.100.66/24',
              gateway: '198.51.100.1',
            },
            {
              kind: 'router',
              id: 'r10',
              name: 'R10',
              interfaces: {
                'Gi0/0': {
                  ip: '10.90.1.1/24',
                },
                'Gi0/1': {
                  ip: '10.90.2.1/24',
                },
                'Gi0/2': {
                  ip: '198.51.100.1/24',
                },
              },
              config: [
                'access-list 150 permit tcp any host 10.90.2.80 eq 80',
                'access-list 150 permit tcp any 10.90.1.0 0.0.0.255 established',
                'interface Gi0/2',
                'ip access-group 150 in',
                'exit',
              ],
            },
          ],
          links: [
            {
              a: 'staff:eth0',
              b: 'sw10:Fa0/1',
            },
            {
              a: 'sensor:eth0',
              b: 'sw10:Fa0/3',
            },
            {
              a: 'r10:Gi0/0',
              b: 'sw10:Fa0/8',
            },
            {
              a: 'r10:Gi0/1',
              b: 'www:eth0',
            },
            {
              a: 'r10:Gi0/2',
              b: 'outsider:eth0',
            },
          ],
        },
        consoles: ['r10', 'sw10', 'sensor', 'outsider'],
        tasks: [
          {
            device: 'r10',
            command: 'show access-lists',
            why: 'Layer 1, the firewall: which rules does the router have?',
            explain:
              'List 150 has two lines: new web connections to 10.90.2.80 port 80, and established traffic to the staff network. Everything else hits the implicit deny.',
            accept: ['sh access-lists', 'show access-list'],
          },
          {
            device: 'sw10',
            command: 'show port-security',
            why: 'Layer 2, the switch: which ports only accept one device?',
            explain: 'Fa0/1, the staff desk, is protected with a maximum of 1 MAC address.',
            accept: ['sh port-security', 'show port-sec'],
          },
          {
            device: 'sensor',
            command: 'ids rules',
            why: 'Layer 3, detection: what is the sensor looking for?',
            explain: 'One rule: alert on new SSH connections (port 22) to the web server.',
          },
          {
            device: 'outsider',
            command: 'nc -z -w 1 10.90.2.80 22',
            why: 'Test from outside: try the SSH port on the web server.',
            explain: 'The attempt fails: the ACL dropped it.',
          },
          {
            device: 'sensor',
            command: 'ids alerts',
            why: 'Did the detection layer notice the blocked attempt?',
            explain:
              'Yes: one alert for the SYN to port 22. The firewall stopped it and the IDS recorded it. Two layers, two different jobs.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-boss-layers',
        conceptId: 'w7-dmz',
        prompt:
          'Which control would still protect the office if an attacker plugged a laptop into a free office port?',
        answer: {
          type: 'choice',
          correct: 'portsec',
          options: [
            { id: 'portsec', text: 'Port security on the access ports (if the free port has it)' },
            {
              id: 'acl',
              text: 'The ACL on the internet interface',
              feedback: 'That ACL only judges traffic arriving from the internet.',
            },
            {
              id: 'ids',
              text: 'The IDS rule for SSH',
              feedback: 'The rule only watches SSH to the DMZ server, and only alerts.',
            },
          ],
        },
        hints: [
          'The attacker never crosses the internet interface.',
          'The first device they touch is the switch.',
          'Which control decides who may use a switch port?',
        ],
        explanation:
          'Perimeter rules do nothing against an attacker who is already inside. Layer 2 controls such as port security (and zero-trust checks on each service) are what limit an inside attacker — which is why defense is built in layers.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain defense in depth with the three layers you checked in the Try it: what each layer does, and what it cannot do alone.',
        rubric: [
          {
            idea: 'Inbound ACL on the internet interface: website port 80 only, established to the office',
            keywords: ['access-list', 'acl', 'eq 80', 'established'],
          },
          {
            idea: 'IDS rule for SYNs to the web server’s SSH port',
            keywords: ['ids', 'flags:s', 'alert', 'port 22', 'ssh'],
          },
          {
            idea: 'Port security on the office access ports',
            keywords: ['port-security', 'port security', 'fa0/1', 'fa0/2'],
          },
          {
            idea: 'Defense in layers',
            keywords: ['layer', 'defense in depth', 'defence in depth'],
          },
        ],
        modelAnswer:
          'Firewall: an ACL inbound on the router’s internet interface permits new TCP only to the web server on port 80 and established TCP to the office; the implicit deny blocks SSH to the DMZ and everything new towards the office. It cannot see attacks from inside. Detection: an IDS rule alerts on SYNs to the web server’s SSH port, so blocked attempts are still logged, but the IDS never stops anything itself. Layer 2: port security limits each office port to one MAC, which stops a stranger’s laptop or a MAC flood inside, where the firewall never looks. Each layer covers what the others cannot.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-boss',
        conceptId: 'w7-dmz',
        title: 'Pass the audit',
        objective:
          'Meet every audit requirement: website only from outside, office unreachable, office users unaffected, IDS alerts on SSH attempts from outside, port security on Fa0/1 and Fa0/2.',
        scenario: {
          seed: 75,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '10.7.50.10/24', gateway: '10.7.50.1' },
            { kind: 'host', id: 'pc2', ip: '10.7.50.20/24', gateway: '10.7.50.1' },
            { kind: 'host', id: 'ids1', ip: '10.7.50.99/24', ids: { watch: ['r1'] } },
            {
              kind: 'host',
              id: 'web',
              ip: '10.7.60.80/24',
              gateway: '10.7.60.1',
              services: [
                { kind: 'http', body: '<h1>Example Ltd</h1>' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
            {
              kind: 'host',
              id: 'ext',
              name: 'scanner',
              ip: '203.0.113.66/24',
              gateway: '203.0.113.1',
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: {
                'Gi0/0': { ip: '10.7.50.1/24' },
                'Gi0/1': { ip: '10.7.60.1/24' },
                'Gi0/2': { ip: '203.0.113.1/24' },
              },
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
            { a: 'ids1:eth0', b: 'sw1:Fa0/3' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'r1:Gi0/1', b: 'web:eth0' },
            { a: 'r1:Gi0/2', b: 'ext:eth0' },
          ],
          attacks: [
            {
              kind: 'port-scan',
              from: 'ext',
              target: '10.7.60.80',
              ports: [22, 80, 22, 443, 22, 23, 22, 3389, 22, 8080, 22, 21, 22, 25, 22],
              startMs: 1_000,
              delayMs: 400,
            },
          ],
        },
        consoles: ['pc1', 'ids1', 'sw1', 'r1'],
        checks: [
          {
            type: 'http',
            from: 'ext',
            to: '10.7.60.80',
            contains: 'Example',
            description: 'the internet loads the website',
          },
          {
            type: 'tcp-port',
            from: 'ext',
            to: '10.7.60.80',
            port: 22,
            expect: 'closed',
            description: 'the internet cannot reach SSH in the DMZ',
          },
          {
            type: 'no-reach',
            from: 'ext',
            to: '10.7.50.10',
            description: 'the internet cannot reach the office',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '10.7.60.80',
            contains: 'Example',
            description: 'office users can load the website',
          },
          {
            type: 'ids-alert',
            sensor: 'ids1',
            src: '203.0.113.66',
            description: 'ids1 alerted about SSH attempts from the internet',
          },
          {
            type: 'port-security',
            switchId: 'sw1',
            port: 'Fa0/1',
            maximum: 1,
            description: 'Fa0/1 accepts a single MAC address',
          },
          {
            type: 'port-security',
            switchId: 'sw1',
            port: 'Fa0/2',
            maximum: 1,
            description: 'Fa0/2 accepts a single MAC address',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/2',
            direction: 'in',
            description: 'R1 filters traffic arriving from the internet',
          },
        ],
        hints: [
          'Take the requirements one zone at a time. Which of them belong on R1, which on the sensor, which on sw1?',
          'R1 needs one inbound list on the internet side: new connections only to the website’s port, plus established TCP back to the office. ids1 needs a rule for SYNs to the web server’s SSH port. sw1 needs protection on the two office ports.',
          'After R1’s list and sw1’s port protection are in place, add the SSH SYN rule on ids1 for 10.7.60.80 port 22, then let a few seconds pass with a ping before checking.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'access-list 110 permit tcp any host 10.7.60.80 eq 80' },
          {
            device: 'r1',
            command: 'access-list 110 permit tcp any 10.7.50.0 0.0.0.255 established',
          },
          { device: 'r1', command: 'interface Gi0/2' },
          { device: 'r1', command: 'ip access-group 110 in' },
          { device: 'sw1', command: 'conf t' },
          { device: 'sw1', command: 'interface Fa0/1' },
          { device: 'sw1', command: 'switchport port-security' },
          { device: 'sw1', command: 'interface Fa0/2' },
          { device: 'sw1', command: 'switchport port-security' },
          {
            device: 'ids1',
            command:
              'ids add alert tcp any any -> 10.7.60.80 22 (msg:"SSH attempt from outside"; flags:S; sid:1000020;)',
          },
          { device: 'pc1', command: 'ping -c 5 10.7.60.80' },
        ],
        difficulty: 'hard',
        tags: ['acl', 'firewall', 'ids', 'port-security'],
        minutes: 30,
        story:
          'Audit #750, “Harden the Office”: the external auditors arrive tomorrow with a checklist: website-only exposure, an unreachable office, an IDS that sees SSH attempts, and locked access ports. Nothing is in place yet.',
        start:
          'First, take stock. Run `show ip interface brief` on R1 to see the three zones, `show mac address-table` on sw1 to see the office ports, and `ids rules` on ids1. Then work through the audit list one requirement at a time.',
        writeup:
          'Each requirement maps to one control. An inbound ACL on Gi0/2 permits HTTP to the DMZ web server and established replies to the office; the IDS gets an SSH rule with a per-source threshold for outside sources; and `switchport port-security` goes on Fa0/1 and Fa0/2. Verify each with the matching test: `curl` from outside, `nc -z` to an office host, `ids alerts`, `show port-security`. Lesson: hardening is a checklist turned into tested controls, and defence in depth means layers fail independently.',
      },
      {
        kind: 'lab',
        id: 'lab-segment',
        conceptId: 'w7-trust',
        title: 'Segment the flat office',
        objective:
          'Apply the new policy on R1: users may open only the file share (TCP 445) on files and the intranet (port 80) on intra; users cannot reach the admin network; admins keep SSH to the servers; and no server may start a connection to a user PC. Filters must sit where traffic enters R1.',
        scenario: {
          seed: 771,
          devices: [
            {
              kind: 'host',
              id: 'u1',
              name: 'user-pc',
              ip: '10.71.10.21/24',
              gateway: '10.71.10.1',
              services: [{ kind: 'tcp', port: 445, name: 'smb' }],
            },
            { kind: 'switch', id: 'sw1', name: 'SW-SERVERS' },
            {
              kind: 'host',
              id: 'files',
              ip: '10.71.20.10/24',
              gateway: '10.71.20.1',
              services: [
                { kind: 'tcp', port: 445, name: 'smb' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
            {
              kind: 'host',
              id: 'intra',
              ip: '10.71.20.80/24',
              gateway: '10.71.20.1',
              services: [
                { kind: 'http', body: '<h1>Intranet</h1>' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
            {
              kind: 'host',
              id: 'adm',
              name: 'admin-pc',
              ip: '10.71.30.5/24',
              gateway: '10.71.30.1',
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1-CORE',
              interfaces: {
                'Gi0/0': { ip: '10.71.10.1/24' },
                'Gi0/1': { ip: '10.71.20.1/24' },
                'Gi0/2': { ip: '10.71.30.1/24' },
              },
              config: [
                'access-list 170 permit tcp 10.71.10.0 0.0.0.255 host 10.71.20.10 eq 445',
                'access-list 170 permit tcp 10.71.10.0 0.0.0.255 host 10.71.20.80 eq 80',
                'interface Gi0/0',
                'ip access-group 170 out',
              ],
            },
          ],
          links: [
            { a: 'u1:eth0', b: 'r1:Gi0/0' },
            { a: 'r1:Gi0/1', b: 'sw1:Fa0/8' },
            { a: 'files:eth0', b: 'sw1:Fa0/1' },
            { a: 'intra:eth0', b: 'sw1:Fa0/2' },
            { a: 'adm:eth0', b: 'r1:Gi0/2' },
          ],
        },
        consoles: ['u1', 'adm', 'files', 'r1'],
        checks: [
          {
            type: 'tcp-port',
            from: 'u1',
            to: '10.71.20.10',
            port: 445,
            expect: 'open',
            description: 'users open the file share',
          },
          {
            type: 'http',
            from: 'u1',
            to: '10.71.20.80',
            contains: 'Intranet',
            description: 'users load the intranet',
          },
          {
            type: 'tcp-port',
            from: 'u1',
            to: '10.71.20.10',
            port: 22,
            expect: 'closed',
            description: 'users cannot SSH to the servers',
          },
          {
            type: 'no-reach',
            from: 'u1',
            to: '10.71.30.5',
            description: 'users cannot reach the admin network',
          },
          {
            type: 'tcp-port',
            from: 'adm',
            to: '10.71.20.10',
            port: 22,
            expect: 'open',
            description: 'admins keep SSH to the servers',
          },
          {
            type: 'tcp-port',
            from: 'files',
            to: '10.71.10.21',
            port: 445,
            expect: 'closed',
            description: 'a server cannot open the file share on a user PC',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/0',
            direction: 'in',
            description: 'R1 filters traffic entering from the users',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/1',
            direction: 'in',
            description: 'R1 filters traffic entering from the servers',
          },
        ],
        hints: [
          'Today users cannot reach anything on the servers. Look at the existing list: its entries are right, but think about which packets pass through Gi0/0 outbound. Then write the policy as a table: for each zone, what may it start, and what may only come back as a reply?',
          'List 170 is applied outbound on the users’ interface, where only packets going to users pass, so it blocks every reply. It belongs inbound. The servers need a list of their own, inbound on Gi0/1: replies to users (established TCP) and traffic to the admin network. Anything else a server starts towards a user, like ransomware spreading over SMB, then hits the implicit deny.',
          'On Gi0/0, remove the outbound filter and apply list 170 inbound. Create list 171 with two entries, permit established TCP from 10.71.20.0 0.0.0.255 to 10.71.10.0 0.0.0.255 and permit IP from 10.71.20.0 0.0.0.255 to 10.71.30.0 0.0.0.255, and apply it inbound on Gi0/1.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          {
            device: 'r1',
            command:
              'access-list 171 permit tcp 10.71.20.0 0.0.0.255 10.71.10.0 0.0.0.255 established',
          },
          {
            device: 'r1',
            command: 'access-list 171 permit ip 10.71.20.0 0.0.0.255 10.71.30.0 0.0.0.255',
          },
          { device: 'r1', command: 'interface Gi0/0' },
          { device: 'r1', command: 'no ip access-group 170 out' },
          { device: 'r1', command: 'ip access-group 170 in' },
          { device: 'r1', command: 'interface Gi0/1' },
          { device: 'r1', command: 'ip access-group 171 in' },
        ],
        difficulty: 'hard',
        tags: ['acl', 'firewall', 'zero-trust', 'segmentation'],
        minutes: 35,
        story:
          'After a ransomware outbreak at a sister company, the board ordered “no flat networks”. A consultant wrote the policy, started the router config, applied it at 17:55 on Friday and left. Monday 08:00: no user can open the file share or the intranet, and the policy is only half done.',
        start:
          'Write the policy as a table first: users, servers and admins as rows; what each may start as columns. Then test from u1 and from adm, and read R1’s access lists, where they are applied and in which direction.',
        writeup:
          'The consultant’s list 170 had the right entries but sat outbound on Gi0/0, where it only sees traffic going to users, so it dropped every reply from the servers. Moved inbound, it limits what users can start: SMB to files and HTTP to intra, nothing else (the implicit deny also keeps them out of the admin network). The second half of the policy needed a server-side list inbound on Gi0/1: established TCP back to users, and anything to the admin network so admin sessions work. A server can no longer start a connection to a user PC, which is exactly how ransomware spreads from a compromised server. Lesson: segmentation is a table of who may start what; filter where traffic enters, and let replies through with `established` instead of opening whole directions.',
      },
    ],
  },
];
