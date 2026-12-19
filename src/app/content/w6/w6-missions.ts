import { Concept, Mission } from '../../learning/mission.model';

/**
 * World 6 — Traffic Analysis: packet captures, protocol dissection, flows and baselines, and
 * spotting anomalies, ending in a boss mission with two attackers on the same night.
 * Captures are retroactive: tcpdump and flows show frames already seen, and simulated time only
 * moves while a command waits for the network (ping, curl, dhclient...).
 */

export const W6_CONCEPTS: readonly Concept[] = [
  {
    id: 'w6-capture',
    worldId: 'w6',
    title: 'Packet captures',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w6-capture-r1',
        conceptId: 'w6-capture',
        prompt:
          'A capture on pc1 shows “ARP, Request who-has 10.6.0.20 tell 10.6.0.10” three times and nothing else. What does that tell you?',
        answer: {
          type: 'choice',
          correct: 'nobody',
          options: [
            { id: 'nobody', text: 'No device on the segment owns 10.6.0.20' },
            {
              id: 'firewall',
              text: 'A firewall drops pc1’s pings',
              feedback: 'The ping never left: pc1 could not even find a MAC address to send it to.',
            },
            {
              id: 'dns',
              text: 'DNS is broken',
              feedback: 'No names are involved; ARP maps IP addresses to MAC addresses.',
            },
          ],
        },
        hints: [
          'Which step comes before any IP packet can be sent on a LAN?',
          'A request without a reply means nobody answered.',
          'Who is supposed to answer an ARP request?',
        ],
        explanation:
          'Before sending, pc1 must learn the MAC of 10.6.0.20 with ARP. Only the owner of that address replies. Repeated requests with no reply mean no device on the segment has that address — a typo, a host that is off, or a cable in the wrong VLAN.',
      },
      {
        kind: 'question',
        id: 'w6-capture-r2',
        conceptId: 'w6-capture',
        prompt: 'Why does a capture on an ordinary host not show traffic between two other hosts?',
        answer: {
          type: 'choice',
          correct: 'switch',
          options: [
            {
              id: 'switch',
              text: 'The switch only forwards frames to the port of their destination',
            },
            {
              id: 'encrypted',
              text: 'Other hosts’ traffic is encrypted',
              feedback: 'Encryption would hide the content, not the frames themselves.',
            },
            {
              id: 'promisc',
              text: 'Captures only ever show your own traffic',
              feedback: 'A sensor on a mirror (SPAN) port sees other hosts’ traffic just fine.',
            },
          ],
        },
        hints: [
          'Think back to how a switch learns MAC addresses.',
          'Unicast frames go where the MAC table says.',
          'Analysts use a mirror port or a tap to see more.',
        ],
        explanation:
          'A switch forwards known unicast frames only out of the destination’s port, so a host sees its own traffic plus broadcasts. To watch other hosts, analysts use a mirror (SPAN) port or a network tap — like the IDS sensors in this world.',
      },
    ],
  },
  {
    id: 'w6-dissect',
    worldId: 'w6',
    title: 'Protocol dissection',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w6-dissect-r1',
        conceptId: 'w6-dissect',
        prompt:
          'A client sends Flags [S] to port 80 and the server answers Flags [R.]. What does the server mean?',
        answer: {
          type: 'choice',
          correct: 'closed',
          options: [
            { id: 'closed', text: 'Nothing is listening on port 80' },
            {
              id: 'open',
              text: 'The port is open and the handshake continues',
              feedback: 'An open port answers a SYN with SYN-ACK, not a reset.',
            },
            {
              id: 'filtered',
              text: 'A firewall silently dropped the SYN',
              feedback: 'A silent drop produces no answer at all.',
            },
          ],
        },
        hints: [
          'Compare the reply with the second step of a normal handshake.',
          'R stands for reset.',
          'Who sent the reset: the server itself or something in between?',
        ],
        explanation:
          'A reachable host with no program on that port answers a SYN with RST(-ACK): “connection refused”. An open port answers SYN-ACK; a filtering firewall usually sends nothing (timeout) or an ICMP “admin prohibited”.',
      },
      {
        kind: 'question',
        id: 'w6-dissect-r2',
        conceptId: 'w6-dissect',
        prompt: 'Which tcpdump filter shows only the web traffic of host 10.6.0.80?',
        answer: {
          type: 'choice',
          correct: 'and',
          options: [
            { id: 'and', text: 'host 10.6.0.80 and tcp port 80' },
            {
              id: 'or',
              text: 'host 10.6.0.80 or tcp port 80',
              feedback: '“or” widens the filter: every frame of the host plus all web traffic.',
            },
            {
              id: 'not',
              text: 'not host 10.6.0.80 and port 80',
              feedback: '“not host” removes exactly the host you want.',
            },
          ],
        },
        hints: [
          'Both conditions must be true at once.',
          'Which word joins two conditions that must both hold?',
          'Web traffic means TCP port 80.',
        ],
        explanation:
          'Filters combine with and, or and not. “host X and tcp port 80” keeps frames that involve X and use TCP port 80 — exactly the web conversations of that host.',
      },
    ],
  },
  {
    id: 'w6-flows',
    worldId: 'w6',
    title: 'Flows and baselines',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w6-flows-r1',
        conceptId: 'w6-flows',
        prompt:
          'One inside host has short conversations with 40 different ports of the same server within two seconds. What is the most likely explanation?',
        answer: {
          type: 'choice',
          correct: 'scan',
          options: [
            { id: 'scan', text: 'A port scan' },
            {
              id: 'backup',
              text: 'A backup job',
              feedback: 'A backup is one long conversation to one port, with lots of data.',
            },
            {
              id: 'web',
              text: 'Normal web browsing',
              feedback: 'Browsing talks to ports 80 and 443, not to dozens of ports.',
            },
          ],
        },
        hints: [
          'Normal programs talk to one well-known port.',
          'Many ports, tiny conversations, one target.',
          'Someone is checking which doors are open.',
        ],
        explanation:
          'A port scan touches many ports of a target, each with a tiny conversation (SYN, then SYN-ACK or RST). In a flow summary it stands out as many short conversations from one source — far from any normal baseline.',
      },
      {
        kind: 'question',
        id: 'w6-flows-r2',
        conceptId: 'w6-flows',
        prompt: 'Why do analysts keep a baseline of normal traffic?',
        answer: {
          type: 'choice',
          correct: 'compare',
          options: [
            { id: 'compare', text: 'So unusual traffic stands out by comparison' },
            {
              id: 'speed',
              text: 'To make the network faster',
              feedback: 'A baseline is a measurement, not a tuning knob.',
            },
            {
              id: 'block',
              text: 'To block everything that is not in it automatically',
              feedback: 'That is an allow-list firewall; a baseline is for spotting change.',
            },
          ],
        },
        hints: [
          '“Unusual” only makes sense if you know what “usual” is.',
          'Think of a doctor’s normal heart rate.',
          'You compare today against it.',
        ],
        explanation:
          'Without knowing what normal looks like (who talks to whom, how much, when), nothing looks strange. A baseline turns “lots of traffic” into “ten times more than any other Tuesday night”.',
      },
    ],
  },
  {
    id: 'w6-anomaly',
    worldId: 'w6',
    title: 'Spotting anomalies',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w6-anomaly-r1',
        conceptId: 'w6-anomaly',
        prompt:
          'During one DHCP request, a capture shows two Offers from different server addresses. What should worry you?',
        answer: {
          type: 'choice',
          correct: 'rogue',
          options: [
            { id: 'rogue', text: 'One of them may be a rogue DHCP server' },
            {
              id: 'normal',
              text: 'Nothing: DHCP always sends two offers',
              feedback: 'One server per segment is the normal design; two is unusual.',
            },
            {
              id: 'loop',
              text: 'There is a switching loop',
              feedback: 'A loop repeats the same frame; these come from different servers.',
            },
          ],
        },
        hints: [
          'How many DHCP servers should this LAN have?',
          'Clients take the first offer they get.',
          'A server can hand out itself as the gateway.',
        ],
        explanation:
          'A LAN normally has one DHCP server (or relay). A second one may be an attacker that hands out itself as gateway or DNS server, putting it in the middle of every connection of the clients it wins.',
      },
      {
        kind: 'question',
        id: 'w6-anomaly-r2',
        conceptId: 'w6-anomaly',
        prompt:
          'tcpdump -e shows the gateway 10.6.5.1 “is-at” two different MAC addresses within seconds, and nobody asked. What is happening?',
        answer: {
          type: 'choice',
          correct: 'spoof',
          options: [
            { id: 'spoof', text: 'Someone sends forged ARP replies (ARP spoofing)' },
            {
              id: 'nic',
              text: 'The router changed its network card',
              feedback: 'Hardware does not swap twice in a few seconds.',
            },
            {
              id: 'dhcp',
              text: 'DHCP renewed the router’s address',
              feedback: 'The address is the same; it is the MAC behind it that changes.',
            },
          ],
        },
        hints: [
          'An ARP reply normally answers a request.',
          'Hosts believe unsolicited replies.',
          'Which device wants traffic for the gateway?',
        ],
        explanation:
          'Unsolicited ARP replies that map the gateway’s address to another MAC are the signature of ARP spoofing: the attacker overwrites the victims’ ARP caches so their traffic goes to the attacker instead of the router.',
      },
    ],
  },
];

export const W6_MISSIONS: readonly Mission[] = [
  {
    id: 'w6-m1-capture',
    worldId: 'w6',
    title: 'Reading a Capture',
    summary: 'pc1 cannot reach the file server. Let the capture tell you why.',
    minutes: 15,
    goals: [
      'You will be able to make some traffic and read it back with `tcpdump`.',
      'You will be able to read a tcpdump line: time, protocol and what the frame says.',
      'You will be able to tell from a capture when nobody owns an address.',
    ],
    steps: [
      {
        kind: 'predict',
        id: 'predict-arp',
        conceptId: 'w6-capture',
        prompt:
          'pc1 pings an address on its own subnet that no device has. What will a capture on pc1 show?',
        options: [
          { id: 'icmp', text: 'ICMP echo requests with no replies' },
          { id: 'arp', text: 'ARP requests for that address, with no reply' },
          { id: 'nothing', text: 'Nothing at all' },
        ],
        correct: 'arp',
        reveal:
          'The echo request can only be sent once pc1 knows the destination MAC. It asks with ARP; nobody owns the address, so nobody answers, and the ping never leaves pc1.',
      },
      {
        kind: 'explain',
        id: 'explain-capture',
        conceptId: 'w6-capture',
        title: 'Watching the wire',
        cards: [
          {
            text: 'Why this matters: when something breaks, people tell you stories. “The server is on.” “I typed the right address.” A capture is like a CCTV recording of the corridor: it shows who really knocked on which door, and who answered. In this mission you learn to read that recording.',
          },
          {
            text: 'A **[[packet capture]]** records every frame a network card sends or receives. It is the ground truth: whatever the configuration claims, the capture shows what really happened. **[[tcpdump]]** prints one frame per line.',
          },
          {
            text: 'Each tcpdump line packs a lot in. Open every part of this one.',
            widget: {
              kind: 'header',
              title: 'tcpdump line',
              fields: [
                {
                  name: 'Time',
                  value: '0.120',
                  text: 'When the frame was seen, in seconds.',
                },
                {
                  name: 'Protocol',
                  value: 'ARP,',
                  text: 'What kind of packet it is: ARP, or IP carrying ICMP, TCP or UDP.',
                },
                {
                  name: 'Content',
                  value: 'Request who-has 10.0.0.5 tell 10.0.0.9',
                  text: 'The key fields in words: 10.0.0.9 wants to know the MAC address of 10.0.0.5.',
                },
                {
                  name: 'Length',
                  value: 'length 28',
                  text: 'The size of the ARP message in bytes.',
                },
              ],
            },
          },
          {
            text: 'Two options you will use all the time: `tcpdump -e` also prints the **MAC addresses** of each frame, and `tcpdump -c 5` limits the output to the last five frames. In this simulator the capture is **retroactive**: it shows frames already seen, so make some traffic first (a `ping`), then look.',
          },
          {
            text: "Before pc1 can send anything to a host on its own subnet, it needs that host's MAC address, so it broadcasts an **ARP request**. A capture shows each step.",
            widget: {
              kind: 'packet-walk',
              nodes: ['pc1', 'sw1', 'host'],
              hops: [
                {
                  at: 0,
                  label: 'ARP request (broadcast)',
                  text: '`who-has 10.0.0.5 tell 10.0.0.9`, sent to every device on the LAN.',
                },
                {
                  at: 1,
                  label: 'Flooded',
                  text: 'The switch floods the broadcast out of every port.',
                },
                {
                  at: 2,
                  label: 'ARP reply',
                  text: 'The device that owns 10.0.0.5 answers pc1 directly with its MAC address.',
                },
                {
                  at: 0,
                  label: 'Ping sent',
                  text: 'Now pc1 can build the frame, and the ICMP echo request goes out.',
                },
              ],
            },
            check: {
              prompt:
                'A capture shows `ARP, Request who-has 10.0.0.5 tell 10.0.0.9` again and again, with no reply. What does that tell you?',
              options: [
                {
                  id: 'nobody',
                  text: 'No device on the LAN is using 10.0.0.5 right now',
                },
                {
                  id: 'firewall',
                  text: '10.0.0.5 blocks pings',
                  feedback:
                    'ARP happens before any ping is sent, and a host that blocks pings still answers ARP.',
                },
                {
                  id: 'mac',
                  text: 'pc1 has the wrong MAC address for 10.0.0.5',
                  feedback: 'pc1 is asking precisely because it has no MAC address for it yet.',
                },
              ],
              correct: 'nobody',
              why: 'ARP replies come from whoever owns the address. Silence means nobody on this LAN has it: check the address configured on the device you expected to answer.',
            },
          },
          {
            text: 'Now watch a real capture. pc1 pings the file server, then an address that nobody owns. Read the capture on pc1, and on pc2, after each step.',
            widget: {
              kind: 'scenario',
              title: 'What the capture shows',
              scenario: {
                seed: 661,
                devices: [
                  { kind: 'switch', id: 'sw1' },
                  { kind: 'host', id: 'pc1', ip: '10.6.10.10/24' },
                  { kind: 'host', id: 'pc2', ip: '10.6.10.11/24' },
                  { kind: 'host', id: 'files', ip: '10.6.10.20/24' },
                ],
                links: [
                  { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
                  { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
                  { a: 'files:eth0', b: 'sw1:Fa0/3' },
                ],
              },
              beats: [
                {
                  device: 'pc1',
                  command: 'ping -c 1 10.6.10.20',
                  caption:
                    'pc1 first broadcasts an ARP request for 10.6.10.20. The file server answers with its MAC address. Only then does the ping go out, and the reply comes back.',
                },
                {
                  device: 'pc1',
                  command: 'tcpdump',
                  caption:
                    'The capture on pc1 tells the same story in four lines: **ARP Request**, **ARP Reply**, **ICMP echo request**, **ICMP echo reply**. The number at the start of each line is the time in seconds.',
                },
                {
                  device: 'pc2',
                  command: 'tcpdump',
                  caption:
                    'pc2 saw only the ARP request, because it was a broadcast. The switch sent the ping and its reply only to pc1 and the server, so pc2 never saw them.',
                },
                {
                  device: 'pc1',
                  command: 'ping -c 1 10.6.10.30',
                  caption:
                    'Now an address that no device has. pc1 asks again and again, but nobody answers, so the ping fails with “Destination Host Unreachable”.',
                },
                {
                  device: 'pc1',
                  command: 'tcpdump -c 3 arp',
                  caption:
                    'The last three ARP lines: “who-has 10.6.10.30” three times, and no reply. No ICMP line at all: the ping never left pc1.',
                },
              ],
              watch: [{ device: 'pc1', table: 'arp' }],
            },
          },
          {
            text: '**Recap.** Make traffic first, then read the capture: it only shows frames already seen. An ARP request with a reply, then ICMP, is a healthy ping. ARP requests with no reply mean no device on the LAN owns that address. A host only sees its own traffic plus broadcasts.',
          },
          {
            text: '**Your mission.** Ticket: "pc1 cannot reach the file server at `10.6.0.20`. The server is definitely on." Ping it from pc1, then read the capture to see what really happens on the wire.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-first-capture',
        conceptId: 'w6-capture',
        title: 'Try it: read your first capture',
        objective:
          'Make some traffic from pc1, read it back with tcpdump, and see what a capture shows when nobody owns an address.',
        scenario: {
          seed: 662,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '10.6.11.10/24' },
            { kind: 'host', id: 'files', ip: '10.6.11.20/24' },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'files:eth0', b: 'sw1:Fa0/2' },
          ],
        },
        consoles: ['pc1', 'files'],
        tasks: [
          {
            device: 'pc1',
            command: 'ping -c 1 10.6.11.20',
            why: 'The capture only shows frames already seen, so make some traffic first: one ping to the file server.',
            explain:
              'One reply came back, so pc1 and the server can talk. Now look at what crossed the wire to make that happen.',
          },
          {
            device: 'pc1',
            command: 'tcpdump',
            why: 'Read every frame pc1 has sent or received.',
            explain:
              'Four lines: pc1 asks “who-has 10.6.11.20”, the server replies with its MAC address, then the ICMP echo request and the echo reply. ARP always comes first when pc1 does not yet know the MAC address.',
          },
          {
            device: 'pc1',
            command: 'tcpdump -e arp',
            why: 'Keep only ARP, and add `-e` to see the MAC addresses of each frame.',
            explain:
              'The request goes to `ff:ff:ff:ff:ff:ff`, the broadcast address, so every device hears it. The reply comes straight back from the server’s own MAC address to pc1’s.',
            accept: ['tcpdump arp -e'],
          },
          {
            device: 'pc1',
            command: 'ping -c 1 10.6.11.25',
            why: 'Now ping an address that no device on this LAN has.',
            explain:
              '“Destination Host Unreachable”, from pc1 itself. Nothing came back from the network. The capture will show why.',
          },
          {
            device: 'pc1',
            command: 'tcpdump -c 3 arp',
            why: 'Show only the last three ARP frames.',
            explain:
              'Three “who-has 10.6.11.25” requests, one second apart, and no reply. Nobody owns that address, so the echo request was never even sent.',
            accept: ['tcpdump arp -c 3', 'tcpdump arp'],
          },
        ],
      },
      {
        kind: 'lab',
        id: 'lab-capture',
        conceptId: 'w6-capture',
        title: 'Who has 10.6.0.20?',
        objective: 'Make pc1 able to reach the file server at 10.6.0.20.',
        scenario: {
          seed: 61,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '10.6.0.10/24' },
            {
              kind: 'host',
              id: 'files',
              ip: '10.6.0.21/24',
              services: [{ kind: 'tcp', port: 445, name: 'microsoft-ds' }],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'files:eth0', b: 'sw1:Fa0/2' },
          ],
        },
        consoles: ['pc1', 'files'],
        checks: [
          {
            type: 'reach',
            from: 'pc1',
            to: '10.6.0.20',
            description: 'pc1 can reach 10.6.0.20',
          },
          {
            type: 'host-address',
            host: 'files',
            cidr: '10.6.0.20/24',
            description: 'the file server uses the address everybody expects',
          },
        ],
        hints: [
          'Ping 10.6.0.20 from pc1, then run tcpdump on pc1. What is pc1 asking, and does anyone answer?',
          'ARP requests with no reply mean no device owns that address. Look at what the file server itself thinks its address is.',
          'The server has a typo in its address. Remove the wrong one and give it 10.6.0.20/24.',
        ],
        solution: [
          { device: 'files', command: 'ip addr del 10.6.0.21/24 dev eth0' },
          { device: 'files', command: 'ip addr add 10.6.0.20/24 dev eth0' },
        ],
        difficulty: 'easy',
        tags: ['capture', 'arp', 'addressing'],
        minutes: 10,
        story:
          'Ticket #601: pc1 can’t reach the file server at 10.6.0.20. The server team says “it’s up, it answers on its address”. The capture tool is available.',
        writeup:
          'The server was configured as 10.6.0.21, so ARP requests for 10.6.0.20 went unanswered; `tcpdump arp` shows the repeated “who-has 10.6.0.20” with no reply. Correcting the server’s address (`ip addr del 10.6.0.21/24 dev eth0`, `ip addr add 10.6.0.20/24 dev eth0`) makes ARP and then ping succeed. Lesson: an unanswered ARP request in a capture means nothing on the segment owns that address.',
      },
      {
        kind: 'question',
        id: 'q-arp-count',
        missionOnly: true,
        conceptId: 'w6-capture',
        prompt:
          'Before the fix, which protocol filled pc1’s capture when it pinged 10.6.0.20? (one word)',
        answer: {
          type: 'text',
          accept: ['arp'],
          misconceptions: [
            {
              match: ['icmp', 'ping'],
              feedback: 'Did any echo request actually leave pc1? Look at the capture again.',
            },
          ],
        },
        hints: [
          'The ping needs a MAC address first.',
          'The lines read “who-has … tell …”.',
          'It maps IP addresses to MAC addresses.',
        ],
        explanation:
          'Only ARP requests appeared: without a MAC address for 10.6.0.20, pc1 cannot build the frame for the echo request at all.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain what the capture showed and how it led you to the fix.',
        rubric: [
          {
            idea: 'pc1 sent ARP requests that nobody answered',
            keywords: ['arp', 'who-has', 'no reply', 'nobody answered', 'unanswered'],
          },
          {
            idea: 'No device owned 10.6.0.20 because the server had the wrong address',
            keywords: ['10.6.0.21', 'typo', 'wrong address', 'wrong ip'],
          },
          {
            idea: 'Fixed the address on the server',
            keywords: ['ip addr', 'changed the address', 'fixed the address', '10.6.0.20/24'],
          },
        ],
        modelAnswer:
          'The capture on pc1 showed only “ARP, Request who-has 10.6.0.20” with no reply, so no device owned that address and the ping never left pc1. On the server, ip addr showed 10.6.0.21 — a typo. I removed it and set 10.6.0.20/24; now the ARP request is answered and the ping works.',
      },
    ],
  },
  {
    id: 'w6-m2-dissect',
    worldId: 'w6',
    title: 'Dissecting a Conversation',
    summary: 'The intranet refuses connections. Read the TCP flags to find out who says no.',
    minutes: 15,
    goals: [
      'You will be able to follow a TCP conversation in a capture by its flags: SYN, SYN-ACK, ACK, data, FIN.',
      'You will be able to tell from a reset (RST) that a host is up but nothing listens on that port.',
      'You will be able to narrow a capture with filters such as `tcp port 80` and `not arp`.',
    ],
    steps: [
      {
        kind: 'predict',
        id: 'predict-refused',
        conceptId: 'w6-dissect',
        prompt:
          'curl reports “Connection refused” while ping to the same server works. What will the capture show after the client’s SYN?',
        options: [
          { id: 'synack', text: 'A SYN-ACK from the server' },
          { id: 'rst', text: 'A reset (RST) from the server' },
          { id: 'none', text: 'No answer at all' },
        ],
        correct: 'rst',
        reveal:
          '“Refused” is the client’s word for a reset: the server is reachable (ping works) but no program listens on that port, so its TCP stack answers the SYN with RST.',
      },
      {
        kind: 'explain',
        id: 'explain-tcp-flags',
        conceptId: 'w6-dissect',
        title: 'Reading a TCP conversation',
        cards: [
          {
            text: 'Why this matters: “the website is broken” can mean many things. The server may be off, a firewall may be in the way, or the web program may have stopped. Reading a conversation packet by packet is like listening to a phone call: did nobody pick up, or did someone pick up and say “wrong number”? That difference tells you where to look. Taking packets apart like this is called **[[protocol dissection]]**.',
          },
          {
            text: 'TCP sets up a connection before any data flows, with the **[[three-way handshake]]**: SYN, SYN-ACK, ACK. In tcpdump output, each TCP line shows its **[[flags|tcp flags]]** in brackets. Add the rows to build your cheat sheet.',
            widget: {
              kind: 'table',
              title: 'TCP flags in tcpdump',
              columns: ['tcpdump', 'Name'],
              rows: [
                {
                  cells: ['[S]', 'SYN'],
                  text: "Let us connect: the client's first packet.",
                },
                {
                  cells: ['[S.]', 'SYN-ACK'],
                  text: 'Agreed: a program is listening on that port.',
                },
                {
                  cells: ['[.]', 'ACK'],
                  text: 'Acknowledges what arrived. The third packet of the handshake.',
                },
                {
                  cells: ['[P.]', 'PSH-ACK'],
                  text: 'Carries data, such as an HTTP request or response.',
                },
                {
                  cells: ['[F.]', 'FIN-ACK'],
                  text: 'A polite close: I have finished sending.',
                },
                {
                  cells: ['[R.]', 'RST-ACK'],
                  text: 'Reset: the connection is refused or aborted, immediately.',
                },
              ],
            },
          },
          {
            text: 'A healthy web request looks like this on the wire. Step through it.',
            widget: {
              kind: 'packet-walk',
              nodes: ['client', 'server'],
              hops: [
                {
                  at: 0,
                  label: '[S]',
                  text: 'The client sends a SYN to port 80.',
                },
                {
                  at: 1,
                  label: '[S.]',
                  text: 'The server answers with a SYN-ACK, because a web server is listening on port 80.',
                },
                {
                  at: 0,
                  label: '[.]',
                  text: 'The client ACKs. The connection is open.',
                },
                {
                  at: 0,
                  label: '[P.]',
                  text: 'The client sends `GET / HTTP/1.1`.',
                },
                {
                  at: 1,
                  label: '[P.]',
                  text: 'The server sends `HTTP/1.1 200 OK` and the page.',
                },
              ],
            },
            check: {
              prompt: 'Which flag sequence shows a connection that opened successfully?',
              options: [
                {
                  id: 'ok',
                  text: '[S], [S.], [.]',
                },
                {
                  id: 'reset',
                  text: '[S], [R.]',
                  feedback:
                    'A reset straight after the SYN means the other side refused the connection.',
                },
                {
                  id: 'silent',
                  text: '[S], [S], [S]',
                  feedback: 'Repeated SYNs with nothing coming back mean nobody answered at all.',
                },
              ],
              correct: 'ok',
              why: 'SYN, SYN-ACK, ACK is the complete handshake. Anything else after a SYN is a clue about what went wrong.',
            },
          },
          {
            text: 'A **port** is like a flat number on the server\'s address. If no program is **listening** on that port, the server\'s TCP stack answers a SYN with a **reset** instead of a SYN-ACK, and the client reports "connection refused". Ping still works, because ping does not use ports at all.',
          },
          {
            text: '[[Filters|capture filter]] keep a capture readable: `tcpdump tcp port 80` shows only web traffic, `tcpdump host 10.6.1.80 and tcp` only TCP to or from one host, and `tcpdump not arp` hides the ARP chatter.',
            check: {
              prompt: 'Which filter shows only TCP traffic to or from 10.6.1.80?',
              options: [
                {
                  id: 'and',
                  text: '`host 10.6.1.80 and tcp`',
                },
                {
                  id: 'or',
                  text: '`host 10.6.1.80 or tcp`',
                  feedback:
                    '`or` lets in anything matching either side: all TCP on the network, plus everything else from that host.',
                },
                {
                  id: 'port',
                  text: '`tcp port 10.6.1.80`',
                  feedback: '`port` expects a port number, not an address.',
                },
              ],
              correct: 'and',
              why: '`and` keeps only packets that match both conditions: to or from that host, and TCP.',
            },
          },
          {
            text: 'Watch two conversations with the same server: a web page that loads, and a knock on a port where nothing listens. The simulator spells the flags out in full: `[SYN, ACK]` is the `[S.]` from the cheat sheet. On a line that carries data, `length` counts the bytes of **[[payload]]**: the data inside, after the headers.',
            widget: {
              kind: 'scenario',
              title: 'An answer and a refusal',
              scenario: {
                seed: 663,
                devices: [
                  { kind: 'switch', id: 'sw1' },
                  { kind: 'host', id: 'pc1', ip: '10.6.12.10/24' },
                  {
                    kind: 'host',
                    id: 'web',
                    ip: '10.6.12.80/24',
                    services: [
                      { kind: 'http', body: '<h1>Staff news</h1>' },
                      { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
                    ],
                  },
                ],
                links: [
                  { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
                  { a: 'web:eth0', b: 'sw1:Fa0/2' },
                ],
              },
              beats: [
                {
                  device: 'pc1',
                  command: 'curl http://10.6.12.80',
                  caption:
                    'pc1 asks for the web page and gets it. Watch the handshake, then the request and the page travel across.',
                },
                {
                  device: 'pc1',
                  command: 'tcpdump tcp port 80',
                  caption:
                    'Seven lines: **[SYN]**, **[SYN, ACK]**, **[ACK]**: the handshake. Then **[PSH, ACK]** with `length 73`: the request, 73 bytes of payload. The server’s answer carries the page, and both sides close with **FIN**.',
                },
                {
                  device: 'pc1',
                  command: 'nc -z 10.6.12.80 23',
                  caption:
                    'Now a knock on port 23, where no program listens. `nc` reports “Connection refused” at once.',
                },
                {
                  device: 'pc1',
                  command: 'tcpdump tcp port 23',
                  caption:
                    'Only two lines: pc1’s **[SYN]**, then **[RST, ACK]** from the server itself. The server is up, it just has nothing on that port.',
                },
                {
                  device: 'web',
                  command: 'ss -tl',
                  caption:
                    'On the server, `ss -tl` confirms it: only ports 22 and 80 are listening. Port 23 is not in the list.',
                },
              ],
            },
          },
          {
            text: '**Recap.** Read the flags after the SYN. **SYN-ACK** means a program listens and the connection opens. **RST** from the server means it is up but nothing listens on that port. **No answer** at all means something dropped the SYN on the way. Lines with data carry a payload; its size is the `length`.',
          },
          {
            text: '**Your mission.** Ticket: "The intranet at `10.6.1.80` says connection refused. Ping works fine." Capture the attempt from pc1 and read the flags to work out which side is at fault.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-read-flags',
        conceptId: 'w6-dissect',
        title: 'Try it: read the flags',
        objective:
          'Knock on an open port and a closed port of the server, then read each conversation in the capture.',
        scenario: {
          seed: 664,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '10.6.13.10/24' },
            {
              kind: 'host',
              id: 'web',
              ip: '10.6.13.80/24',
              services: [
                { kind: 'http', body: '<h1>Canteen menu</h1>' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'web:eth0', b: 'sw1:Fa0/2' },
          ],
        },
        consoles: ['pc1', 'web'],
        tasks: [
          {
            device: 'web',
            command: 'ss -tl',
            why: 'Start on the server: which TCP ports have a program listening?',
            explain: 'Two listening ports: 22 (SSH) and 80 (web). Anything else should be refused.',
            accept: ['ss -lt', 'ss -t -l'],
          },
          {
            device: 'pc1',
            command: 'nc -z 10.6.13.80 22',
            why: 'From pc1, knock on port 22, where SSH listens.',
            explain:
              '“succeeded!”: the handshake completed. Now see what that looked like on the wire.',
          },
          {
            device: 'pc1',
            command: 'tcpdump tcp port 22',
            why: 'Show only the frames to or from port 22.',
            explain:
              '**[SYN]**, **[SYN, ACK]**, **[ACK]**: a complete handshake. The server then sends **[PSH, ACK]** with `length 21`: its 21-byte SSH greeting is the payload. **FIN** lines close the connection politely.',
          },
          {
            device: 'pc1',
            command: 'nc -z 10.6.13.80 3306',
            why: 'Now knock on port 3306, a database port that is not in the `ss` list.',
            explain: '“Connection refused”. Which side said no? The capture will tell you.',
          },
          {
            device: 'pc1',
            command: 'tcpdump -c 2 tcp port 3306',
            why: 'Show the last two frames for port 3306.',
            explain:
              'pc1 sent **[SYN]** and the server itself answered **[RST, ACK]**. The machine is up, but no program listens on 3306. A firewall that drops the SYN would leave no answer at all.',
            accept: ['tcpdump tcp port 3306'],
          },
          {
            device: 'pc1',
            command: 'tcpdump not arp',
            why: 'Finally, hide the ARP chatter and look at both conversations together.',
            explain:
              'Each conversation uses a new source port on pc1 (49152, then 49153). That is how you tell conversations apart in a busy capture.',
          },
        ],
      },
      {
        kind: 'lab',
        id: 'lab-dissect',
        conceptId: 'w6-dissect',
        title: 'Who said no?',
        objective: 'Make the intranet page at http://10.6.1.80/ load on pc1 again.',
        scenario: {
          seed: 62,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '10.6.1.10/24' },
            {
              kind: 'host',
              id: 'web',
              ip: '10.6.1.80/24',
              services: [
                { kind: 'http', body: '<h1>Intranet</h1>', stopped: true },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'web:eth0', b: 'sw1:Fa0/2' },
          ],
        },
        consoles: ['pc1', 'web'],
        checks: [
          {
            type: 'http',
            from: 'pc1',
            to: '10.6.1.80',
            contains: 'Intranet',
            description: 'pc1 loads the intranet page',
          },
        ],
        hints: [
          'Try curl from pc1, then capture only web traffic with a tcp port filter. Which flags come back from the server?',
          'A reset from the server itself means the machine is up but no program listens on port 80. Compare with `ss -tl` on the web server.',
          'The web server program is installed but stopped. Start it with the service manager on the web server.',
        ],
        solution: [{ device: 'web', command: 'systemctl start nginx' }],
        difficulty: 'easy',
        tags: ['capture', 'tcp', 'http'],
        minutes: 10,
        story:
          'Ticket #608: The intranet page at http://10.6.1.80/ stopped loading overnight. The server pings fine.',
        writeup:
          'The web service on the server was stopped. A capture of the connection attempt shows pc1’s SYN answered immediately by a RST from the server, which means the host is alive but nothing listens on port 80; `ss -tl` on the server confirms it. `systemctl start nginx` brings the service back. Lesson: a fast RST means “closed port”, a timeout means “filtered or unreachable”; the capture tells you which layer to look at.',
      },
      {
        kind: 'question',
        id: 'q-flag',
        missionOnly: true,
        conceptId: 'w6-dissect',
        prompt: 'Which TCP flag did the server send back before the fix? (its short name)',
        answer: {
          type: 'text',
          accept: ['rst', 'r', 'reset', 'rst ack', 'rst-ack'],
          misconceptions: [
            {
              match: ['syn', 'syn-ack', 'syn ack'],
              feedback: 'A SYN-ACK would have meant the port was open.',
            },
            {
              match: ['fin'],
              feedback: 'FIN ends a connection that was established; this one never was.',
            },
          ],
        },
        hints: [
          'The capture shows it in square brackets.',
          'It aborts a connection attempt.',
          'curl calls it “refused”.',
        ],
        explanation:
          'The server answered the SYN with [R.] — RST-ACK. Its TCP stack is alive but nothing is bound to port 80, so it refuses the connection immediately.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain how the flags in the capture told you where the problem was.',
        rubric: [
          {
            idea: 'The server answered the SYN with a reset',
            keywords: ['rst', 'reset', '[r.]', 'refused'],
          },
          {
            idea: 'A reset means the host is up but nothing listens on the port',
            keywords: ['nothing listening', 'not listening', 'no program', 'service', 'stopped'],
          },
          {
            idea: 'Started the web server program',
            keywords: ['systemctl', 'started', 'start'],
          },
        ],
        modelAnswer:
          'pc1 sent [S] to port 80 and the server answered [R.] — a reset. Ping worked, so the server was up, and the reset came from the server itself, not a firewall. ss -tl showed only port 22 listening: the web server program was stopped. I started it, and now the handshake completes with S, S., . and the page loads.',
      },
    ],
  },
  {
    id: 'w6-m3-flows',
    worldId: 'w6',
    title: 'Flows and Baselines',
    summary: 'Something on the LAN is noisy. Use flow summaries to find it and cut it off.',
    minutes: 20,
    goals: [
      'You will be able to summarise traffic into conversations and top talkers with `flows`.',
      'You will be able to compare traffic with a baseline and spot the shape of a port scan.',
      'You will be able to block one misbehaving host with an ACL without cutting off anyone else.',
    ],
    steps: [
      {
        kind: 'predict',
        id: 'predict-scan',
        conceptId: 'w6-flows',
        prompt: 'In a flow summary, what does a port scan of one server look like?',
        options: [
          { id: 'one', text: 'One very long conversation with lots of data' },
          { id: 'many', text: 'Many tiny conversations from one source to many ports' },
          { id: 'broadcast', text: 'Lots of broadcasts to every host' },
        ],
        correct: 'many',
        reveal:
          'Each probed port is its own tiny conversation: a SYN and a SYN-ACK or reset. One source, one target, dozens of ports — the scanner is also a top talker for a short time.',
      },
      {
        kind: 'explain',
        id: 'explain-flows',
        conceptId: 'w6-flows',
        title: 'Zooming out with flows',
        cards: [
          {
            text: 'Why this matters: a busy network sends thousands of packets a second, far too many to read one by one. Analysts zoom out instead, like a shop manager who reads the till summary rather than every receipt. If one customer suddenly buys a hundred different things in two minutes, the summary shows it at a glance.',
          },
          {
            text: 'Reading thousands of packets one by one does not scale. A **[[flow summary|flow]]** groups them into **conversations**: who talked to whom, over which protocol and port, and how many packets. `flows` prints **[[top talkers|top talker]]** and conversations, and accepts the same filters as tcpdump.',
          },
          {
            text: 'Here are the conversations seen on a small network. Add them one at a time and decide what each one is.',
            widget: {
              kind: 'table',
              title: 'Conversations',
              columns: ['Source', 'Destination', 'Ports', 'Packets'],
              rows: [
                {
                  cells: ['10.9.1.10', '10.9.0.80', '80', '24'],
                  text: 'A browser loading pages: one service, a few dozen packets.',
                },
                {
                  cells: ['10.9.1.11', '10.9.0.80', '22', '30'],
                  text: "An administrator's SSH session: one service, steady traffic.",
                },
                {
                  cells: ['10.9.1.99', '10.9.0.80', '1-1024', '2048'],
                  text: 'One host touching a thousand different ports, about two packets each: a SYN and a reset. That is a **port scan**.',
                },
              ],
            },
            check: {
              prompt: 'Which of these is the most suspicious?',
              options: [
                {
                  id: 'scan',
                  text: 'One host contacting 500 ports on one server, with 1 or 2 packets each',
                },
                {
                  id: 'bulk',
                  text: 'One host exchanging 5,000 packets with a server on port 443',
                  feedback:
                    'Many packets to a single service is just a big download or a busy session. Volume alone is not an attack.',
                },
                {
                  id: 'web',
                  text: 'A server talking to many clients on port 80',
                  feedback: 'That is exactly what a web server is for.',
                },
              ],
              correct: 'scan',
              why: 'Normal clients use a handful of services. Touching hundreds of ports with almost no data is someone mapping which services exist.',
            },
          },
          {
            text: "The **[[sensor]]** host `mon` sits on a **mirror port** (SPAN): the switch copies every frame that passes router R1 to it. So `tcpdump` and `flows` on mon see everyone's traffic, not just mon's own. For example, `flows host 10.6.2.80` summarises everything to and from the server.",
          },
          {
            text: 'A summary only means something if you know what normal looks like. That record of normal is your **[[baseline]]**. Watch it here: first a quiet network with one web visit, then the same network a few seconds later. The sensor `mon` receives a copy of every frame to and from the server.',
            widget: {
              kind: 'scenario',
              title: 'Normal, then not normal',
              scenario: {
                seed: 665,
                devices: [
                  { kind: 'switch', id: 'sw1' },
                  { kind: 'host', id: 'pc1', ip: '10.6.14.10/24' },
                  { kind: 'host', id: 'kiosk', ip: '10.6.14.66/24' },
                  { kind: 'host', id: 'mon', ip: '10.6.14.99/24', ids: { watch: ['srv'] } },
                  {
                    kind: 'host',
                    id: 'srv',
                    ip: '10.6.14.80/24',
                    services: [
                      { kind: 'http', body: 'server' },
                      { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
                    ],
                  },
                ],
                links: [
                  { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
                  { a: 'kiosk:eth0', b: 'sw1:Fa0/2' },
                  { a: 'mon:eth0', b: 'sw1:Fa0/3' },
                  { a: 'srv:eth0', b: 'sw1:Fa0/4' },
                ],
                attacks: [
                  {
                    kind: 'port-scan',
                    from: 'kiosk',
                    target: '10.6.14.80',
                    ports: [21, 22, 23, 25, 80, 443, 445, 3389],
                    startMs: 1500,
                    delayMs: 100,
                  },
                ],
              },
              beats: [
                {
                  device: 'pc1',
                  command: 'curl http://10.6.14.80',
                  caption: 'pc1 loads a page from the server. An ordinary visit.',
                },
                {
                  device: 'mon',
                  command: 'flows',
                  caption:
                    'The baseline: two talkers, pc1 and the server, and one TCP conversation to port 80 (plus the ARP before it). This is what normal looks like here.',
                },
                {
                  device: 'pc1',
                  command: 'ping -c 3 10.6.14.80',
                  caption:
                    'A few seconds pass while pc1 pings. Meanwhile the kiosk starts knocking on the server’s ports, one after another.',
                },
                {
                  device: 'mon',
                  command: 'flows',
                  caption:
                    'A new top talker: 10.6.14.66, the kiosk. Its conversations go to ports 21, 22, 23, 25, 443 and more, most only **2 frames** long: a SYN and a reset. Nothing like the baseline.',
                },
                {
                  device: 'mon',
                  command: 'flows host 10.6.14.66',
                  caption:
                    'A filter keeps only the kiosk. Every conversation goes to the same server, each to a different port. That is the shape of a port scan.',
                },
              ],
            },
          },
          {
            text: 'Once you know who is misbehaving, block just that host with an **ACL**, as in World 4: deny the one source, **permit everything else**, and apply it on the right interface and direction. Forget the permit line and you cut everybody off.',
            check: {
              prompt:
                'An ACL contains only `deny ip host 10.9.1.99 any`, and it is applied to the server-side interface. What happens?',
              options: [
                {
                  id: 'all',
                  text: 'All traffic through that interface is dropped',
                },
                {
                  id: 'one',
                  text: 'Only 10.9.1.99 is blocked',
                  feedback:
                    'Think about what the ACL does with packets that match none of its lines.',
                },
                {
                  id: 'none',
                  text: 'Nothing: an ACL needs a permit line to take effect',
                  feedback:
                    'An ACL acts on every packet. Packets that match no line meet the invisible deny at the end.',
                },
              ],
              correct: 'all',
              why: 'Every ACL ends with an implicit "deny everything". Without a permit line, every host is blocked, not just the scanner.',
            },
          },
          {
            text: '**Recap.** `flows` turns a pile of packets into top talkers and conversations. Compare them with the baseline: a new top talker with many tiny conversations to many ports of one target is a scan. Block that one source with an ACL that ends with a permit line.',
          },
          {
            text: '**Your mission.** Ticket: "The server `10.6.2.80` is slow since the new lobby kiosk was installed." Generate a few seconds of traffic (a ping with `-c 3`), then read the flows on mon to find who is really hammering the server, and cut off only that host.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-flows',
        conceptId: 'w6-flows',
        title: 'Try it: baseline, then find the noise',
        objective:
          'Record what normal looks like on the sensor, let some time pass, then find the host that does not fit.',
        scenario: {
          seed: 666,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '10.6.15.10/24' },
            { kind: 'host', id: 'tv', name: 'meeting-tv', ip: '10.6.15.66/24' },
            { kind: 'host', id: 'mon', ip: '10.6.15.99/24', ids: { watch: ['srv'] } },
            {
              kind: 'host',
              id: 'srv',
              ip: '10.6.15.80/24',
              services: [
                { kind: 'http', body: 'server' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'tv:eth0', b: 'sw1:Fa0/2' },
            { a: 'mon:eth0', b: 'sw1:Fa0/3' },
            { a: 'srv:eth0', b: 'sw1:Fa0/4' },
          ],
          attacks: [
            {
              kind: 'port-scan',
              from: 'tv',
              target: '10.6.15.80',
              ports: [21, 22, 23, 25, 53, 80, 110, 443, 445, 8080],
              startMs: 1000,
              delayMs: 100,
            },
          ],
        },
        consoles: ['pc1', 'mon'],
        tasks: [
          {
            device: 'pc1',
            command: 'curl http://10.6.15.80',
            why: 'Make one ordinary visit to the server, so the sensor has something normal to show.',
            explain: 'The page loads. One normal web conversation is now in the sensor’s capture.',
          },
          {
            device: 'mon',
            command: 'flows',
            why: 'On the sensor, take your baseline: who talks to the server, and how?',
            explain:
              'Two top talkers, pc1 and the server, and one TCP conversation to port 80 that lasted a few milliseconds. Remember this picture.',
          },
          {
            device: 'pc1',
            command: 'sleep 3',
            why: 'Let three seconds pass. Time only moves while a command waits.',
            explain: 'Nothing printed, but the network kept running while you waited.',
          },
          {
            device: 'mon',
            command: 'flows',
            why: 'Look at the summary again and compare it with your baseline.',
            explain:
              'A new top talker, 10.6.15.66, with many conversations to different ports of the server. Most are only 2 frames long. That does not fit the baseline at all.',
          },
          {
            device: 'mon',
            command: 'flows host 10.6.15.66',
            why: 'Filter the summary down to the newcomer.',
            explain:
              'Every conversation goes to 10.6.15.80, each to a different port: 21, 22, 23, 25, 53 and so on. One source, one target, many ports: a port scan from the meeting-room TV.',
          },
          {
            device: 'mon',
            command: 'tcpdump -c 4 host 10.6.15.66',
            why: 'Zoom back in on the last few packets of the scan.',
            explain:
              'A **[SYN]** to a port, a **[RST, ACK]** back, then the next port. Each closed port is a two-frame conversation, which is why the scan looks like a cloud of tiny flows.',
            accept: ['tcpdump host 10.6.15.66 -c 4', 'tcpdump host 10.6.15.66'],
          },
        ],
      },
      {
        kind: 'lab',
        id: 'lab-flows',
        conceptId: 'w6-flows',
        title: 'Find the noisy neighbour',
        objective:
          'Find the host that is scanning the server and stop it from reaching the server subnet, without cutting off anybody else.',
        scenario: {
          seed: 63,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '10.6.3.10/24', gateway: '10.6.3.1' },
            {
              kind: 'host',
              id: 'kiosk',
              name: 'lobby-kiosk',
              ip: '10.6.3.66/24',
              gateway: '10.6.3.1',
            },
            { kind: 'host', id: 'mon', ip: '10.6.3.99/24', ids: { watch: ['r1'] } },
            {
              kind: 'host',
              id: 'srv',
              ip: '10.6.2.80/24',
              gateway: '10.6.2.1',
              services: [
                { kind: 'http', body: 'server' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.6.3.1/24' }, 'Gi0/1': { ip: '10.6.2.1/24' } },
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'kiosk:eth0', b: 'sw1:Fa0/2' },
            { a: 'mon:eth0', b: 'sw1:Fa0/3' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'r1:Gi0/1', b: 'srv:eth0' },
          ],
          attacks: [
            {
              kind: 'port-scan',
              from: 'kiosk',
              target: '10.6.2.80',
              ports: [21, 22, 23, 25, 53, 80, 110, 139, 143, 443, 445, 3306, 3389, 5900, 8080],
              delayMs: 100,
            },
          ],
        },
        consoles: ['pc1', 'mon', 'r1'],
        checks: [
          {
            type: 'no-reach',
            from: 'kiosk',
            to: '10.6.2.80',
            description: 'the scanning host can no longer reach the server',
          },
          {
            type: 'reach',
            from: 'pc1',
            to: '10.6.2.80',
            description: 'pc1 still reaches the server',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/0',
            direction: 'in',
            description: 'R1 filters what the LAN sends',
          },
        ],
        hints: [
          'Let a few seconds pass with a ping, then run flows on mon. Who is the top talker, and what do its conversations look like?',
          'One LAN address talks to the server on many ports in a short burst. Block just that source where the LAN enters R1, and allow everything else.',
          'Write an extended access list that denies IP from the scanner’s address to anywhere, then permits everything else, and apply it inbound on the LAN interface.',
        ],
        solution: [
          { device: 'pc1', command: 'ping -c 3 10.6.2.80' },
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'access-list 120 deny ip host 10.6.3.66 any' },
          { device: 'r1', command: 'access-list 120 permit ip any any' },
          { device: 'r1', command: 'interface Gi0/0' },
          { device: 'r1', command: 'ip access-group 120 in' },
        ],
        difficulty: 'medium',
        tags: ['capture', 'acl', 'attack'],
        minutes: 20,
        story:
          'Alert: the server team reports thousands of half-open connections on the server subnet. Somebody inside is scanning. Find them and fence them off without disrupting anyone else.',
        writeup:
          'Flow summaries (`flows`) show one host, 10.6.3.66, talking to many ports on the server with tiny conversations: the signature of a scan. An inbound ACL on the router’s user-facing interface, `access-list 120 deny ip host 10.6.3.66 any` followed by `permit ip any any`, applied with `ip access-group 120 in`, blocks only that host. Lesson: flows and baselines find the noisy talker fast; then block narrowly, so legitimate users are untouched.',
      },
      {
        kind: 'question',
        id: 'q-talker',
        missionOnly: true,
        conceptId: 'w6-flows',
        prompt: 'Which address was the scanner? (the full IPv4 address)',
        answer: {
          type: 'text',
          accept: ['10.6.3.66'],
          misconceptions: [
            {
              match: ['10.6.2.80'],
              feedback: 'That is the victim: it received the probes.',
            },
            { match: ['10.6.3.10'], feedback: 'pc1 only sent your pings.' },
          ],
        },
        hints: [
          'Look at the Sent column of the top talkers.',
          'Its conversations all go to the same server, each to a different port.',
          'It is the lobby machine.',
        ],
        explanation:
          'The kiosk (10.6.3.66) had a short conversation with almost every common port of 10.6.2.80 within a second or two — the shape of a port scan, unlike anything else on the LAN.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain how the flow summary pointed at the culprit and what you did about it.',
        rubric: [
          {
            idea: 'One source had many short conversations to many ports of the server',
            keywords: ['many ports', 'port scan', 'scan', 'top talker', 'conversations'],
          },
          {
            idea: 'Identified the kiosk 10.6.3.66',
            keywords: ['10.6.3.66', 'kiosk'],
          },
          {
            idea: 'Blocked only that source with an inbound ACL on R1',
            keywords: ['access-list', 'acl', 'access-group', 'deny'],
          },
        ],
        modelAnswer:
          'flows on the sensor showed 10.6.3.66, the lobby kiosk, as a top talker with short conversations to 15 different ports of 10.6.2.80 within two seconds — a port scan, not normal use. I wrote access list 120 (deny ip host 10.6.3.66 any, permit ip any any) and applied it inbound on R1’s LAN interface, so the kiosk is cut off from the server while pc1 still reaches it.',
      },
    ],
  },
  {
    id: 'w6-m4-anomaly',
    worldId: 'w6',
    title: 'Two Servers, One Network',
    summary: 'New laptops get a strange gateway. Find the second DHCP server.',
    minutes: 20,
    goals: [
      'You will be able to explain what an anomaly is and why you need to know normal first.',
      'You will be able to spot two DHCP servers in a capture and tell them apart by address.',
      'You will be able to find the switch port of a device from its MAC address.',
    ],
    steps: [
      {
        kind: 'predict',
        id: 'predict-rogue',
        conceptId: 'w6-anomaly',
        prompt: 'Two DHCP servers answer the same Discover. Which offer does the client accept?',
        options: [
          { id: 'first', text: 'The first one that arrives' },
          { id: 'router', text: 'Always the one from the router' },
          { id: 'best', text: 'The one with the lowest address' },
        ],
        correct: 'first',
        reveal:
          'The client cannot tell a real server from a rogue one: it requests the first offer it gets. Whoever answers fastest wins — which is why rogue servers are dangerous.',
      },
      {
        kind: 'explain',
        id: 'explain-anomaly',
        conceptId: 'w6-anomaly',
        title: 'Spotting what should not be there',
        cards: [
          {
            text: 'Why this matters: you know your own street. One morning a stranger stands at the bus stop handing out maps, and the maps send people the wrong way. Nobody else would notice, but you do, because you know what normal looks like. On a network, the stranger can be a second DHCP server handing out bad settings. In this mission you learn to spot it.',
          },
          {
            text: 'An **[[anomaly]]** is something that should not exist on your network. You find anomalies by knowing what *normal* looks like. Add each pair.',
            widget: {
              kind: 'table',
              title: 'Normal versus anomaly',
              columns: ['Normal', 'Anomaly'],
              rows: [
                {
                  cells: ['One DHCP server: the router', 'DHCP offers from an unknown MAC address'],
                  text: 'A second DHCP server can hand out false settings to every new client.',
                },
                {
                  cells: [
                    "The gateway's MAC address never changes",
                    "The gateway's MAC address changes in the ARP cache",
                  ],
                  text: 'Someone may be claiming to be the gateway (ARP spoofing).',
                },
                {
                  cells: [
                    'Clients talk to a few servers',
                    'One client contacts hundreds of hosts or ports',
                  ],
                  text: 'A scan, or a machine infected with a worm.',
                },
              ],
            },
          },
          {
            text: "DHCP clients take the **first offer** they receive. An attacker running a **rogue DHCP server** that answers faster than the real one can name *itself* as the default gateway and DNS server, and quietly sit in the middle of the victim's traffic.",
            widget: {
              kind: 'packet-walk',
              nodes: ['laptop', 'sw1', 'rogue', 'r1'],
              hops: [
                {
                  at: 0,
                  label: 'Discover',
                  text: 'The laptop broadcasts: is there a DHCP server?',
                },
                {
                  at: 1,
                  label: 'Flooded',
                  text: 'The switch floods the broadcast to every port, so both the rogue host and R1 hear it.',
                },
                {
                  at: 2,
                  label: 'Rogue offer (first)',
                  text: 'The rogue answers at once, offering itself as the gateway and DNS server.',
                },
                {
                  at: 3,
                  label: 'Real offer (too late)',
                  text: "R1's genuine offer arrives a moment later.",
                },
                {
                  at: 0,
                  label: 'Request',
                  text: "The laptop requests the first offer: the rogue's. Its traffic to the outside now goes through the attacker.",
                },
              ],
            },
            check: {
              prompt: 'In a capture, how do you tell the two DHCP servers apart?',
              options: [
                {
                  id: 'mac',
                  text: 'By the source MAC and IP address of each Offer, shown with `tcpdump -e`',
                },
                {
                  id: 'order',
                  text: 'The one whose offer arrives second is the rogue',
                  feedback: 'Arrival order shows who wins, not who is legitimate.',
                },
                {
                  id: 'port',
                  text: 'By the UDP port each one uses',
                  feedback:
                    'Every DHCP server answers from the same well-known port, so the port cannot tell them apart.',
                },
              ],
              correct: 'mac',
              why: "Each Offer carries its sender's MAC and IP address. Compare them with the router you expect, then trace the stranger.",
            },
          },
          {
            text: "To stop a rogue device, find **which switch port** it is on. The switch's [[MAC address table|mac address table]], `show mac address-table`, lists each MAC address next to the port where it was learned. Shutting down that one port cuts the device off without touching anyone else.",
            widget: {
              kind: 'table',
              title: 'A switch MAC address table',
              columns: ['Port', 'MAC address', 'Who'],
              rows: [
                {
                  cells: ['Fa0/1', '0011.2233.4401', 'laptop'],
                  text: 'A known client.',
                },
                {
                  cells: ['Fa0/2', '0011.2233.44aa', 'router'],
                  text: 'The genuine gateway and DHCP server.',
                },
                {
                  cells: ['Fa0/7', '00de.adbe.ef07', 'unknown'],
                  text: 'The MAC address that sent DHCP offers but is not the router: this is the port to investigate.',
                },
              ],
            },
          },
          {
            text: 'Watch the anomaly appear. A laptop gets an address from R1, the only DHCP server on this LAN. A few seconds later a desk PC starts its own DHCP server, and the laptop asks again.',
            widget: {
              kind: 'scenario',
              title: 'A second DHCP server appears',
              scenario: {
                seed: 667,
                devices: [
                  { kind: 'switch', id: 'sw1' },
                  { kind: 'host', id: 'laptop' },
                  { kind: 'host', id: 'desk9', ip: '10.6.16.200/24' },
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: { 'Gi0/0': { ip: '10.6.16.1/24' } },
                    config: [
                      'ip dhcp excluded-address 10.6.16.1 10.6.16.99',
                      'ip dhcp pool LAN',
                      'network 10.6.16.0 255.255.255.0',
                      'default-router 10.6.16.1',
                      'exit',
                    ],
                  },
                ],
                links: [
                  { a: 'laptop:eth0', b: 'sw1:Fa0/1' },
                  { a: 'desk9:eth0', b: 'sw1:Fa0/6' },
                  { a: 'r1:Gi0/0', b: 'sw1:Fa0/8', latencyMs: 5 },
                ],
                attacks: [
                  {
                    kind: 'rogue-dhcp',
                    from: 'desk9',
                    network: '10.6.16.192/26',
                    gateway: '10.6.16.200',
                    dns: '10.6.16.200',
                    startMs: 2000,
                  },
                ],
              },
              beats: [
                {
                  device: 'laptop',
                  command: 'dhclient',
                  caption:
                    'The baseline: the offer comes **from 10.6.16.1**, R1, and the gateway is 10.6.16.1. All as expected.',
                },
                {
                  device: 'laptop',
                  command: 'sleep 3',
                  caption: 'Three seconds pass. Quietly, desk9 starts answering DHCP requests.',
                },
                {
                  device: 'laptop',
                  command: 'dhclient -r',
                  caption: 'The laptop gives its address back, as if it had just been restarted.',
                },
                {
                  device: 'laptop',
                  command: 'dhclient',
                  caption:
                    'This time the first offer comes **from 10.6.16.200**, and the laptop takes it. Its new gateway and DNS server are both 10.6.16.200: the desk PC.',
                },
                {
                  device: 'laptop',
                  command: 'tcpdump -e udp port 67 or udp port 68',
                  caption:
                    'The capture shows the change. The first round has one Offer, from R1. The second round has **two Offers** from two different MAC addresses, and the stranger’s arrived first.',
                },
                {
                  device: 'sw1',
                  command: 'show mac address-table',
                  caption:
                    'The switch knows where each MAC address lives. R1 is on Fa0/8; the stranger’s MAC address is on **Fa0/6**. That is the port to investigate.',
                },
              ],
              watch: [{ device: 'sw1', table: 'mac' }],
            },
          },
          {
            text: '**Recap.** Know your baseline: one DHCP server, with a known address and MAC address. Two Offers for one Discover is an anomaly. `tcpdump -e` shows who sent each Offer, and the MAC address table on the switch shows which port that sender is plugged into.',
          },
          {
            text: '**Your mission.** Ticket: "Laptops on the `10.6.4.0/24` LAN get odd settings. R1 (`10.6.4.1`) is our only DHCP server." `tcpdump -e udp port 67 or udp port 68` shows the DHCP traffic with MAC addresses.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-two-servers',
        conceptId: 'w6-anomaly',
        title: 'Try it: who offered that?',
        objective:
          'Get an address on the laptop, check where it came from, and trace the server that sent it to a switch port.',
        scenario: {
          seed: 668,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'laptop' },
            { kind: 'host', id: 'desk4', ip: '10.6.17.200/24' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.6.17.1/24' } },
              config: [
                'ip dhcp excluded-address 10.6.17.1 10.6.17.99',
                'ip dhcp pool LAN',
                'network 10.6.17.0 255.255.255.0',
                'default-router 10.6.17.1',
                'exit',
              ],
            },
          ],
          links: [
            { a: 'laptop:eth0', b: 'sw1:Fa0/1' },
            { a: 'desk4:eth0', b: 'sw1:Fa0/4' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8', latencyMs: 5 },
          ],
          attacks: [
            {
              kind: 'rogue-dhcp',
              from: 'desk4',
              network: '10.6.17.192/26',
              gateway: '10.6.17.200',
              dns: '10.6.17.200',
            },
          ],
        },
        consoles: ['laptop', 'sw1'],
        tasks: [
          {
            device: 'laptop',
            command: 'dhclient',
            why: 'Ask for an address. On this LAN, R1 at 10.6.17.1 should be the only DHCP server.',
            explain:
              'The offer came **from 10.6.17.200**, not from R1. The laptop now uses 10.6.17.200 as its gateway and DNS server. That does not match what you expected.',
          },
          {
            device: 'laptop',
            command: 'ip route',
            why: 'Check where the laptop now sends traffic for other networks.',
            explain:
              '`default via 10.6.17.200`: everything leaving this LAN would go to the stranger first, not to R1.',
          },
          {
            device: 'laptop',
            command: 'tcpdump -e udp port 67 or udp port 68',
            why: 'Capture the DHCP traffic (UDP ports 67 and 68), with MAC addresses.',
            explain:
              'One Discover, then **two Offers**: one from 10.6.17.200, which arrived first, and one from 10.6.17.1, a moment later. Note the source MAC address of the first Offer.',
            accept: ['tcpdump -e udp port 68 or udp port 67'],
          },
          {
            device: 'sw1',
            command: 'show mac address-table',
            why: 'Find which switch port that MAC address is plugged into.',
            explain:
              'The stranger’s MAC address sits on **Fa0/4**; R1 is on Fa0/8. Now you know exactly which cable to follow. You will deal with it in the challenge.',
            accept: ['sh mac address-table'],
          },
        ],
      },
      {
        kind: 'lab',
        id: 'lab-rogue',
        conceptId: 'w6-anomaly',
        title: 'Unplug the impostor',
        objective:
          'Make laptop1 get its lease from R1 (10.6.4.1), and stop the other DHCP server from reaching the LAN.',
        scenario: {
          seed: 64,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'laptop1' },
            { kind: 'host', id: 'unknown', name: 'desk-17', ip: '10.6.4.66/24' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.6.4.1/24' } },
              config: [
                'ip dhcp excluded-address 10.6.4.1 10.6.4.99',
                'ip dhcp pool LAN',
                'network 10.6.4.0 255.255.255.0',
                'default-router 10.6.4.1',
                'exit',
              ],
            },
          ],
          links: [
            { a: 'laptop1:eth0', b: 'sw1:Fa0/1' },
            { a: 'unknown:eth0', b: 'sw1:Fa0/5' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8', latencyMs: 5 },
          ],
          attacks: [
            {
              kind: 'rogue-dhcp',
              from: 'unknown',
              network: '10.6.4.0/24',
              gateway: '10.6.4.66',
              dns: '10.6.4.66',
            },
          ],
        },
        consoles: ['laptop1', 'sw1', 'r1'],
        checks: [
          {
            type: 'dhcp-server',
            host: 'laptop1',
            server: '10.6.4.1',
            description: 'laptop1 got its lease from R1',
          },
          {
            type: 'host-gateway',
            host: 'laptop1',
            gateway: '10.6.4.1',
            description: 'laptop1 uses R1 as its gateway',
          },
        ],
        hints: [
          'Ask for an address on laptop1 and read who made the offer. Then capture the DHCP traffic with -e: which MAC address does the other server use?',
          'The MAC address table on sw1 tells you which port that MAC lives on. Taking that port out of service stops the impostor.',
          'Disable the impostor’s switch port in interface configuration, then release and renew laptop1’s lease.',
        ],
        solution: [
          { device: 'sw1', command: 'conf t' },
          { device: 'sw1', command: 'interface Fa0/5' },
          { device: 'sw1', command: 'shutdown' },
          { device: 'laptop1', command: 'dhclient' },
        ],
        difficulty: 'medium',
        tags: ['dhcp', 'attack', 'switching'],
        minutes: 15,
        story:
          'Ticket #620: Some laptops on this LAN get addresses that don’t work, with a gateway nobody recognises. The real DHCP server is R1 at 10.6.4.1.',
        writeup:
          'A second DHCP server on the LAN answered faster than R1. Capturing a `dhclient` run shows two offers from different servers. The switch MAC table maps the rogue server’s MAC to Fa0/5, so shutting that port (`interface Fa0/5`, `shutdown`) and renewing the lease gets laptop1 a proper lease from R1. Lesson: DHCP trusts the first answer; DHCP snooping on real switches exists to stop rogue servers.',
      },
      {
        kind: 'question',
        id: 'q-rogue-gw',
        missionOnly: true,
        conceptId: 'w6-anomaly',
        prompt:
          'Before the fix, what gateway did the rogue server hand out? (the full IPv4 address)',
        answer: {
          type: 'text',
          accept: ['10.6.4.66'],
          misconceptions: [{ match: ['10.6.4.1'], feedback: 'That is R1, the real gateway.' }],
        },
        hints: [
          'laptop1 printed a “gateway” line when it got its lease.',
          'It is the impostor’s own address.',
          'It is on desk-17.',
        ],
        explanation:
          'The rogue server handed out itself (10.6.4.66) as gateway and DNS server. Every client it wins sends its traffic through the attacker — a man-in-the-middle position without touching a cable.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain how you found the second DHCP server and why it was dangerous.',
        rubric: [
          {
            idea: 'Two offers from different servers / the offer came from 10.6.4.66',
            keywords: ['two offers', 'offer', '10.6.4.66', 'rogue'],
          },
          {
            idea: 'It handed out itself as gateway and DNS (man in the middle)',
            keywords: ['gateway', 'man in the middle', 'mitm', 'dns'],
          },
          {
            idea: 'Shut its switch port and renewed the lease',
            keywords: ['shutdown', 'port', 'renew', 'lease'],
          },
        ],
        modelAnswer:
          'laptop1 accepted an offer from 10.6.4.66, which gave itself as gateway and DNS server; the capture showed two offers per Discover, one from R1 and a faster one from that host. Its MAC was on sw1 Fa0/5, so I shut that port and renewed the lease: now only R1 answers and laptop1 uses 10.6.4.1. A rogue server puts itself in the middle of all the traffic of every client it wins.',
      },
    ],
  },
  {
    id: 'w6-m5-boss',
    worldId: 'w6',
    title: 'Boss: The Noisy Night',
    summary: 'Two things went wrong overnight. Use captures and flows to untangle them.',
    minutes: 30,
    goals: [
      'You will be able to spot a poisoned ARP entry by comparing MAC addresses from both sides.',
      'You will be able to separate two problems on one network and gather evidence for each.',
      'You will be able to plan a narrow fix for each problem without disturbing anyone else.',
    ],
    steps: [
      {
        kind: 'predict',
        id: 'predict-boss',
        conceptId: 'w6-anomaly',
        prompt:
          'pc1’s ARP entry for its gateway was poisoned. You unplug the attacker. Is pc1 fixed immediately?',
        options: [
          { id: 'yes', text: 'Yes, the forged entry disappears with the attacker' },
          { id: 'no', text: 'No, the poisoned entry stays in pc1’s cache until it is refreshed' },
        ],
        correct: 'no',
        reveal:
          'ARP caches keep entries for a while. pc1 keeps sending to the attacker’s MAC until the entry expires or is flushed and learned again from the real gateway.',
      },
      {
        kind: 'explain',
        id: 'explain-boss-plan',
        conceptId: 'w6-anomaly',
        title: 'Two problems, one shift',
        cards: [
          {
            text: 'Why this matters: real incidents rarely come one at a time. On a bad night, two different things go wrong at once, and their symptoms get mixed up. A good detective sorts the clues first: which ones belong to which case? This boss mission puts all your capture skills together.',
          },
          {
            text: 'ARP has no authentication: any host can send an ARP reply claiming to be the gateway. This is **[[ARP spoofing|arp spoofing]]**. A victim that believes it **poisons** its **[[ARP cache|arp cache]]** and sends its traffic to the attacker instead. Step through an attack.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc1', 'attacker', 'r1'],
              hops: [
                {
                  at: 1,
                  label: 'Forged reply',
                  text: 'The attacker sends pc1 an ARP reply: "the gateway\'s IP address is at my MAC address". Nobody asked, but pc1 believes it.',
                },
                {
                  at: 0,
                  label: 'Cache poisoned',
                  text: "pc1's ARP cache now maps the gateway's IP address to the attacker's MAC address.",
                },
                {
                  at: 1,
                  label: 'Traffic diverted',
                  text: "pc1's packets for other subnets now go to the attacker, who can read them or drop them.",
                },
                {
                  at: 2,
                  label: 'Gateway unaware',
                  text: "R1 never sees pc1's traffic, so from the router everything looks quiet.",
                },
              ],
            },
            check: {
              prompt: 'How do you spot a poisoned gateway entry from pc1?',
              options: [
                {
                  id: 'mac',
                  text: "In `ip neigh`, the gateway's IP address is paired with another host's MAC address",
                },
                {
                  id: 'ip',
                  text: "The gateway's IP address has changed",
                  feedback:
                    'The poisoned entry keeps the correct IP address. It is the hardware address next to it that is wrong.',
                },
                {
                  id: 'slow',
                  text: 'Pings to the gateway are slower',
                  feedback:
                    'Timing is unreliable evidence. Compare the hardware addresses instead.',
                },
              ],
              correct: 'mac',
              why: 'A spoofed entry pairs the right IP address with the wrong MAC address. Compare it with the MAC address the router really has, or with what `tcpdump -e` shows.',
            },
          },
          {
            text: 'A poisoned entry can **outlive** the attack: the cache keeps the bad mapping until it expires or is cleared. Removing the attacker is not enough; the victim must learn the genuine MAC address again.',
          },
          {
            text: 'Watch a cache get poisoned. pc1 talks to its gateway R1 normally. Then the printer starts sending forged ARP replies. Keep an eye on pc1’s ARP table beside the diagram.',
            widget: {
              kind: 'scenario',
              title: 'The gateway changes its MAC address',
              scenario: {
                seed: 669,
                devices: [
                  { kind: 'switch', id: 'sw1' },
                  { kind: 'host', id: 'pc1', ip: '10.6.18.10/24', gateway: '10.6.18.1' },
                  { kind: 'host', id: 'printer', ip: '10.6.18.44/24', gateway: '10.6.18.1' },
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: { 'Gi0/0': { ip: '10.6.18.1/24' } },
                  },
                ],
                links: [
                  { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
                  { a: 'printer:eth0', b: 'sw1:Fa0/3' },
                  { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
                ],
                attacks: [
                  {
                    kind: 'arp-spoof',
                    from: 'printer',
                    victim: 'pc1',
                    impersonate: '10.6.18.1',
                    count: 3,
                    intervalMs: 200,
                    startMs: 1500,
                  },
                ],
              },
              beats: [
                {
                  device: 'pc1',
                  command: 'ping -c 1 10.6.18.1',
                  caption:
                    'pc1 asks for the gateway’s MAC address, R1 answers, and the ping succeeds. Everything is normal.',
                },
                {
                  device: 'pc1',
                  command: 'ip neigh',
                  caption: 'pc1’s ARP cache holds one entry: 10.6.18.1 at R1’s real MAC address.',
                },
                {
                  device: 'pc1',
                  command: 'sleep 2',
                  caption:
                    'Two seconds pass. The printer sends pc1 three ARP replies that nobody asked for: “10.6.18.1 is at my MAC address”.',
                },
                {
                  device: 'pc1',
                  command: 'ip neigh',
                  caption:
                    'Same IP address, **different MAC address**. pc1 believed the forged replies. Its cache is poisoned.',
                },
                {
                  device: 'pc1',
                  command: 'tcpdump -e arp',
                  caption:
                    'The evidence: one Request and its genuine Reply, then three **Replies with no Request**, all from the printer’s MAC address. Unsolicited replies for the gateway are the signature of ARP spoofing.',
                },
                {
                  device: 'pc1',
                  command: 'ping -c 1 10.6.18.1',
                  caption:
                    'The ping now goes to the printer instead of R1, and nothing comes back. The attack is invisible from the router’s side.',
                },
              ],
              watch: [{ device: 'pc1', table: 'arp' }],
            },
          },
          {
            text: 'Two hosts misbehave on the same LAN. Build your plan for the shift one row at a time.',
            widget: {
              kind: 'table',
              title: 'Plan for the shift',
              columns: ['Symptom', 'Tool', 'Look for'],
              rows: [
                {
                  cells: [
                    'pc1 lost the server',
                    '`ip neigh`, `tcpdump -e` on pc1',
                    "The gateway's IP mapped to an unexpected MAC",
                  ],
                  text: 'Start with the victim: what does it believe about its gateway?',
                },
                {
                  cells: [
                    '"Weird probes" at the server',
                    '`flows` on mon',
                    'One host touching many ports or hosts',
                  ],
                  text: 'The sensor sees everything that passes R1.',
                },
                {
                  cells: [
                    'Which port is the attacker on?',
                    '`show mac address-table` on sw1',
                    'The port next to the bad MAC',
                  ],
                  text: 'Cutting the port removes the attacker without disturbing anyone else.',
                },
                {
                  cells: [
                    'Cut off the prober only',
                    'an ACL on R1',
                    'Deny that one source, permit the rest',
                  ],
                  text: 'Remember the implicit deny at the end of every ACL.',
                },
              ],
            },
          },
          {
            text: '**Your mission.** The night log is a mess. pc1 lost its connection to the server subnet, and the server team reports "weird probes". You have consoles on pc1, the sensor mon (it sees every frame through R1), sw1 and R1. Generate a few seconds of traffic before you read the captures. pc1 must reach the server again with genuine ARP information, and the prober must be cut off from the server subnet, without disturbing anyone else.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-arp-evidence',
        conceptId: 'w6-anomaly',
        title: 'Try it: collect the ARP evidence',
        objective:
          'pc1 cannot reach its gateway. Compare what pc1 and R1 believe, and trace the impostor to a switch port.',
        scenario: {
          seed: 670,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '10.6.19.10/24', gateway: '10.6.19.1' },
            {
              kind: 'host',
              id: 'cam',
              name: 'lobby-camera',
              ip: '10.6.19.55/24',
              gateway: '10.6.19.1',
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.6.19.1/24' } },
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'cam:eth0', b: 'sw1:Fa0/5' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
          ],
          attacks: [
            {
              kind: 'arp-spoof',
              from: 'cam',
              victim: 'pc1',
              impersonate: '10.6.19.1',
              count: 5,
              intervalMs: 200,
            },
          ],
        },
        consoles: ['pc1', 'r1', 'sw1'],
        tasks: [
          {
            device: 'pc1',
            command: 'ping -c 2 10.6.19.1',
            why: 'Confirm the symptom: can pc1 reach its gateway?',
            explain:
              '100% packet loss. R1 is up, so something between pc1 and R1 is wrong. Start with what pc1 believes.',
          },
          {
            device: 'pc1',
            command: 'ip neigh',
            why: 'Which MAC address does pc1 use for its gateway 10.6.19.1?',
            explain:
              'One entry for 10.6.19.1, with a MAC address. Write down its first few characters and compare it with the router’s own answer next.',
          },
          {
            device: 'r1',
            command: 'show arp',
            why: 'Ask R1 for its own MAC address: the line for 10.6.19.1 with no age (`-`).',
            explain:
              'Cisco writes MAC addresses in dotted groups of four, Linux in pairs with colons, but the digits are the same. R1’s MAC address does **not** match the one in pc1’s cache. pc1’s cache is poisoned.',
            accept: ['sh arp'],
          },
          {
            device: 'pc1',
            command: 'tcpdump -e arp',
            why: 'Look at the ARP frames pc1 received, with their MAC addresses.',
            explain:
              'Two different MAC addresses both claim to be 10.6.19.1. R1 answered once; the other one keeps sending replies every 200 ms that nobody asked for. That is the impostor.',
          },
          {
            device: 'sw1',
            command: 'show mac address-table',
            why: 'Find the switch port where the impostor’s MAC address lives.',
            explain:
              'The impostor’s MAC address is on **Fa0/5**, the lobby camera’s port. You now have evidence from three places: the victim, the router and the switch.',
            accept: ['sh mac address-table'],
          },
        ],
      },
      {
        kind: 'lab',
        id: 'lab-boss',
        conceptId: 'w6-anomaly',
        title: 'Clean up after the night',
        objective:
          'Restore pc1’s path to the server 10.6.6.80 with a genuine ARP entry for its gateway, and stop the host that probes the server from reaching the server subnet.',
        scenario: {
          seed: 65,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '10.6.5.10/24', gateway: '10.6.5.1' },
            { kind: 'host', id: 'pc2', ip: '10.6.5.20/24', gateway: '10.6.5.1' },
            { kind: 'host', id: 'printer', ip: '10.6.5.44/24', gateway: '10.6.5.1' },
            { kind: 'host', id: 'guest', ip: '10.6.5.77/24', gateway: '10.6.5.1' },
            { kind: 'host', id: 'mon', ip: '10.6.5.99/24', ids: { watch: ['r1'] } },
            {
              kind: 'host',
              id: 'srv',
              ip: '10.6.6.80/24',
              gateway: '10.6.6.1',
              services: [
                { kind: 'http', body: 'server' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.6.5.1/24' }, 'Gi0/1': { ip: '10.6.6.1/24' } },
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
            { a: 'printer:eth0', b: 'sw1:Fa0/3' },
            { a: 'guest:eth0', b: 'sw1:Fa0/4' },
            { a: 'mon:eth0', b: 'sw1:Fa0/6' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'r1:Gi0/1', b: 'srv:eth0' },
          ],
          attacks: [
            {
              kind: 'arp-spoof',
              from: 'printer',
              victim: 'pc1',
              impersonate: '10.6.5.1',
              count: 5,
              intervalMs: 200,
            },
            {
              kind: 'port-scan',
              from: 'guest',
              target: '10.6.6.80',
              ports: [21, 22, 23, 25, 80, 110, 143, 443, 445, 3389, 8080],
              delayMs: 100,
            },
          ],
        },
        consoles: ['pc1', 'mon', 'sw1', 'r1'],
        checks: [
          {
            type: 'arp-genuine',
            host: 'pc1',
            ip: '10.6.5.1',
            description: 'pc1’s ARP entry for its gateway is genuine',
          },
          {
            type: 'reach',
            from: 'pc1',
            to: '10.6.6.80',
            description: 'pc1 reaches the server',
          },
          {
            type: 'reach',
            from: 'pc2',
            to: '10.6.6.80',
            description: 'pc2 still reaches the server',
          },
          {
            type: 'no-reach',
            from: 'guest',
            to: '10.6.6.80',
            description: 'the prober can no longer reach the server',
          },
        ],
        hints: [
          'Two clues: run `ip neigh` on pc1 and compare the gateway’s MAC with `show arp` on R1; then let time pass and run flows on mon.',
          'The host that answers for the gateway sits on one switch port, and the one with many short conversations to the server is a different LAN address. Each needs its own fix, and pc1’s cache must be cleaned after the first.',
          'Disable the impersonator’s switch port, flush pc1’s neighbour cache and ping the gateway again. Block the prober’s address inbound on R1’s LAN interface with an ACL that permits everything else.',
        ],
        solution: [
          { device: 'pc1', command: 'ping -c 2 10.6.5.20' },
          { device: 'sw1', command: 'conf t' },
          { device: 'sw1', command: 'interface Fa0/3' },
          { device: 'sw1', command: 'shutdown' },
          { device: 'pc1', command: 'ip neigh flush all' },
          { device: 'pc1', command: 'ping -c 1 10.6.5.1' },
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'access-list 130 deny ip host 10.6.5.77 any' },
          { device: 'r1', command: 'access-list 130 permit ip any any' },
          { device: 'r1', command: 'interface Gi0/0' },
          { device: 'r1', command: 'ip access-group 130 in' },
        ],
        difficulty: 'hard',
        tags: ['capture', 'arp', 'acl', 'attack'],
        minutes: 30,
        story:
          'Incident #666, “The Noisy Night”: overnight, pc1 lost its path to the server while the IDS lit up with probes. Two different things are happening on this network at once.',
        writeup:
          'Two attacks overlapped: an ARP spoofer poisoned pc1’s gateway entry, and another host probed the server. Captures show unsolicited ARP replies for 10.6.5.1 from the wrong MAC, and flows show 10.6.5.77 touching many server ports. The fix is shutting the spoofer’s switch port (Fa0/3), flushing pc1’s ARP cache (`ip neigh flush all`) and re-pinging the gateway, then blocking 10.6.5.77 with access list 130 on the router. Lesson: in an incident, separate the symptoms first; each needs its own evidence and its own containment.',
      },
      {
        kind: 'question',
        id: 'q-boss-who',
        missionOnly: true,
        conceptId: 'w6-anomaly',
        prompt: 'Which device impersonated the gateway? (its host name)',
        answer: {
          type: 'text',
          accept: ['printer', '10.6.5.44'],
          misconceptions: [
            {
              match: ['guest', '10.6.5.77'],
              feedback: 'guest was the prober, not the impersonator.',
            },
          ],
        },
        hints: [
          'pc1’s cache mapped the gateway to a MAC that is not R1’s.',
          'Find that MAC in sw1’s MAC address table.',
          'It is a device nobody suspects.',
        ],
        explanation:
          'The printer (10.6.5.44) sent forged ARP replies saying the gateway lived at its MAC. pc1 believed them and sent its traffic to the printer, which dropped it.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Write the morning report: what happened overnight, how you found it, and what you changed.',
        rubric: [
          {
            idea: 'ARP spoofing: the printer forged the gateway’s MAC in pc1’s cache',
            keywords: ['arp spoof', 'arp poison', 'forged', 'printer', 'poisoned'],
          },
          {
            idea: 'A port scan from guest found with flows',
            keywords: ['scan', 'flows', 'guest', '10.6.5.77', 'many ports'],
          },
          {
            idea: 'Shut the printer’s port and flushed pc1’s ARP cache',
            keywords: ['shutdown', 'flush', 'neigh'],
          },
          {
            idea: 'Blocked the scanner with an ACL on R1',
            keywords: ['access-list', 'acl', 'access-group'],
          },
        ],
        modelAnswer:
          'Two incidents. First, ARP spoofing: pc1 mapped 10.6.5.1 to the printer’s MAC instead of R1’s; the printer (sw1 Fa0/3) was sending forged replies. I shut Fa0/3, flushed pc1’s neighbour cache and pinged the gateway so pc1 learned R1’s real MAC. Second, flows on the sensor showed guest (10.6.5.77) with short conversations to 11 ports of the server — a port scan. ACL 130 inbound on R1’s LAN interface now denies that host and permits everyone else.',
      },
    ],
  },
];
