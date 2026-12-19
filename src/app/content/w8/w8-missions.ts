import { Concept, Mission } from '../../learning/mission.model';

/**
 * World 8 — Attack Anatomy. Every attack here is simulated and exploits a networking mistake
 * from earlier worlds. Each lab follows detect → analyse → mitigate, and grading checks the
 * mitigated state, never the commands typed. The boss chains DHCP starvation with a rogue
 * DHCP server.
 */

export const W8_CONCEPTS: readonly Concept[] = [
  {
    id: 'w8-recon',
    worldId: 'w8',
    title: 'Reconnaissance and scanning',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w8-recon-r1',
        conceptId: 'w8-recon',
        prompt:
          'One source opens connections to ports 21, 22, 23, 25, 80, 110, 143 and 443 on the same server within a second. What is the most likely explanation?',
        answer: {
          type: 'choice',
          correct: 'scan',
          options: [
            { id: 'scan', text: 'A port scan: someone is mapping which services exist' },
            {
              id: 'browser',
              text: 'A web browser loading a page',
              feedback: 'A browser talks to one or two web ports, not to mail and file services.',
            },
            {
              id: 'backup',
              text: 'A nightly backup job',
              feedback: 'Backups use one protocol for a long time, not many ports for an instant.',
            },
          ],
        },
        hints: [
          'Look at the spread of ports rather than any single one.',
          'Normal clients know which service they want.',
          'Who would try every door in a row, just to see which ones open?',
        ],
        explanation:
          'Touching many ports in quick succession is the signature of a scan. Attackers scan first to learn which services are exposed, so every unneeded open port is free information for them.',
      },
      {
        kind: 'question',
        id: 'w8-recon-r2',
        conceptId: 'w8-recon',
        prompt: 'Why does an IDS scan rule count SYNs per source over a time window?',
        answer: {
          type: 'choice',
          correct: 'threshold',
          options: [
            {
              id: 'threshold',
              text: 'One SYN is normal; many from one source in a short time is suspicious',
            },
            {
              id: 'block',
              text: 'So the IDS can block the scanner',
              feedback: 'An IDS only raises alerts. Blocking is the job of a firewall or ACL.',
            },
            {
              id: 'speed',
              text: 'Counting makes the IDS faster',
              feedback: 'The threshold is about accuracy, not speed.',
            },
          ],
        },
        hints: [
          'Every TCP connection starts with a SYN.',
          'An alert on every SYN would bury the analyst.',
          'What separates a scanner from a normal client?',
        ],
        explanation:
          'Every connection begins with a SYN, so alerting on each one would be useless noise. A threshold per source (for example five SYNs in ten seconds) separates a scanner from ordinary clients.',
      },
    ],
  },
  {
    id: 'w8-arp-spoofing',
    worldId: 'w8',
    title: 'ARP spoofing',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w8-arp-r1',
        conceptId: 'w8-arp-spoofing',
        prompt: 'Why can a host on the same LAN poison another host’s ARP cache at all?',
        answer: {
          type: 'choice',
          correct: 'trust',
          options: [
            { id: 'trust', text: 'ARP has no authentication: hosts believe any reply they get' },
            {
              id: 'router',
              text: 'The router forwards forged replies',
              feedback: 'ARP never crosses a router; this all happens inside one LAN.',
            },
            {
              id: 'dhcp',
              text: 'The DHCP server hands out the wrong MAC addresses',
              feedback: 'DHCP hands out IP settings, not the IP-to-MAC mappings.',
            },
          ],
        },
        hints: [
          'How does a host check that an ARP reply is genuine?',
          'Think back to how ARP was designed: for a small, trusted LAN.',
          'Linux even accepts replies it never asked for when the entry already exists.',
        ],
        explanation:
          'ARP was designed for a trusted LAN and has no authentication. A forged reply that says “the gateway is at my MAC” simply overwrites the cache entry, and the victim starts sending its traffic to the attacker.',
      },
      {
        kind: 'question',
        id: 'w8-arp-r2',
        conceptId: 'w8-arp-spoofing',
        prompt: 'In a capture, which pattern points to ARP spoofing of the gateway 192.168.8.1?',
        answer: {
          type: 'choice',
          correct: 'two-macs',
          options: [
            {
              id: 'two-macs',
              text: 'Replies for 192.168.8.1 arrive from two different MAC addresses, unasked',
            },
            {
              id: 'requests',
              text: 'Many ARP requests asking who has 192.168.8.1',
              feedback: 'Requests are normal; they are how hosts look up the gateway.',
            },
            {
              id: 'icmp',
              text: 'Ping replies from 192.168.8.1',
              feedback: 'Pings working says nothing about who is answering ARP.',
            },
          ],
        },
        hints: [
          'Each IP address should belong to one network card.',
          'Who asked for those replies?',
          'Compare the hardware addresses in the replies.',
        ],
        explanation:
          'One IP address should map to one MAC. A steady stream of unsolicited replies claiming the gateway’s address from a second MAC is the classic sign of spoofing.',
      },
    ],
  },
  {
    id: 'w8-dhcp-attacks',
    worldId: 'w8',
    title: 'Rogue DHCP and starvation',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w8-dhcp-r1',
        conceptId: 'w8-dhcp-attacks',
        prompt:
          'A rogue DHCP server hands clients its own address as gateway and DNS server. What does the attacker gain?',
        answer: {
          type: 'choice',
          correct: 'mitm',
          options: [
            {
              id: 'mitm',
              text: 'All the clients’ outside traffic and name lookups pass through it',
            },
            {
              id: 'nothing',
              text: 'Nothing: clients ignore unknown servers',
              feedback: 'DHCP clients accept the first offer they get; there is no check.',
            },
            {
              id: 'password',
              text: 'The clients’ Wi-Fi password',
              feedback: 'DHCP never carries passwords. Think about the settings it does hand out.',
            },
          ],
        },
        hints: [
          'Which two settings did the rogue hand out?',
          'Where does a host send everything that is not on its own subnet?',
          'And who answers its name lookups?',
        ],
        explanation:
          'Clients take the first offer. As gateway the attacker receives all traffic leaving the subnet; as DNS server it decides where every name points. That is a man-in-the-middle with no hacking of the victim at all.',
      },
      {
        kind: 'question',
        id: 'w8-dhcp-r2',
        conceptId: 'w8-dhcp-attacks',
        prompt: 'Why is DHCP starvation often launched just before a rogue DHCP server?',
        answer: {
          type: 'choice',
          correct: 'silence',
          options: [
            {
              id: 'silence',
              text: 'An empty pool silences the real server, so only the rogue answers',
            },
            {
              id: 'crash',
              text: 'It crashes the router',
              feedback: 'The router keeps working; only its pool runs dry.',
            },
            {
              id: 'faster',
              text: 'It makes the network faster for the attacker',
              feedback: 'Speed is not the goal. Think about who can still answer a Discover.',
            },
          ],
        },
        hints: [
          'What does a real server do when its pool is empty?',
          'Clients take whichever offer arrives.',
          'Remove the competition, then answer alone.',
        ],
        explanation:
          'Starvation leases every address to fake MACs. The real server then stays silent, and the rogue server’s offers are the only ones left. Port security caps how many MACs one port may use, which stops the flood at the switch.',
      },
    ],
  },
  {
    id: 'w8-dns-and-beyond',
    worldId: 'w8',
    title: 'DNS poisoning and other attacks',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w8-dns-r1',
        conceptId: 'w8-dns-and-beyond',
        prompt:
          'A capture shows two DNS responses to the same query ID: the first says 192.168.8.66, the second 192.168.8.80. Which one does the client use?',
        answer: {
          type: 'choice',
          correct: 'first',
          options: [
            { id: 'first', text: 'The first one; the later answer is ignored' },
            {
              id: 'second',
              text: 'The second one, because it comes from the real server',
              feedback: 'A plain DNS client cannot tell which server is real.',
            },
            {
              id: 'both',
              text: 'Both, alternating',
              feedback: 'Once the query has an answer, it is finished.',
            },
          ],
        },
        hints: [
          'How does the client match a response to its question?',
          'Is there anything in plain DNS that proves who answered?',
          'The race goes to the fastest.',
        ],
        explanation:
          'Plain DNS matches answers by query ID and port only, so the first matching answer wins. An attacker who sees the query can answer faster than the real server. DNSSEC (signed answers) and encrypted DNS defeat this.',
      },
      {
        kind: 'question',
        id: 'w8-dns-r2',
        conceptId: 'w8-dns-and-beyond',
        prompt:
          'After compromising one PC, an attacker reaches the database server directly, because every device sits in one flat subnet. What is this stage called?',
        answer: {
          type: 'choice',
          correct: 'lateral',
          options: [
            { id: 'lateral', text: 'Lateral movement' },
            {
              id: 'recon',
              text: 'Reconnaissance',
              feedback: 'Recon is mapping the target. Here the attacker is already moving inside.',
            },
            {
              id: 'exfil',
              text: 'Exfiltration',
              feedback: 'Exfiltration is getting data out, which comes later.',
            },
          ],
        },
        hints: [
          'The attacker is already inside.',
          'It is moving from one internal machine to another.',
          'Segmentation exists to make this stage hard.',
        ],
        explanation:
          'Lateral movement is spreading from the first foothold to more valuable systems. Segmentation (VLANs plus ACLs between them) forces that traffic through a point where it can be blocked and logged.',
      },
    ],
  },
];

export const W8_MISSIONS: readonly Mission[] = [
  {
    id: 'w8-m1-recon',
    worldId: 'w8',
    title: 'Who Is Knocking? Reconnaissance',
    summary: 'Catch a port scan with an IDS rule and close the door it found.',
    minutes: 25,
    goals: [
      'You will be able to explain reconnaissance and what a port scan looks for.',
      'You will be able to tell an open port from a closed one by the answer it sends.',
      'You will be able to write an IDS rule with a threshold, and shrink what a scan can find.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-recon',
        conceptId: 'w8-recon',
        title: 'Reconnaissance',
        cards: [
          {
            text: 'Why this matters: before a burglar breaks in, they walk down the street and try every door handle. On a network, that walk is called a **port scan**. If you can see it happening, you get a warning before the real attack.',
          },
          {
            text: 'Before attacking, an intruder maps the network: which hosts answer and which **TCP ports** accept a connection. This is **[[reconnaissance]]**, the first stage of almost every attack.',
          },
          {
            text: 'A **[[port scan]]** knocks on many ports. An open port answers **SYN-ACK**; a closed one answers **RST**. One host touching many ports in a short time is noisy, and that noise is what an IDS can detect.',
            widget: {
              kind: 'packet-walk',
              nodes: ['mallory', 'sw1', 'srv'],
              hops: [
                {
                  at: 0,
                  label: 'SYN to port 21',
                  text: 'mallory knocks on port 21 (FTP).',
                },
                {
                  at: 2,
                  label: 'RST',
                  text: 'srv answers with a reset: closed, nothing listens there.',
                },
                {
                  at: 0,
                  label: 'SYN to port 23',
                  text: 'mallory tries port 23 (telnet).',
                },
                {
                  at: 2,
                  label: 'SYN-ACK',
                  text: 'srv answers SYN-ACK: open! mallory notes it and moves on to the next port.',
                },
              ],
            },
          },
          {
            text: 'Each answer tells the scanner something.',
            check: {
              prompt:
                'A scanner sends a SYN to a closed port on a host with no firewall. What comes back?',
              options: [
                {
                  id: 'synack',
                  text: 'SYN-ACK',
                  feedback: 'SYN-ACK means something is listening and willing to connect.',
                },
                {
                  id: 'rst',
                  text: 'RST',
                },
                {
                  id: 'nothing',
                  text: 'Nothing at all',
                  feedback:
                    'Silence usually means a filter dropped the packet; an unfiltered host answers closed ports.',
                },
              ],
              correct: 'rst',
              why: 'The TCP stack answers a closed port with a reset, which tells the scanner “closed”.',
            },
          },
          {
            text: 'In the **Try it**, `sensor` is an IDS that receives a copy of every frame to and from a server. It starts with **no rules**, so it reports nothing. On its console, `ids rules`, `ids alerts` and `ids add <rule>` manage rules, and `tcpdump` and `flows` show what it captured.',
          },
          {
            text: 'A rule that alerts on every SYN to srv would also fire for every normal connection. A **[[threshold]]** fires only when one source sends many SYNs in a short window: the shape of a scan.',
            check: {
              prompt: 'Why add a threshold to a scan rule?',
              options: [
                {
                  id: 'noise',
                  text: 'So normal users opening a few connections do not raise alerts',
                },
                {
                  id: 'block',
                  text: 'So the IDS can block the scanner',
                  feedback: 'An IDS never blocks, with or without thresholds.',
                },
              ],
              correct: 'noise',
              why: 'Too many false alarms and people stop reading alerts. A threshold keeps the rule quiet until the traffic looks like a scan.',
            },
          },
          {
            text: 'Time in the simulator only moves while a command waits, for example `ping` or `sleep`. To catch a scan, you add the rule **first**, then let time pass with `sleep`, then read `ids alerts`. A rule never sees traffic from before it existed.',
          },
          {
            text: 'Watch a scan. The `scanner` knocks on four ports of the server `web8`: 21, 22, 80 and 443. Only port 80 has a program listening. Watch what comes back from each knock.',
            widget: {
              kind: 'scenario',
              title: 'Knocking on doors',
              scenario: {
                seed: 801,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw8',
                  },
                  {
                    kind: 'host',
                    id: 'web8',
                    ip: '10.80.8.80/24',
                    services: [
                      {
                        kind: 'http',
                        body: 'intranet',
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'scanner',
                    ip: '10.80.8.66/24',
                  },
                ],
                links: [
                  {
                    a: 'web8:eth0',
                    b: 'sw8:Fa0/1',
                  },
                  {
                    a: 'scanner:eth0',
                    b: 'sw8:Fa0/2',
                  },
                ],
                attacks: [
                  {
                    kind: 'port-scan',
                    from: 'scanner',
                    target: '10.80.8.80',
                    ports: [21, 22, 80, 443],
                    startMs: 300,
                    delayMs: 300,
                  },
                ],
              },
              beats: [
                {
                  device: 'web8',
                  command: 'sleep 2',
                  caption:
                    'Each knock is a SYN. Ports 21, 22 and 443 answer RST: closed, nobody home. Port 80 answers SYN-ACK: open. The scanner writes that down and moves on.',
                },
                {
                  device: 'web8',
                  command: 'ss -t -l',
                  caption:
                    'The server’s own list of listening ports. Only port 80 is open, which is exactly what the scan found. Every open port is a door an attacker can try.',
                },
              ],
              watch: [
                {
                  device: 'sw8',
                  table: 'mac',
                },
              ],
            },
            check: {
              prompt:
                'A scan found port 80 open and ports 21, 22 and 443 closed. Which answer did port 80 send?',
              options: [
                {
                  id: 'synack',
                  text: 'SYN-ACK',
                },
                {
                  id: 'rst',
                  text: 'RST',
                  feedback: 'RST means closed: no program is listening on that port.',
                },
                {
                  id: 'none',
                  text: 'Nothing',
                  feedback:
                    'Silence usually means a filter dropped the probe. This server has no filter.',
                },
              ],
              correct: 'synack',
              why: 'An open port starts the handshake: it answers SYN-ACK. A closed port answers RST.',
            },
          },
          {
            text: 'Recap: **reconnaissance** is the attacker’s first step: find what is there. A **port scan** sends a SYN to many ports; open ports answer SYN-ACK, closed ones RST. An IDS rule with a **threshold** fires on many SYNs from one source in a short time, which is the shape of a scan, not of normal use. The best defense is to have fewer open doors.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-scan-rule',
        conceptId: 'w8-recon',
        title: 'Try it: catch a scan and close a door',
        objective:
          'Add a threshold rule on the sensor, let a scan happen, read the alert, then stop a service the server does not need.',
        scenario: {
          seed: 802,
          devices: [
            {
              kind: 'switch',
              id: 'sw8',
            },
            {
              kind: 'host',
              id: 'srv8',
              ip: '10.80.9.80/24',
              services: [
                {
                  kind: 'http',
                  body: 'intranet',
                },
                {
                  kind: 'tcp',
                  port: 21,
                  name: 'ftp',
                  banner: '220 FTP server ready',
                },
              ],
            },
            {
              kind: 'host',
              id: 'scanner',
              ip: '10.80.9.66/24',
            },
            {
              kind: 'host',
              id: 'sensor',
              ip: '10.80.9.99/24',
              ids: {
                watch: ['srv8'],
              },
            },
          ],
          links: [
            {
              a: 'srv8:eth0',
              b: 'sw8:Fa0/1',
            },
            {
              a: 'scanner:eth0',
              b: 'sw8:Fa0/2',
            },
            {
              a: 'sensor:eth0',
              b: 'sw8:Fa0/3',
            },
          ],
          attacks: [
            {
              kind: 'port-scan',
              from: 'scanner',
              target: '10.80.9.80',
              ports: [21, 22, 23, 25, 80, 110, 443],
              startMs: 1000,
              delayMs: 100,
            },
          ],
        },
        consoles: ['sensor', 'srv8'],
        tasks: [
          {
            device: 'sensor',
            command:
              'ids add alert tcp any any -> 10.80.9.80 any (msg:"Possible port scan"; flags:S; detection_filter:track by_src, count 4, seconds 10; sid:1000201;)',
            why: 'Add the rule **before** the scan arrives. It should fire only when one source sends many SYNs to the server in a short time.',
            explain:
              '`detection_filter:track by_src, count 4, seconds 10` means: count SYNs per source address, and only alert when one source sends more than 4 within 10 seconds. One user opening a web page stays quiet.',
          },
          {
            device: 'sensor',
            command: 'sleep 3',
            why: 'Let 3 seconds of simulated time pass, so the scan can happen.',
            explain:
              'While you waited, the scanner knocked on seven ports, one every 100 milliseconds.',
          },
          {
            device: 'sensor',
            command: 'ids alerts',
            why: 'Did the rule notice the scan?',
            explain:
              'Yes: an alert with your message, from the scanner’s address (10.80.9.66). The scan still reached the server: the IDS only reports.',
          },
          {
            device: 'srv8',
            command: 'ss -t -l',
            why: 'Now shrink what the next scan can find. Which ports does the server listen on?',
            explain:
              'Two listening ports: 80 (the website, needed) and 21 (FTP, an old file-transfer service nobody here uses).',
            accept: ['ss -tl', 'ss -lt'],
          },
          {
            device: 'srv8',
            command: 'systemctl stop ftp',
            why: 'Stop the service that is not needed.',
            explain:
              'No message means it stopped. A port with nothing behind it cannot be attacked.',
          },
          {
            device: 'srv8',
            command: 'ss -t -l',
            why: 'Check again.',
            explain:
              'Only port 80 is left. The website still works, and the next scan finds one door fewer.',
            accept: ['ss -tl', 'ss -lt'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-telnet',
        conceptId: 'w8-recon',
        prompt:
          'Why is stopping an unneeded service, like telnet on port 23, a better fix than only adding an IDS rule?',
        answer: {
          type: 'choice',
          correct: 'surface',
          options: [
            {
              id: 'surface',
              text: 'An IDS only reports; removing the unneeded service removes the risk',
            },
            {
              id: 'faster',
              text: 'It makes the scan slower',
              feedback: 'The scan runs at the same speed. Think about what it can find.',
            },
            {
              id: 'hide',
              text: 'It hides srv from the network',
              feedback: 'srv still answers on its web port. Only one door was closed.',
            },
          ],
        },
        hints: [
          'Does an IDS stop traffic?',
          'What could an attacker do with a clear-text login service?',
          'The smaller the attack surface, the less a scan finds.',
        ],
        explanation:
          'An IDS is a smoke detector, not a sprinkler. Telnet sends passwords in clear text, and an intranet web server does not need it. Turning off what you do not need shrinks the attack surface, so the next scan finds less.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain how you detected the scan and why you changed srv.',
        rubric: [
          {
            idea: 'A scan touches many ports from one source in a short time',
            keywords: ['many ports', 'one source', 'syn', 'scan'],
          },
          {
            idea: 'The rule uses a threshold per source to avoid noise',
            keywords: ['threshold', 'detection_filter', 'count', 'by_src', 'per source'],
          },
          {
            idea: 'The unneeded clear-text service was turned off',
            keywords: ['telnet', 'port 23', 'stop', 'attack surface', 'unneeded'],
          },
        ],
        modelAnswer:
          'The sensor had no rules, so I added one that alerts when one source sends more than a few SYNs in ten seconds (`detection_filter:track by_src, count 4, seconds 10`): normal clients stay quiet, a scanner does not. After the scan, the sensor alerted on the scanner’s address. `ss -t -l` showed the server also offered FTP, which it did not need, so I stopped it with `systemctl stop ftp`. The website still works, and the next scan finds one door fewer.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-recon',
        conceptId: 'w8-recon',
        title: 'Detect the scan, then shrink the target',
        objective:
          'Make the sensor alert on the port scan against srv, and make sure the scan found nothing that srv does not need: srv should offer its web site, and nothing on the legacy remote-login port.',
        scenario: {
          seed: 87,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '192.168.8.10/24' },
            {
              kind: 'host',
              id: 'srv',
              ip: '192.168.8.80/24',
              services: [
                { kind: 'http', body: 'intranet' },
                { kind: 'tcp', port: 23, name: 'telnet', banner: 'Ubuntu 24.04 LTS login:' },
              ],
            },
            { kind: 'host', id: 'mallory', ip: '192.168.8.66/24' },
            { kind: 'host', id: 'sensor', ip: '192.168.8.99/24', ids: { watch: ['srv'] } },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'srv:eth0', b: 'sw1:Fa0/4' },
            { a: 'mallory:eth0', b: 'sw1:Fa0/5' },
            { a: 'sensor:eth0', b: 'sw1:Fa0/6' },
          ],
          attacks: [
            {
              kind: 'port-scan',
              from: 'mallory',
              target: '192.168.8.80',
              ports: [21, 22, 23, 25, 80, 110, 143, 443, 3389],
              startMs: 2_000,
            },
          ],
        },
        consoles: ['sensor', 'srv', 'pc1'],
        checks: [
          {
            type: 'ids-alert',
            sensor: 'sensor',
            src: '192.168.8.66',
            description: 'The sensor raised an alert about the scanning host',
          },
          {
            type: 'tcp-port',
            from: 'pc1',
            to: '192.168.8.80',
            port: 23,
            expect: 'closed',
            description: 'srv no longer offers the legacy remote-login service',
          },
          {
            type: 'tcp-port',
            from: 'pc1',
            to: '192.168.8.80',
            port: 80,
            expect: 'open',
            description: 'srv still serves its web site',
          },
        ],
        hints: [
          'Start on the sensor: which rules are loaded? Then on srv, list the listening sockets. Which of them does an intranet web server really need?',
          'A good scan rule matches TCP SYNs from any source and uses a detection_filter that tracks by source, for example 5 SYNs in 10 seconds. Rules only see traffic after they are added, so load the rule first, then let time pass with a ping.',
          'Rule shape: alert tcp any any -> any any (msg:"..."; flags:S; detection_filter:track by_src, count 5, seconds 10; sid:<number>;). On srv, the service manager can stop the remote-login daemon that listens on port 23.',
        ],
        solution: [
          {
            device: 'sensor',
            command:
              'ids add alert tcp any any -> any any (msg:"Port scan"; flags:S; detection_filter:track by_src, count 5, seconds 10; sid:1000001;)',
          },
          { device: 'srv', command: 'systemctl stop telnet' },
          { device: 'sensor', command: 'ping -c 5 192.168.8.80' },
        ],
        difficulty: 'medium',
        tags: ['ids', 'attack', 'tcp'],
        minutes: 15,
        story:
          'Someone keeps checking which doors (ports) are open on the server srv. The security team wants an alert when this happens, and wants srv to offer nothing it does not need.',
        start:
          'First, look at the server and the sensor. On srv, `ss -t -l` lists the services it offers. On `sensor`, `ids rules` shows it has no rules yet. Remember: a rule only sees traffic that arrives after you add it.',
        writeup:
          'Two halves: detection and attack-surface reduction. An IDS rule with a per-source threshold alerts on the scan, and `ss -tl` on srv reveals a legacy Telnet service it doesn’t need, which `systemctl stop telnet` removes while the web site stays up. Letting time pass (for example `ping -c 5`) lets the scan run against the reduced surface. Lesson: you can’t stop someone scanning, but you can make sure the scan finds only what you intend to offer.',
      },
    ],
  },
  {
    id: 'w8-m2-arp',
    worldId: 'w8',
    title: 'The Fake Gateway: ARP Spoofing',
    summary: 'A host on the LAN claims to be the router. Spot it and pin the real gateway.',
    minutes: 25,
    goals: [
      'You will be able to explain how ARP turns an IP address into a MAC address.',
      'You will be able to spot ARP spoofing in an ARP cache and in a capture.',
      'You will be able to explain why a permanent ARP entry resists it.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-arp-spoof',
        conceptId: 'w8-arp-spoofing',
        title: 'How ARP spoofing works',
        cards: [
          {
            text: 'Why this matters: imagine someone changes the name on your neighbour’s mailbox to their own. Now the letters you send to your neighbour go to them instead. ARP spoofing does this to the address of the router, so a PC sends all its internet traffic to the attacker.',
          },
          {
            text: '**[[ARP|arp]]** (Address Resolution Protocol) turns an IP address into a MAC address on a LAN. A host broadcasts “who has `192.168.8.1`?”, the owner replies with its MAC, and the answer goes into the host’s **[[ARP cache|arp cache]]**.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc1', 'sw1', 'r1'],
              hops: [
                {
                  at: 0,
                  label: 'Request (broadcast)',
                  text: 'pc1: who has 192.168.8.1? Tell 192.168.8.10.',
                },
                {
                  at: 1,
                  label: 'Flooded',
                  text: 'sw1 sends the broadcast out of every port.',
                },
                {
                  at: 2,
                  label: 'Reply (unicast)',
                  text: 'R1: 192.168.8.1 is at my MAC.',
                },
                {
                  at: 0,
                  label: 'Cached',
                  text: 'pc1 stores the mapping and sends all its gateway traffic to that MAC.',
                },
              ],
            },
          },
          {
            text: 'ARP has **no authentication**, and hosts accept replies they never asked for. An attacker on the same LAN can keep sending “`192.168.8.1` is at *my* MAC”. This is **[[ARP spoofing|arp spoofing]]**, also called ARP poisoning.',
            widget: {
              kind: 'table',
              title: 'pc1’s ARP cache',
              columns: ['IP address', 'MAC address', 'Moment'],
              rows: [
                {
                  cells: ['192.168.8.1', 'R1’s real MAC', 'Before'],
                  text: 'The gateway maps to the router, as it should.',
                },
                {
                  cells: ['192.168.8.1', 'mallory’s MAC', 'After a forged reply'],
                  text: 'Same IP, attacker’s MAC. Every packet pc1 sends to its gateway now goes to mallory.',
                },
              ],
            },
          },
          {
            text: 'ARP lives inside one LAN.',
            check: {
              prompt: 'Who can ARP-spoof pc1?',
              options: [
                {
                  id: 'internet',
                  text: 'Anyone on the internet',
                  feedback: 'ARP never crosses a router: it only exists inside one LAN.',
                },
                {
                  id: 'lan',
                  text: 'A device on the same LAN',
                },
              ],
              correct: 'lan',
              why: 'The attacker has to be on the same broadcast domain, which is why spoofing usually follows a compromise inside the network.',
            },
          },
          {
            text: 'In the **Try it**, an attacker does exactly that to a PC. In this simulator the attacker does not pass on what it steals, so the victim simply loses its connection to the router. Your tools: `ip neigh` and `tcpdump -e arp` on the victim, and `show arp` on the router, which also shows the router’s real MAC.',
          },
          {
            text: 'On a host, a **[[permanent (static)|static arp entry]]** ARP entry for the gateway cannot be overwritten by forged replies. On switches, **[[Dynamic ARP Inspection|dynamic arp inspection]]** checks ARP replies against known address bindings for the whole network.',
            check: {
              prompt: 'Why does a static ARP entry resist spoofing?',
              options: [
                {
                  id: 'static',
                  text: 'Incoming replies never replace a permanent entry',
                },
                {
                  id: 'crypto',
                  text: 'It encrypts ARP traffic',
                  feedback: 'ARP has no encryption at all; a static entry simply ignores updates.',
                },
              ],
              correct: 'static',
              why: 'The host stops learning that mapping from the network, so forged replies have nothing to overwrite.',
            },
          },
          {
            text: 'Watch an ARP cache get poisoned. First the `victim` pings its router normally. Then the `spoofer` starts sending fake ARP replies. Watch the victim’s ARP cache: the MAC address next to `10.88.0.1` is the one to follow.',
            widget: {
              kind: 'scenario',
              title: 'The fake gateway',
              scenario: {
                seed: 811,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw88',
                  },
                  {
                    kind: 'host',
                    id: 'victim',
                    ip: '10.88.0.10/24',
                    gateway: '10.88.0.1',
                  },
                  {
                    kind: 'router',
                    id: 'r88',
                    name: 'R88',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.88.0.1/24',
                      },
                    },
                  },
                  {
                    kind: 'host',
                    id: 'spoofer',
                    ip: '10.88.0.66/24',
                  },
                ],
                links: [
                  {
                    a: 'victim:eth0',
                    b: 'sw88:Fa0/1',
                  },
                  {
                    a: 'r88:Gi0/0',
                    b: 'sw88:Fa0/8',
                  },
                  {
                    a: 'spoofer:eth0',
                    b: 'sw88:Fa0/5',
                  },
                ],
                attacks: [
                  {
                    kind: 'arp-spoof',
                    from: 'spoofer',
                    victim: 'victim',
                    impersonate: '10.88.0.1',
                    startMs: 1500,
                    intervalMs: 500,
                    count: 3,
                  },
                ],
              },
              beats: [
                {
                  device: 'victim',
                  command: 'ping -c 1 10.88.0.1',
                  caption:
                    'Normal life: the victim asks with ARP "who has 10.88.0.1?", the router answers with its real MAC, and the ping works. The cache now holds the router’s real MAC.',
                },
                {
                  device: 'victim',
                  command: 'sleep 2',
                  caption:
                    'The spoofer sends ARP replies nobody asked for: "10.88.0.1 is at my MAC". The victim believes them and overwrites its cache.',
                },
                {
                  device: 'victim',
                  command: 'ping -c 1 10.88.0.1',
                  caption:
                    'The victim pings the same IP address, but now puts the spoofer’s MAC on the frame. The switch delivers it to the spoofer, and the router never answers.',
                },
              ],
              watch: [
                {
                  device: 'victim',
                  table: 'arp',
                },
              ],
            },
            check: {
              prompt:
                'After the forged replies, which part of the victim’s cache entry for 10.88.0.1 changed?',
              options: [
                {
                  id: 'mac',
                  text: 'The MAC address',
                },
                {
                  id: 'ip',
                  text: 'The IP address',
                  feedback: 'The victim still sends to 10.88.0.1. Look at the other column.',
                },
                {
                  id: 'none',
                  text: 'Nothing changed',
                  feedback: 'Look at the cache table before and after the forged replies.',
                },
              ],
              correct: 'mac',
              why: 'The IP stays the same; only the MAC is replaced with the spoofer’s. That is why the victim does not notice: it still "talks to its router".',
            },
          },
          {
            text: 'Recap: **ARP** finds the MAC address for an IP address on the local network. It has no proof of who is answering, and hosts accept replies they never asked for. **ARP spoofing** uses that to put the attacker’s MAC next to the router’s IP. You spot it by comparing MAC addresses. A permanent entry on a host, or Dynamic ARP Inspection on switches, stops it.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-arp',
        conceptId: 'w8-arp-spoofing',
        title: 'Try it: catch a fake gateway',
        objective:
          'Watch the victim’s ARP cache change, find the forged replies, and compare them with the router’s real MAC.',
        scenario: {
          seed: 812,
          devices: [
            {
              kind: 'switch',
              id: 'sw88',
            },
            {
              kind: 'host',
              id: 'victim',
              ip: '10.88.0.10/24',
              gateway: '10.88.0.1',
            },
            {
              kind: 'router',
              id: 'r88',
              name: 'R88',
              interfaces: {
                'Gi0/0': {
                  ip: '10.88.0.1/24',
                },
              },
            },
            {
              kind: 'host',
              id: 'spoofer',
              ip: '10.88.0.66/24',
            },
          ],
          links: [
            {
              a: 'victim:eth0',
              b: 'sw88:Fa0/1',
            },
            {
              a: 'r88:Gi0/0',
              b: 'sw88:Fa0/8',
            },
            {
              a: 'spoofer:eth0',
              b: 'sw88:Fa0/5',
            },
          ],
          attacks: [
            {
              kind: 'arp-spoof',
              from: 'spoofer',
              victim: 'victim',
              impersonate: '10.88.0.1',
              startMs: 2000,
              intervalMs: 500,
              count: 6,
            },
          ],
        },
        consoles: ['victim', 'r88'],
        tasks: [
          {
            device: 'victim',
            command: 'ping -c 1 10.88.0.1',
            why: 'Start with normal traffic, so the victim learns the router’s MAC.',
            explain: '`1 received`: the router answered, so ARP worked.',
          },
          {
            device: 'victim',
            command: 'ip neigh',
            why: 'Write down the MAC the victim uses for its gateway now.',
            explain:
              'One line for 10.88.0.1 with a MAC address. This is the router’s real MAC, learned honestly.',
            accept: ['ip n', 'arp -n', 'ip neigh show'],
          },
          {
            device: 'victim',
            command: 'sleep 3',
            why: 'Let time pass. The attack starts about two seconds in.',
            explain: 'Nothing visible yet: the attack happens in the background.',
          },
          {
            device: 'victim',
            command: 'ip neigh',
            why: 'Look at the same entry again.',
            explain:
              'Same IP address, different MAC. Nobody changed the router, so this is a red flag: someone else claims to be 10.88.0.1.',
            accept: ['ip n', 'arp -n', 'ip neigh show'],
          },
          {
            device: 'victim',
            command: 'tcpdump -e arp',
            why: 'Find the messages that changed it. `-e` shows the MAC addresses in each frame.',
            explain:
              'Several ARP replies "10.88.0.1 is-at ..." that the victim never asked for, all from the same MAC: the spoofer.',
          },
          {
            device: 'r88',
            command: 'show arp',
            why: 'Ask the router for its own MAC address on this network, to be sure which one is real.',
            explain:
              'The router’s line for 10.88.0.1 shows its real MAC, the one the victim learned first. The MAC in the forged replies is someone else’s.',
            accept: ['sh arp'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-scale',
        conceptId: 'w8-arp-spoofing',
        prompt: 'Why is a static ARP entry on each PC a poor fix for a 500-PC office?',
        answer: {
          type: 'choice',
          correct: 'manual',
          options: [
            {
              id: 'manual',
              text: 'Every PC needs manual upkeep, and a router swap breaks them all',
            },
            {
              id: 'insecure',
              text: 'Static entries can still be overwritten by forged replies',
              feedback: 'Your lab showed the opposite: a permanent entry held.',
            },
            {
              id: 'slow',
              text: 'Static entries make the network slower',
              feedback: 'Lookups are just as fast. The problem is managing them.',
            },
          ],
        },
        hints: [
          'What happens when the router is replaced?',
          'Who updates 500 machines?',
          'A switch sees every ARP reply. Where would a central check fit best?',
        ],
        explanation:
          'Static entries work but do not scale: each host needs one, and replacing the router breaks them all. Networks use Dynamic ARP Inspection on switches instead, which drops ARP replies that do not match known IP-to-MAC bindings.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Describe the attack, how you proved it in the Try it, and how a permanent ARP entry stops it.',
        rubric: [
          {
            idea: 'Forged ARP replies claimed the gateway’s IP with the attacker’s MAC',
            keywords: ['forged', 'reply', 'mac', 'gateway', 'spoof', 'poison'],
          },
          {
            idea: 'Evidence: pc1’s ARP entry did not match the router’s real MAC',
            keywords: ['ip neigh', 'show arp', 'tcpdump', 'different mac', 'two macs'],
          },
          {
            idea: 'A permanent entry cannot be overwritten (DAI on the switch at scale)',
            keywords: ['permanent', 'static', 'dai', 'arp inspection'],
          },
        ],
        modelAnswer:
          'The spoofer kept sending ARP replies nobody asked for, saying 10.88.0.1 was at its own MAC. The victim overwrote its cache, so its traffic for the gateway went to the spoofer. I proved it three ways: `ip neigh` showed the gateway’s MAC change after time passed, `tcpdump -e arp` showed the unasked replies from a different MAC, and `show arp` on the router showed the real MAC. A permanent entry with the real MAC cannot be overwritten by forged replies. In a large network, Dynamic ARP Inspection on the switches is the scalable fix.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-arp',
        conceptId: 'w8-arp-spoofing',
        title: 'Pin the real gateway',
        objective:
          'Find the router’s real hardware address and make pc1 keep using it, so that pc1 can reach its gateway while the attack goes on.',
        scenario: {
          seed: 81,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '192.168.8.10/24', gateway: '192.168.8.1' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '192.168.8.1/24' } },
            },
            { kind: 'host', id: 'mallory', ip: '192.168.8.66/24' },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'mallory:eth0', b: 'sw1:Fa0/5' },
          ],
          attacks: [
            {
              kind: 'arp-spoof',
              from: 'mallory',
              victim: 'pc1',
              impersonate: '192.168.8.1',
              startMs: 500,
              intervalMs: 1_000,
              count: 100,
            },
          ],
        },
        consoles: ['pc1', 'r1', 'sw1'],
        checks: [
          {
            type: 'arp-genuine',
            host: 'pc1',
            ip: '192.168.8.1',
            description: 'pc1 maps its gateway to the router’s real MAC address',
          },
          {
            type: 'reach',
            from: 'pc1',
            to: '192.168.8.1',
            description: 'pc1 can reach its gateway during the attack',
          },
        ],
        hints: [
          'Ping the gateway a few times from pc1 and watch its neighbour table and the ARP replies in a capture. Which MAC does pc1 end up using, and which device owns it?',
          'The router knows its own interface MAC: its ARP table lists it with no age. A permanent neighbour entry on pc1 cannot be replaced by forged replies.',
          'On pc1, add a neighbour entry for 192.168.8.1 with the router’s MAC (written with colons, xx:xx:xx:xx:xx:xx) on eth0, marked nud permanent.',
        ],
        solution: [
          {
            device: 'pc1',
            command: 'ip neigh add 192.168.8.1 lladdr f6:dc:3d:41:0b:2c dev eth0 nud permanent',
          },
        ],
        difficulty: 'medium',
        tags: ['arp', 'attack'],
        minutes: 15,
        story:
          'pc1 keeps losing its connection to the router. Its ARP cache shows the router’s MAC address changing. Someone on the network is pretending to be the router.',
        start:
          'First, compare two MAC addresses. On pc1, `ip neigh` shows which MAC it uses for its gateway, 192.168.8.1. On R1, `show arp` shows the router’s real MAC. Are they the same?',
        writeup:
          'An attacker was sending forged ARP replies claiming 192.168.8.1. The router’s real MAC can be read from the router itself (`show interfaces` or `show arp`), or from a capture taken before the poisoning. A permanent entry on pc1, `ip neigh add 192.168.8.1 lladdr (the real MAC) dev eth0 nud permanent`, can’t be overwritten by forged replies. Lesson: static ARP entries protect critical neighbours; at scale, Dynamic ARP Inspection on switches does the same job.',
      },
    ],
  },
  {
    id: 'w8-m3-rogue-dhcp',
    worldId: 'w8',
    title: 'The Second Server: Rogue DHCP',
    summary: 'New PCs get a gateway nobody configured. Find the rogue server and cut it off.',
    minutes: 25,
    goals: [
      'You will be able to name the four DHCP messages: Discover, Offer, Request, Ack.',
      'You will be able to recognise a lease that came from a rogue server.',
      'You will be able to find which switch port a device is plugged into.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-rogue-dhcp',
        conceptId: 'w8-dhcp-attacks',
        title: 'Rogue DHCP servers',
        cards: [
          {
            text: 'Why this matters: on your first day at a new office you ask "where is the exit?", and a stranger answers first, pointing at a door to his own room. A new computer asks the network "who can give me an address?", and the first answer wins, even if it comes from an attacker.',
          },
          {
            text: '**DHCP** gives a new device its address, gateway and DNS server in four messages: **D**iscover, **O**ffer, **R**equest, **A**ck.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc2', 'sw1', 'r1'],
              hops: [
                {
                  at: 0,
                  label: 'Discover (broadcast)',
                  text: 'pc2 has no address yet, so it broadcasts: is there a DHCP server out there?',
                },
                {
                  at: 2,
                  label: 'Offer',
                  text: 'R1 offers an address from its pool, plus a gateway and a DNS server.',
                },
                {
                  at: 0,
                  label: 'Request',
                  text: 'pc2 broadcasts that it accepts this offer.',
                },
                {
                  at: 2,
                  label: 'Ack',
                  text: 'R1 confirms. pc2 configures the address and starts using the gateway.',
                },
              ],
            },
          },
          {
            text: 'The client takes the **first Offer** that arrives and cannot tell the real server from any other host that answers. A **[[rogue DHCP server|rogue dhcp server]]** can name *itself* as gateway and DNS server, so every new client sends it their traffic.',
            widget: {
              kind: 'table',
              title: 'Two offers for pc2',
              columns: ['Field', 'Real offer (R1)', 'Rogue offer'],
              rows: [
                {
                  cells: ['Gateway', '192.168.8.1', '192.168.8.66'],
                  text: 'The rogue makes itself the way out of the network.',
                },
                {
                  cells: ['DNS server', 'the real one', '192.168.8.66'],
                  text: 'It answers every name lookup too, so it can send any website to a fake address.',
                },
                {
                  cells: ['Arrives', 'a few ms later', 'first'],
                  text: 'Speed wins: the client keeps the first offer it receives.',
                },
              ],
            },
          },
          {
            text: 'Plain DHCP has no way to prove who is legitimate.',
            check: {
              prompt: 'Two offers arrive. How does the client choose?',
              options: [
                {
                  id: 'auth',
                  text: 'It checks which server is authorised',
                  feedback: 'Plain DHCP carries no proof of who is legitimate.',
                },
                {
                  id: 'first',
                  text: 'It takes the first one',
                },
                {
                  id: 'lowest',
                  text: 'It picks the lower address',
                  feedback: 'The offered address plays no part; arrival order does.',
                },
              ],
              correct: 'first',
              why: 'Whoever answers fastest wins, which is exactly what a rogue server on the local LAN exploits.',
            },
          },
          {
            text: 'On a switch, `show mac address-table` tells you which **port** a MAC address lives on. Once you know the port, you know the desk socket, and in interface configuration mode a port can be switched off.',
          },
          {
            text: 'Enterprise switches have **[[DHCP snooping|dhcp snooping]]**: only trusted ports, the ones towards the real server, may send Offers. This simulator does not model it, so you will find and contain the rogue by hand.',
          },
          {
            text: 'Watch two servers race. `newpc` has no address yet. The real router R83 runs DHCP, and so does `rogue`, a laptop someone plugged in. Watch the four DHCP messages, and see whose offer arrives first.',
            widget: {
              kind: 'scenario',
              title: 'Two offers, one winner',
              scenario: {
                seed: 821,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw83',
                  },
                  {
                    kind: 'host',
                    id: 'newpc',
                  },
                  {
                    kind: 'router',
                    id: 'r83',
                    name: 'R83',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.83.0.1/24',
                      },
                    },
                    config: [
                      'ip dhcp excluded-address 10.83.0.1 10.83.0.99',
                      'ip dhcp pool OFFICE',
                      'network 10.83.0.0 255.255.255.0',
                      'default-router 10.83.0.1',
                      'exit',
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'rogue',
                    ip: '10.83.0.66/24',
                  },
                ],
                links: [
                  {
                    a: 'newpc:eth0',
                    b: 'sw83:Fa0/2',
                  },
                  {
                    a: 'r83:Gi0/0',
                    b: 'sw83:Fa0/8',
                    latencyMs: 5,
                  },
                  {
                    a: 'rogue:eth0',
                    b: 'sw83:Fa0/6',
                  },
                ],
                attacks: [
                  {
                    kind: 'rogue-dhcp',
                    from: 'rogue',
                    network: '10.83.0.64/27',
                    gateway: '10.83.0.66',
                    dns: '10.83.0.66',
                  },
                ],
              },
              beats: [
                {
                  device: 'newpc',
                  command: 'dhclient',
                  caption:
                    'newpc broadcasts a Discover. Both servers send an Offer, and the rogue’s arrives first. newpc requests it, and the rogue confirms with an Ack.',
                },
                {
                  device: 'newpc',
                  command: 'ip route',
                  caption:
                    'The new default gateway is 10.83.0.66: the rogue itself. From now on, everything newpc sends outside its network goes to the rogue.',
                },
                {
                  device: 'sw83',
                  command: 'show mac address-table',
                  caption:
                    'The switch knows on which port it saw each MAC address. The rogue’s MAC shows up on Fa0/6: that is the desk socket to check.',
                },
              ],
              watch: [
                {
                  device: 'sw83',
                  table: 'mac',
                },
              ],
            },
          },
          {
            text: 'Recap: **DHCP** gives a new computer its address, gateway and DNS server in four messages: Discover, Offer, Request, Ack. The client takes the first Offer and cannot tell who is legitimate. A **rogue DHCP server** names itself as gateway. You spot it in the lease (wrong gateway), find its MAC, and find its port in the switch MAC table.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-find-port',
        conceptId: 'w8-dhcp-attacks',
        title: 'Try it: track down a rogue server',
        objective:
          'Get a lease on newpc, notice the wrong gateway, and follow the clues to the switch port of the rogue server.',
        scenario: {
          seed: 822,
          devices: [
            {
              kind: 'switch',
              id: 'sw83',
            },
            {
              kind: 'host',
              id: 'newpc',
            },
            {
              kind: 'router',
              id: 'r83',
              name: 'R83',
              interfaces: {
                'Gi0/0': {
                  ip: '10.83.0.1/24',
                },
              },
              config: [
                'ip dhcp excluded-address 10.83.0.1 10.83.0.99',
                'ip dhcp pool OFFICE',
                'network 10.83.0.0 255.255.255.0',
                'default-router 10.83.0.1',
                'exit',
              ],
            },
            {
              kind: 'host',
              id: 'rogue',
              ip: '10.83.0.66/24',
            },
          ],
          links: [
            {
              a: 'newpc:eth0',
              b: 'sw83:Fa0/2',
            },
            {
              a: 'r83:Gi0/0',
              b: 'sw83:Fa0/8',
              latencyMs: 5,
            },
            {
              a: 'rogue:eth0',
              b: 'sw83:Fa0/6',
            },
          ],
          attacks: [
            {
              kind: 'rogue-dhcp',
              from: 'rogue',
              network: '10.83.0.64/27',
              gateway: '10.83.0.66',
              dns: '10.83.0.66',
            },
          ],
        },
        consoles: ['newpc', 'sw83'],
        tasks: [
          {
            device: 'newpc',
            command: 'dhclient',
            why: 'newpc needs an address. Ask the network for one with DHCP.',
            explain:
              'newpc got an address in 10.83.0.64/27. The real office network is 10.83.0.0/24, so this already looks wrong.',
          },
          {
            device: 'newpc',
            command: 'ip route',
            why: 'Which gateway did the lease give us?',
            explain:
              '`default via 10.83.0.66`. The real router is 10.83.0.1, so the lease came from somebody else.',
            accept: ['ip r', 'ip route show'],
          },
          {
            device: 'newpc',
            command: 'ping -c 1 10.83.0.66',
            why: 'Talk to that address once, so newpc learns its MAC address with ARP.',
            explain: '`1 received`: something answers at 10.83.0.66.',
          },
          {
            device: 'newpc',
            command: 'ip neigh',
            why: 'Read the MAC address of 10.83.0.66.',
            explain:
              'The line for 10.83.0.66 shows its MAC. Write it down: it identifies the rogue machine.',
            accept: ['ip n', 'arp -n', 'ip neigh show'],
          },
          {
            device: 'sw83',
            command: 'show mac address-table',
            why: 'Ask the switch where that MAC address is plugged in.',
            explain:
              'Find the same MAC in the list: it is on port Fa0/6. That is the desk socket with the rogue server, and the port you would switch off.',
            accept: ['sh mac address-table', 'show mac add', 'sh mac add'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-prefix',
        conceptId: 'w8-dhcp-attacks',
        prompt:
          'The rogue lease was 192.168.8.65/27 with gateway 192.168.8.66, while the real LAN is 192.168.8.0/24. Why could pc2 not even reach R1 at 192.168.8.1 with that lease?',
        answer: {
          type: 'choice',
          correct: 'off-subnet',
          options: [
            {
              id: 'off-subnet',
              text: 'With a /27, 192.168.8.1 is outside pc2’s subnet, so it goes to the rogue gateway',
            },
            {
              id: 'blocked',
              text: 'R1 blocks hosts with rogue leases',
              feedback: 'R1 does not know anything about pc2’s lease.',
            },
            {
              id: 'arp',
              text: 'ARP does not work on a /27',
              feedback: 'ARP works on any subnet size. Check which subnet .1 falls into.',
            },
          ],
        },
        hints: [
          'Which addresses does 192.168.8.64/27 cover?',
          'Is .1 inside that range?',
          'Where does a host send packets for addresses outside its own subnet?',
        ],
        explanation:
          '192.168.8.64/27 covers .64 to .95. To pc2, 192.168.8.1 is “remote”, so it hands the packet to its gateway — the rogue at .66. A wrong mask or gateway is enough to put an attacker in the path.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain how a rogue DHCP server works, how you found one in the Try it, and how you would contain it.',
        rubric: [
          {
            idea: 'Clients accept the first DHCP offer; the rogue named itself gateway and DNS',
            keywords: ['first offer', 'gateway', 'dns', 'rogue', '192.168.8.66'],
          },
          {
            idea: 'The MAC table mapped the rogue to a switch port',
            keywords: ['mac address-table', 'mac table', 'port', 'fa0/5'],
          },
          {
            idea: 'The port was disabled and the client renewed its lease',
            keywords: ['shutdown', 'disable', 'release', 'renew', 'new lease'],
          },
          {
            idea: 'DHCP snooping prevents this on real switches',
            keywords: ['snooping', 'trusted port'],
          },
        ],
        modelAnswer:
          'The rogue host ran its own DHCP server and answered faster than the router, so the new PC took a lease naming 10.83.0.66 as gateway and DNS server (`ip route` showed `default via 10.83.0.66`). The gateway address pointed at the rogue; `ip neigh` gave its MAC, and the switch MAC table showed that MAC on port Fa0/6. To contain it, I would shut that port down and renew the PC’s lease, which would then come from the real router. On real switches, DHCP snooping only accepts offers from the router’s trusted port.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-rogue',
        conceptId: 'w8-dhcp-attacks',
        title: 'Find it, cut it off, renew',
        objective:
          'Make pc2 hold a lease from the legitimate server R1 (192.168.8.1), with R1 as its default gateway.',
        scenario: {
          seed: 83,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc2' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '192.168.8.1/24' } },
              config: [
                'ip dhcp excluded-address 192.168.8.1 192.168.8.99',
                'ip dhcp pool LAN',
                'network 192.168.8.0 255.255.255.0',
                'default-router 192.168.8.1',
                'exit',
              ],
            },
            { kind: 'host', id: 'mallory', ip: '192.168.8.66/24' },
          ],
          links: [
            { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8', latencyMs: 5 },
            { a: 'mallory:eth0', b: 'sw1:Fa0/5' },
          ],
          attacks: [
            {
              kind: 'rogue-dhcp',
              from: 'mallory',
              network: '192.168.8.64/27',
              gateway: '192.168.8.66',
              dns: '192.168.8.66',
            },
          ],
        },
        consoles: ['pc2', 'sw1', 'r1'],
        checks: [
          {
            type: 'dhcp-server',
            host: 'pc2',
            server: '192.168.8.1',
            description: 'pc2’s lease comes from the legitimate DHCP server',
          },
          {
            type: 'host-gateway',
            host: 'pc2',
            gateway: '192.168.8.1',
            description: 'pc2 uses R1 as its default gateway',
          },
          {
            type: 'reach',
            from: 'pc2',
            to: '192.168.8.1',
            description: 'pc2 can reach R1',
          },
        ],
        hints: [
          'Get pc2 an address and read the output carefully: which server answered, and which gateway did it give you?',
          'The rogue server’s address tells you which host it is. Its MAC address, and the switch’s MAC table, tell you which switch port it is plugged into.',
          'Disable that switch port in interface configuration mode, release pc2’s bad lease if it has one, and request a new one.',
        ],
        solution: [
          { device: 'sw1', command: 'conf t' },
          { device: 'sw1', command: 'interface Fa0/5' },
          { device: 'sw1', command: 'shutdown' },
          { device: 'pc2', command: 'dhclient' },
        ],
        difficulty: 'easy',
        tags: ['dhcp', 'attack', 'switching'],
        minutes: 10,
        story:
          'pc2 got an address from a DHCP server that nobody in the company runs, and now nothing works. The real DHCP server is R1, at 192.168.8.1.',
        start:
          'First, on pc2 run `dhclient` and then `ip route`. Which gateway was it given? The real router is R1, at 192.168.8.1.',
        writeup:
          'A rogue DHCP server answered pc2. A capture of a lease attempt shows the rogue’s offer and its MAC, and the switch MAC table maps that MAC to Fa0/5. Shutting Fa0/5 and renewing the lease gets pc2 a lease from R1 with the right gateway. Lesson: find the device by MAC, cut it off at its port, then repair the victims.',
      },
    ],
  },
  {
    id: 'w8-m4-more-attacks',
    worldId: 'w8',
    title: 'Poisoned Names and Other Tricks',
    summary: 'DNS poisoning, VLAN hopping, SYN floods, DNS tunnelling and lateral movement.',
    minutes: 20,
    goals: [
      'You will be able to recognise five common attacks and the trust mistake behind each.',
      'You will be able to explain how a forged DNS answer wins the race.',
      'You will be able to match each attack to a defense.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-more-attacks',
        conceptId: 'w8-dns-and-beyond',
        title: 'Same mistakes, new disguises',
        cards: [
          {
            text: 'Why this matters: most attacks are old tricks in new clothes. Almost every one abuses something that **trusts too much** (it believes the first answer it hears) or a network that is **too flat** (everyone can reach everyone). If you know the trick, you can guess the defense.',
          },
          {
            text: 'Most network attacks abuse a protocol that **trusts too much** or a network that is **too flat**. Build the list one attack at a time.',
            widget: {
              kind: 'table',
              title: 'Five attacks to recognise',
              columns: ['Attack', 'Abuses', 'Defense'],
              rows: [
                {
                  cells: [
                    'DNS poisoning',
                    'DNS accepts the first matching answer',
                    'DNSSEC, encrypted DNS',
                  ],
                  text: 'The attacker answers a query before the real server does and sends the victim to a fake address.',
                },
                {
                  cells: [
                    'VLAN hopping',
                    'The native VLAN on a trunk',
                    'Unused native VLAN, no automatic trunking on access ports',
                  ],
                  text: 'Frames on the native VLAN cross a trunk untagged, so a crafted frame can land in another VLAN.',
                },
                {
                  cells: [
                    'SYN flood',
                    'The table of half-open connections',
                    'SYN cookies, rate limits',
                  ],
                  text: 'Thousands of SYNs that never finish the handshake fill the server’s table.',
                },
                {
                  cells: [
                    'DNS tunnelling',
                    'DNS is allowed almost everywhere',
                    'Watch for long, odd, frequent queries',
                  ],
                  text: 'Data hidden inside query names leaks out through the DNS server.',
                },
                {
                  cells: [
                    'Lateral movement',
                    'Flat networks, shared passwords',
                    'Segmentation, unique credentials',
                  ],
                  text: 'The attacker spreads from one compromised host to the next.',
                },
              ],
            },
          },
          {
            text: 'DNS poisoning on a LAN is a race: the first believable answer wins.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc1', 'attacker', 'dns server'],
              hops: [
                {
                  at: 0,
                  label: 'Query',
                  text: 'pc1 asks: what is the address of bank.example?',
                },
                {
                  at: 1,
                  label: 'Forged answer',
                  text: 'An attacker on the same LAN sees the query and replies first, with its own address.',
                },
                {
                  at: 0,
                  label: 'Accepted',
                  text: 'pc1 takes the first answer that matches its query and connects to the attacker.',
                },
                {
                  at: 2,
                  label: 'Too late',
                  text: 'The real answer arrives and is ignored.',
                },
              ],
            },
          },
          {
            text: 'Authentication is the cure for answers you cannot trust.',
            check: {
              prompt: 'Which defense lets a resolver verify that a DNS answer is genuine?',
              options: [
                {
                  id: 'dnssec',
                  text: 'DNSSEC',
                },
                {
                  id: 'cache',
                  text: 'A bigger DNS cache',
                  feedback:
                    'Caching changes speed, not trust: a cached forgery is still a forgery.',
                },
                {
                  id: 'portsec',
                  text: 'Port security',
                  feedback:
                    'Port security limits MACs on switch ports; it knows nothing about DNS answers.',
                },
              ],
              correct: 'dnssec',
              why: 'DNSSEC signs DNS records, so a validating resolver can reject answers the zone’s owner did not sign.',
            },
          },
          {
            text: 'A **[[SYN flood|syn flood]]** sends connection requests and never finishes the handshake. Each half-open connection holds a slot until it times out; when the table is full, real users cannot connect.',
          },
          {
            text: 'Once one host is compromised, the attacker looks for the next.',
            check: {
              prompt:
                'An attacker controls one office PC. What makes **[[lateral movement]]** to the file server hardest?',
              options: [
                {
                  id: 'seg',
                  text: 'Segmentation with ACLs between zones',
                },
                {
                  id: 'speed',
                  text: 'A faster switch',
                  feedback: 'Speed does not decide who may talk to whom.',
                },
                {
                  id: 'ids',
                  text: 'An IDS rule on its own',
                  feedback: 'An IDS can notice the attempt, but it does not stop it.',
                },
              ],
              correct: 'seg',
              why: 'If the PC’s zone may not reach the file server at all, the stolen foothold leads nowhere.',
            },
          },
          {
            text: 'You already know the defenses: **authenticate** what you can (DNSSEC, encrypted DNS), **separate** what you cannot (VLANs plus ACLs), and **watch** for the patterns an IDS can see.',
          },
          {
            text: 'Watch a forged DNS answer win. `client` asks its DNS server `dns1` for the address of `bank.example`. The `spoofer` on the same network sees the question and answers too. The real answer is `10.84.0.80`. Watch which answer the client keeps.',
            widget: {
              kind: 'scenario',
              title: 'The race for an answer',
              scenario: {
                seed: 841,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw84',
                  },
                  {
                    kind: 'host',
                    id: 'client',
                    ip: '10.84.0.10/24',
                    dns: '10.84.0.53',
                  },
                  {
                    kind: 'host',
                    id: 'dns1',
                    ip: '10.84.0.53/24',
                    services: [
                      {
                        kind: 'dns',
                        records: {
                          'bank.example': '10.84.0.80',
                        },
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'spoofer',
                    ip: '10.84.0.66/24',
                  },
                ],
                links: [
                  {
                    a: 'client:eth0',
                    b: 'sw84:Fa0/1',
                  },
                  {
                    a: 'dns1:eth0',
                    b: 'sw84:Fa0/2',
                  },
                  {
                    a: 'spoofer:eth0',
                    b: 'sw84:Fa0/5',
                  },
                ],
                attacks: [
                  {
                    kind: 'dns-spoof',
                    from: 'spoofer',
                    name: 'bank.example',
                    answer: '10.84.0.66',
                  },
                ],
              },
              beats: [
                {
                  device: 'client',
                  command: 'nslookup bank.example',
                  caption:
                    'The question goes out. The spoofer answers first, claiming the address is 10.84.0.66, its own. The client accepts the first answer that matches its question.',
                },
                {
                  device: 'client',
                  command: 'tcpdump -e udp port 53',
                  caption:
                    'The capture shows one question and two answers that both claim to come from 10.84.0.53. With `-e` you see the MAC addresses: the first answer came from a different network card.',
                },
              ],
            },
            check: {
              prompt: 'The client got two answers for bank.example. Which one did it use?',
              options: [
                {
                  id: 'first',
                  text: 'The first one that arrived',
                },
                {
                  id: 'real',
                  text: 'The one from the real server',
                  feedback: 'Plain DNS has no way to check who really sent an answer.',
                },
                {
                  id: 'both',
                  text: 'Both, one after the other',
                  feedback: 'One question gets one answer; later answers are ignored.',
                },
              ],
              correct: 'first',
              why: 'Plain DNS keeps the first answer that matches its question. That is why DNSSEC (signed answers) or encrypted DNS is needed to trust the answer.',
            },
          },
          {
            text: 'Recap: **DNS poisoning** wins a race with a forged answer; the fix is to check answers (DNSSEC) or encrypt DNS. **VLAN hopping** abuses the untagged native VLAN on a trunk. A **SYN flood** fills a server’s table of half-open connections. **DNS tunnelling** hides data in queries. **Lateral movement** spreads through flat networks. Authenticate, separate, and watch.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-dns',
        conceptId: 'w8-dns-and-beyond',
        title: 'Try it: read a poisoned lookup',
        objective:
          'Look up a name, see the wrong answer, and use the capture to prove that a second machine answered.',
        scenario: {
          seed: 842,
          devices: [
            {
              kind: 'switch',
              id: 'sw84',
            },
            {
              kind: 'host',
              id: 'client',
              ip: '10.84.0.10/24',
              dns: '10.84.0.53',
            },
            {
              kind: 'host',
              id: 'dns1',
              ip: '10.84.0.53/24',
              services: [
                {
                  kind: 'dns',
                  records: {
                    'bank.example': '10.84.0.80',
                  },
                },
              ],
            },
            {
              kind: 'host',
              id: 'spoofer',
              ip: '10.84.0.66/24',
            },
          ],
          links: [
            {
              a: 'client:eth0',
              b: 'sw84:Fa0/1',
            },
            {
              a: 'dns1:eth0',
              b: 'sw84:Fa0/2',
            },
            {
              a: 'spoofer:eth0',
              b: 'sw84:Fa0/5',
            },
          ],
          attacks: [
            {
              kind: 'dns-spoof',
              from: 'spoofer',
              name: 'bank.example',
              answer: '10.84.0.66',
            },
          ],
        },
        consoles: ['client', 'dns1'],
        tasks: [
          {
            device: 'client',
            command: 'nslookup bank.example',
            why: 'Ask for the address of bank.example, like a browser would.',
            explain:
              'The answer is 10.84.0.66. The DNS server’s record says 10.84.0.80, so something is wrong.',
          },
          {
            device: 'client',
            command: 'tcpdump -e udp port 53',
            why: 'Look at the DNS traffic. `-e` adds MAC addresses, `udp port 53` keeps only DNS.',
            explain:
              'One query and two responses, both "from" 10.84.0.53. Compare the source MAC of the two responses: they are different machines. The first one, the winner, is the forgery.',
          },
          {
            device: 'client',
            command: 'ip neigh',
            why: 'Which MAC address really belongs to the DNS server 10.84.0.53?',
            explain:
              'The entry for 10.84.0.53 shows the real server’s MAC. It matches the second (ignored) response, not the first.',
            accept: ['ip n', 'arp -n', 'ip neigh show'],
          },
        ],
      },
      {
        kind: 'worked-example',
        id: 'worked-dns',
        conceptId: 'w8-dns-and-beyond',
        title: 'Reading a poisoned lookup',
        problem:
          'pc1 (192.168.8.10) asks its DNS server 192.168.8.53 for bank.example. tcpdump shows one query and two responses.',
        lines: [
          { kind: 'shown', text: '192.168.8.10.40000 > 192.168.8.53.53: DNS query A bank.example' },
          {
            kind: 'shown',
            text: '192.168.8.53.53 > 192.168.8.10.40000: DNS response A 192.168.8.66',
            why: 'The source IP says “DNS server”, but anyone can write any source IP.',
          },
          {
            kind: 'shown',
            text: '192.168.8.53.53 > 192.168.8.10.40000: DNS response A 192.168.8.80',
          },
          {
            kind: 'blank',
            prompt: 'Which address will pc1 connect to for bank.example?',
            answer: {
              type: 'text',
              accept: ['192.168.8.66', '.66', '66'],
              placeholder: 'IP address',
            },
          },
          {
            kind: 'blank',
            prompt:
              'Which tcpdump option shows the Ethernet (MAC) addresses, so you can see that the first response came from a different card?',
            answer: { type: 'text', accept: ['-e'], placeholder: 'option' },
          },
        ],
        hints: [
          'A DNS client keeps the first matching answer.',
          'Two answers to one question is already suspicious.',
          'The IP header can be forged; compare the link-layer source of the two responses.',
        ],
      },
      {
        kind: 'question',
        id: 'q-vlan-hop',
        conceptId: 'w8-dns-and-beyond',
        prompt: 'Which switch setting makes double-tagging VLAN hopping possible?',
        answer: {
          type: 'choice',
          correct: 'native',
          options: [
            { id: 'native', text: 'The attacker’s access VLAN is also the trunk’s native VLAN' },
            {
              id: 'stp',
              text: 'Spanning tree is turned on',
              feedback: 'STP prevents loops; it has nothing to do with VLAN tags.',
            },
            {
              id: 'portsec',
              text: 'Port security is enabled',
              feedback: 'Port security limits MACs. Think about untagged frames on a trunk.',
            },
          ],
        },
        hints: [
          'The first switch strips one tag before sending on the trunk.',
          'Which VLAN travels untagged on a trunk?',
          'The defense is a native VLAN that no user port belongs to.',
        ],
        explanation:
          'If the attacker’s VLAN is the trunk’s native VLAN, the first switch removes the outer tag and sends the frame untagged; the next switch reads the inner tag and delivers the frame into the victim VLAN. Use an unused native VLAN, or tag it too.',
      },
      {
        kind: 'question',
        id: 'q-syn-flood',
        conceptId: 'w8-dns-and-beyond',
        prompt: 'What does a SYN flood exhaust on the target server?',
        answer: {
          type: 'choice',
          correct: 'backlog',
          options: [
            { id: 'backlog', text: 'Its table of half-open connections waiting for the final ACK' },
            {
              id: 'disk',
              text: 'Its disk space',
              feedback: 'A SYN carries no data to store.',
            },
            {
              id: 'arp',
              text: 'Its ARP cache',
              feedback: 'The attack happens at the transport layer.',
            },
          ],
        },
        hints: [
          'The attacker sends the first step of the handshake and never the last.',
          'The server must remember each SYN it answered.',
          'SYN cookies let the server avoid keeping that state.',
        ],
        explanation:
          'Each SYN makes the server answer with SYN-ACK and remember a half-open connection. If the final ACK never comes, the table fills up and real clients are refused. SYN cookies and rate limits are the classic defenses.',
      },
      {
        kind: 'question',
        id: 'q-tunnel',
        conceptId: 'w8-dns-and-beyond',
        prompt:
          'A workstation sends thousands of queries like 4f2a9c81e7.x.example-cdn.net, each with a different long random label. What is the most likely explanation?',
        answer: {
          type: 'choice',
          correct: 'tunnel',
          options: [
            { id: 'tunnel', text: 'DNS tunnelling: data is being smuggled out inside the names' },
            {
              id: 'cdn',
              text: 'Normal CDN traffic',
              feedback: 'CDN names repeat; they do not change randomly on every query.',
            },
            {
              id: 'cache',
              text: 'A broken DNS cache',
              feedback: 'A cache problem would repeat the same names, not invent new ones.',
            },
          ],
        },
        hints: [
          'Who chooses those labels?',
          'Each unique name has to travel to the domain’s own servers.',
          'DNS is often allowed out when everything else is blocked.',
        ],
        explanation:
          'Encoding data in random subdomains forces every query to reach the attacker’s authoritative server, so DNS becomes a covert channel. Long random labels and high query volume to one domain are what detection looks for.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Pick two of the attacks in this mission and, for each, name the trust or design mistake it abuses and one defense.',
        rubric: [
          {
            idea: 'DNS poisoning abuses unauthenticated answers; DNSSEC or encrypted DNS',
            keywords: ['dnssec', 'first answer', 'forged', 'doh', 'dot', 'encrypted dns'],
          },
          {
            idea: 'VLAN hopping abuses the native VLAN; use an unused native VLAN',
            keywords: ['native vlan', 'double tag', 'trunk'],
          },
          {
            idea: 'SYN floods fill half-open state; SYN cookies or rate limiting',
            keywords: ['syn cookie', 'half-open', 'backlog', 'rate limit'],
          },
          {
            idea: 'Tunnelling and lateral movement are contained by monitoring and segmentation',
            keywords: ['segment', 'acl', 'ids', 'monitor', 'tunnel', 'lateral'],
          },
        ],
        modelAnswer:
          'DNS poisoning works because a plain DNS client accepts the first answer with the right ID; DNSSEC or encrypted DNS fixes that. A SYN flood exploits the server keeping state for every half-open handshake; SYN cookies remove that state. Lateral movement relies on a flat network, so VLANs with ACLs between them and an IDS watching the boundaries limit how far an intruder can go.',
      },
    ],
  },
  {
    id: 'w8-m5-boss-dhcp-takeover',
    worldId: 'w8',
    title: 'Boss: The DHCP Takeover',
    summary: 'The pool is drained, a rogue answers instead, and new PCs go nowhere. Take it back.',
    minutes: 35,
    goals: [
      'You will be able to link each piece of evidence to one step of a two-step attack.',
      'You will be able to explain how to contain an attacker on a switch port.',
      'You will be able to restore DHCP service and check the result.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-takeover',
        conceptId: 'w8-dhcp-attacks',
        title: 'Two attacks, one plan',
        cards: [
          {
            text: 'Why this matters: a clever thief first cuts a shop’s phone line, then calls the customers pretending to be the shop. Each step alone looks small; together they are a takeover. In this mission two attacks you already know work together, and you learn to see both.',
          },
          {
            text: 'Monday morning: the new PC `pc2` gets an address, but nothing works. The helpdesk says R1’s DHCP pool for new devices, only a handful of addresses, was full before anyone arrived.',
          },
          {
            text: 'Suspect a **two-step attack**: first drain the real server’s pool, then answer new clients with a rogue server.',
            widget: {
              kind: 'packet-walk',
              nodes: ['mallory', 'sw1', 'r1', 'pc2'],
              hops: [
                {
                  at: 0,
                  label: 'Step 1: starvation',
                  text: 'Discovers from invented MACs drain R1’s small pool.',
                },
                {
                  at: 2,
                  label: 'Pool empty',
                  text: 'R1 has nothing left to offer.',
                },
                {
                  at: 3,
                  label: 'pc2 asks',
                  text: 'pc2 broadcasts a Discover.',
                },
                {
                  at: 0,
                  label: 'Step 2: rogue offer',
                  text: 'Only mallory answers, naming itself as gateway. pc2 gets an address, but its traffic goes to mallory.',
                },
              ],
            },
          },
          {
            text: 'Why bother with step 1?',
            check: {
              prompt: 'Why does the attacker drain the pool before starting the rogue server?',
              options: [
                {
                  id: 'race',
                  text: 'While R1 still has addresses, its offers compete with the rogue’s',
                },
                {
                  id: 'rule',
                  text: 'Rogue servers only work on networks with no other DHCP server',
                  feedback:
                    'A rogue works anywhere it answers first; starvation just removes the competition.',
                },
              ],
              correct: 'race',
              why: 'With R1 silent, the rogue no longer has to win a race: it is the only server answering.',
            },
          },
          {
            text: 'Each piece of evidence points to one of the two steps.',
            widget: {
              kind: 'table',
              title: 'Where to look',
              columns: ['Evidence', 'Points to'],
              rows: [
                {
                  cells: ['Many MACs on one switch port', 'Starvation from that port'],
                  text: '`show mac address-table` on sw1: one port with dozens of MACs is the source.',
                },
                {
                  cells: ['Leases for MACs nobody owns', 'Starvation'],
                  text: '`show ip dhcp binding` on R1 shows who took the addresses.',
                },
                {
                  cells: ['pc2’s gateway is 192.168.8.66', 'Rogue DHCP server'],
                  text: 'The real gateway is 192.168.8.1, so that lease came from a rogue.',
                },
              ],
            },
          },
          {
            text: 'Your plan: **find** both steps in the evidence, **contain** the attacker, **restore** the pool, and make sure the switch would stop the flood next time. **Port security** limits how many MACs a port may use; a violation shuts the port down (err-disabled), and `show port-security interface <port>` shows its state.',
          },
          {
            text: 'Watch the takeover in two steps. The `intruder` first asks the router R85 for leases from invented MACs, until the small pool is empty. Then it starts its own DHCP server. Watch what the `client` gets when it finally asks for an address.',
            widget: {
              kind: 'scenario',
              title: 'Drain, then impersonate',
              scenario: {
                seed: 851,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw85',
                  },
                  {
                    kind: 'host',
                    id: 'client',
                  },
                  {
                    kind: 'router',
                    id: 'r85',
                    name: 'R85',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.85.0.1/24',
                      },
                    },
                    config: [
                      'ip dhcp excluded-address 10.85.0.1 10.85.0.250',
                      'ip dhcp pool OFFICE',
                      'network 10.85.0.0 255.255.255.0',
                      'default-router 10.85.0.1',
                      'exit',
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'intruder',
                    ip: '10.85.0.66/24',
                  },
                ],
                links: [
                  {
                    a: 'client:eth0',
                    b: 'sw85:Fa0/2',
                  },
                  {
                    a: 'r85:Gi0/0',
                    b: 'sw85:Fa0/8',
                  },
                  {
                    a: 'intruder:eth0',
                    b: 'sw85:Fa0/7',
                  },
                ],
                attacks: [
                  {
                    kind: 'dhcp-starvation',
                    from: 'intruder',
                    count: 6,
                    startMs: 0,
                    delayMs: 20,
                  },
                  {
                    kind: 'rogue-dhcp',
                    from: 'intruder',
                    network: '10.85.0.64/27',
                    gateway: '10.85.0.66',
                    dns: '10.85.0.66',
                    startMs: 1000,
                  },
                ],
              },
              beats: [
                {
                  device: 'client',
                  command: 'sleep 2',
                  caption:
                    'Step 1: the intruder sends DHCP requests from invented MACs. R85 hands out addresses until its small pool is empty. Then, at about one second, the intruder’s own DHCP server starts.',
                },
                {
                  device: 'r85',
                  command: 'show ip dhcp binding',
                  caption:
                    'Every lease belongs to a MAC address nobody in the office owns. The real server has nothing left to offer.',
                },
                {
                  device: 'client',
                  command: 'dhclient',
                  caption:
                    'Step 2: the client asks for an address. Only the intruder answers, so the client takes its offer.',
                },
                {
                  device: 'client',
                  command: 'ip route',
                  caption:
                    'The client’s gateway is now 10.85.0.66, the intruder. The takeover is complete.',
                },
              ],
              watch: [
                {
                  device: 'sw85',
                  table: 'mac',
                },
              ],
            },
          },
          {
            text: 'Recap: a **two-step attack** first removes the competition (DHCP starvation empties the pool), then answers in its place (a rogue DHCP server). Evidence: many unknown MACs in the lease list, and a client whose gateway is not the real router. Respond in order: find, contain (disable the port), recover (clear the leases, renew), prevent (port security).',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-takeover',
        conceptId: 'w8-dhcp-attacks',
        title: 'Try it: collect the evidence and recover',
        objective:
          'Gather the evidence for both steps of the attack, then free the router’s address pool.',
        scenario: {
          seed: 852,
          devices: [
            {
              kind: 'switch',
              id: 'sw85',
            },
            {
              kind: 'host',
              id: 'client',
            },
            {
              kind: 'router',
              id: 'r85',
              name: 'R85',
              interfaces: {
                'Gi0/0': {
                  ip: '10.85.0.1/24',
                },
              },
              config: [
                'ip dhcp excluded-address 10.85.0.1 10.85.0.250',
                'ip dhcp pool OFFICE',
                'network 10.85.0.0 255.255.255.0',
                'default-router 10.85.0.1',
                'exit',
              ],
            },
            {
              kind: 'host',
              id: 'intruder',
              ip: '10.85.0.66/24',
            },
          ],
          links: [
            {
              a: 'client:eth0',
              b: 'sw85:Fa0/2',
            },
            {
              a: 'r85:Gi0/0',
              b: 'sw85:Fa0/8',
            },
            {
              a: 'intruder:eth0',
              b: 'sw85:Fa0/7',
            },
          ],
          attacks: [
            {
              kind: 'dhcp-starvation',
              from: 'intruder',
              count: 6,
              startMs: 0,
              delayMs: 20,
            },
            {
              kind: 'rogue-dhcp',
              from: 'intruder',
              network: '10.85.0.64/27',
              gateway: '10.85.0.66',
              dns: '10.85.0.66',
              startMs: 1000,
            },
          ],
        },
        consoles: ['r85', 'sw85', 'client'],
        tasks: [
          {
            device: 'client',
            command: 'sleep 2',
            why: 'Let time pass, so both steps of the attack can happen.',
            explain: 'The attack runs in the background while you wait.',
          },
          {
            device: 'r85',
            command: 'show ip dhcp binding',
            why: 'Evidence for step 1: who holds the router’s leases?',
            explain:
              'Several leases, all for MAC addresses nobody in the office owns. The pool is empty.',
            accept: ['sh ip dhcp binding'],
          },
          {
            device: 'sw85',
            command: 'show mac address-table',
            why: 'Where do all those MAC addresses come from?',
            explain:
              'Port Fa0/7 has many MAC addresses. A desk socket normally has one: this is the intruder’s port.',
            accept: ['sh mac address-table', 'show mac add', 'sh mac add'],
          },
          {
            device: 'client',
            command: 'dhclient',
            why: 'Evidence for step 2: what does a client get now?',
            explain:
              'The client gets an address in 10.85.0.64/27 with gateway 10.85.0.66. That lease came from the rogue server, not from R85.',
          },
          {
            device: 'r85',
            command: 'clear ip dhcp binding *',
            why: 'Recovery: give the fake leases back to the pool. In a real incident, you would disable Fa0/7 first so the intruder cannot take them again.',
            explain:
              'The lease list is empty and the pool is free. After containment, a client that renews gets its address from R85 again.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-order',
        missionOnly: true,
        conceptId: 'w8-dhcp-attacks',
        prompt:
          'After containing the attacker you request a new lease for pc2, but get no offer at all. What did you forget?',
        answer: {
          type: 'choice',
          correct: 'bindings',
          options: [
            { id: 'bindings', text: 'R1’s pool is still full of leases held by fake MACs' },
            {
              id: 'gateway',
              text: 'pc2 still has the rogue gateway',
              feedback: 'A gateway setting does not stop a broadcast Discover from being answered.',
            },
            {
              id: 'portsec',
              text: 'Port security blocks DHCP',
              feedback: 'Port security limits MAC addresses, not protocols.',
            },
          ],
        },
        hints: [
          'Containing the attacker stops new damage. Does it undo old damage?',
          'Look at R1’s list of leases.',
          'Who still “owns” those addresses?',
        ],
        explanation:
          'Shutting the port stops the attack but leaves R1’s pool full of leases for fake MACs, so R1 has nothing to offer. Clearing the bindings returns the addresses to the pool.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Write a short incident note for a two-step DHCP takeover like the one in the Try it: the two steps, the evidence for each, the containment, the recovery, and the prevention.',
        rubric: [
          {
            idea: 'Starvation: fake MACs leased the whole pool',
            keywords: ['starvation', 'fake mac', 'pool', 'binding', 'exhaust'],
          },
          {
            idea: 'Rogue DHCP: the attacker answered as gateway and DNS',
            keywords: ['rogue', '192.168.8.66', 'gateway', 'dns'],
          },
          {
            idea: 'Containment and recovery: disable the port, clear bindings, renew the lease',
            keywords: ['shutdown', 'disable', 'clear', 'renew', 'release'],
          },
          {
            idea: 'Prevention: port security (and DHCP snooping on real switches)',
            keywords: ['port security', 'port-security', 'maximum', 'snooping'],
          },
        ],
        modelAnswer:
          'Step one: the intruder requested leases from many fake MACs until the router’s small pool was empty (`show ip dhcp binding` listed only MACs nobody owns). Step two: the intruder’s rogue server answered the client with itself as gateway and DNS (`ip route` showed `default via 10.85.0.66`). The switch MAC table put the intruder on Fa0/7. Containment: disable that port. Recovery: `clear ip dhcp binding *` so the pool is free again, then renew the client’s lease from the real router. Prevention: port security with one MAC per access port would have err-disabled the port at the second fake MAC; DHCP snooping would also block the rogue offers.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-boss',
        conceptId: 'w8-dhcp-attacks',
        title: 'Take back DHCP',
        objective:
          'pc2 must hold a lease from R1 (192.168.8.1) with R1 as gateway, and the access ports for pc2 (Fa0/2) and the attacker (Fa0/5) must each allow at most one MAC address.',
        scenario: {
          seed: 85,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc2' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '192.168.8.1/24' } },
              config: [
                'ip dhcp excluded-address 192.168.8.1 192.168.8.250',
                'ip dhcp pool LAN',
                'network 192.168.8.0 255.255.255.0',
                'default-router 192.168.8.1',
                'exit',
              ],
            },
            { kind: 'host', id: 'mallory', ip: '192.168.8.66/24' },
          ],
          links: [
            { a: 'pc2:eth0', b: 'sw1:Fa0/2', latencyMs: 40 },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'mallory:eth0', b: 'sw1:Fa0/5' },
          ],
          attacks: [
            { kind: 'dhcp-starvation', from: 'mallory', count: 20, startMs: 0, delayMs: 2 },
            {
              kind: 'rogue-dhcp',
              from: 'mallory',
              network: '192.168.8.64/27',
              gateway: '192.168.8.66',
              dns: '192.168.8.66',
              startMs: 1_500,
            },
          ],
        },
        consoles: ['pc2', 'sw1', 'r1'],
        checks: [
          {
            type: 'dhcp-server',
            host: 'pc2',
            server: '192.168.8.1',
            description: 'pc2’s lease comes from R1',
          },
          {
            type: 'host-gateway',
            host: 'pc2',
            gateway: '192.168.8.1',
            description: 'pc2 uses R1 as its default gateway',
          },
          {
            type: 'reach',
            from: 'pc2',
            to: '192.168.8.1',
            description: 'pc2 can reach R1',
          },
          {
            type: 'port-security',
            switchId: 'sw1',
            port: 'Fa0/5',
            maximum: 1,
            description: 'Fa0/5 allows at most one MAC address',
          },
          {
            type: 'port-security',
            switchId: 'sw1',
            port: 'Fa0/2',
            maximum: 1,
            description: 'Fa0/2 allows at most one MAC address',
          },
        ],
        hints: [
          'Collect the evidence first: who gave pc2 its lease, who holds R1’s leases, and which switch ports do the MACs behind them sit on?',
          'R1’s bindings all belong to MACs that do not exist in the MAC table as real PCs: that is the starvation. The server that answered pc2 is the rogue. Both come from one port.',
          'Contain the attacker’s port (disabling it is the quickest way), clear R1’s fake bindings, enable port security on both access ports, then get pc2 a fresh lease.',
        ],
        solution: [
          { device: 'sw1', command: 'conf t' },
          { device: 'sw1', command: 'interface Fa0/5' },
          { device: 'sw1', command: 'switchport port-security' },
          { device: 'sw1', command: 'interface Fa0/2' },
          { device: 'sw1', command: 'switchport port-security' },
          { device: 'pc2', command: 'dhclient' },
        ],
        difficulty: 'hard',
        tags: ['dhcp', 'port-security', 'attack'],
        minutes: 25,
        story:
          'First the address pool ran empty. Then a second DHCP server started answering. pc2 is stuck with a bad address, and the desk ports have no protection at all.',
        start:
          'First, gather evidence. On sw1, run `show mac address-table`; on R1, run `show ip dhcp binding`. Which port has too many MAC addresses, and who holds the leases?',
        writeup:
          'Two chained attacks: DHCP starvation exhausted R1’s pool with fake MACs, then a rogue server answered the clients R1 could no longer serve. `show ip dhcp binding` full of strange MACs reveals the first; captured offers from a second server reveal the second. Port security on Fa0/5 and Fa0/2 (`switchport port-security`) limits each to one MAC and err-disables the attacker’s flood, and pc2 renews with a lease from R1. Lesson: starvation is often step one of a rogue-server attack; port security stops the flood at the edge.',
      },
    ],
  },
];
