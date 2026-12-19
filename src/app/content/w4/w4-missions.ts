import { Concept, Mission } from '../../learning/mission.model';

/**
 * World 4 — Transport: the TCP handshake and its states, ports and sockets, UDP, windowing and
 * retransmission, and a boss mission about mysterious connection resets.
 */

export const W4_CONCEPTS: readonly Concept[] = [
  {
    id: 'w4-tcp',
    worldId: 'w4',
    title: 'The TCP handshake and states',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w4-tcp-r1',
        conceptId: 'w4-tcp',
        prompt: 'What does a host send back when a SYN arrives for a port where nothing listens?',
        answer: {
          type: 'choice',
          correct: 'rst',
          options: [
            {
              id: 'synack',
              text: 'SYN-ACK',
              feedback: 'SYN-ACK means “yes, let’s talk”. Nobody is there to talk.',
            },
            { id: 'rst', text: 'RST (reset)' },
            {
              id: 'nothing',
              text: 'Nothing at all',
              feedback:
                'Silence is what a firewall that drops traffic produces, not a normal host.',
            },
          ],
        },
        hints: [
          'The host is up and reachable; only the port is closed.',
          'TCP has a flag that means “abort this connection”.',
          'Tools report it as “connection refused”.',
        ],
        explanation:
          'A reachable host with a closed port answers a SYN with RST. Tools show “Connection refused”. A timeout instead suggests the packets were dropped on the way.',
      },
      {
        kind: 'question',
        id: 'w4-tcp-r2',
        conceptId: 'w4-tcp',
        prompt: 'In which order do the three segments of the TCP handshake travel?',
        answer: {
          type: 'choice',
          correct: 'ok',
          options: [
            { id: 'ok', text: 'SYN → SYN-ACK → ACK' },
            {
              id: 'ack-first',
              text: 'ACK → SYN → SYN-ACK',
              feedback: 'Nothing can be acknowledged before anything was sent.',
            },
            {
              id: 'syn-syn',
              text: 'SYN → SYN → ACK',
              feedback: 'The server’s answer both synchronises and acknowledges in one segment.',
            },
          ],
        },
        hints: [
          'The client opens with a synchronise request.',
          'The server agrees and acknowledges in one segment.',
          'The client confirms.',
        ],
        explanation:
          'Client SYN, server SYN-ACK, client ACK. After that both sides are ESTABLISHED and can send data.',
      },
    ],
  },
  {
    id: 'w4-ports',
    worldId: 'w4',
    title: 'Ports and sockets',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w4-ports-r1',
        conceptId: 'w4-ports',
        prompt: 'Which well-known TCP port does SSH use?',
        answer: {
          type: 'number',
          value: 22,
          misconceptions: [
            { match: ['23'], feedback: 'That is Telnet, the unencrypted ancestor of SSH.' },
          ],
        },
        hints: [
          'It is just below Telnet’s port.',
          'It is in the low twenties.',
          'FTP uses 21. SSH is the next one up.',
        ],
        explanation: 'SSH listens on TCP 22. Telnet is 23, HTTP 80, HTTPS 443, DNS 53.',
      },
      {
        kind: 'question',
        id: 'w4-ports-r2',
        conceptId: 'w4-ports',
        prompt:
          'Two browsers on the same PC open connections to the same web server on port 80. What keeps the two connections apart?',
        answer: {
          type: 'choice',
          correct: 'src-port',
          options: [
            {
              id: 'mac',
              text: 'Their MAC addresses',
              feedback: 'Both connections leave through the same network card.',
            },
            { id: 'src-port', text: 'Each connection has a different source port' },
            {
              id: 'ttl',
              text: 'Different TTL values',
              feedback: 'TTL is about hop count, not about telling conversations apart.',
            },
          ],
        },
        hints: [
          'A connection is identified by four values: two addresses and two ports.',
          'Three of those four are identical for both browsers.',
          'The operating system picks a fresh number for each new outgoing connection.',
        ],
        explanation:
          'A TCP connection is the 4-tuple (source IP, source port, destination IP, destination port). The client OS picks a different ephemeral source port for each connection, so replies reach the right program.',
      },
    ],
  },
  {
    id: 'w4-udp',
    worldId: 'w4',
    title: 'UDP and reliability',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w4-udp-r1',
        conceptId: 'w4-udp',
        prompt: 'Why does DNS normally use UDP rather than TCP?',
        answer: {
          type: 'choice',
          correct: 'fast',
          options: [
            { id: 'fast', text: 'One small question and answer need no connection setup' },
            {
              id: 'secure',
              text: 'UDP is more secure',
              feedback: 'UDP adds no security at all; it is actually easier to spoof.',
            },
            {
              id: 'reliable',
              text: 'UDP is more reliable',
              feedback: 'UDP has no acknowledgements or retransmission.',
            },
          ],
        },
        hints: [
          'Count the packets a TCP handshake costs before any data moves.',
          'A DNS query usually fits in a single packet.',
          'If the answer is lost, the client can simply ask again.',
        ],
        explanation:
          'A DNS lookup is one small request and one small reply. TCP would add a handshake and a teardown for every lookup. The client handles loss itself by retrying.',
      },
      {
        kind: 'question',
        id: 'w4-udp-r2',
        conceptId: 'w4-udp',
        prompt:
          'A TCP sender has sent segments 1–5 and received ACKs for 1–3 only. After a timeout, what does it do?',
        answer: {
          type: 'choice',
          correct: 'retransmit',
          options: [
            { id: 'retransmit', text: 'Sends the unacknowledged data again' },
            {
              id: 'reset',
              text: 'Resets the connection',
              feedback: 'Loss is normal on networks; TCP repairs it instead of giving up at once.',
            },
            {
              id: 'skip',
              text: 'Carries on with segment 6',
              feedback: 'TCP guarantees complete, in-order delivery. It cannot skip data.',
            },
          ],
        },
        hints: [
          'TCP promises that every byte arrives.',
          'Unacknowledged data is still the sender’s responsibility.',
          'The timer exists to trigger one specific action.',
        ],
        explanation:
          'Data that is not acknowledged before the retransmission timer expires is sent again. That is how TCP turns a lossy network into a reliable byte stream.',
      },
    ],
  },
];

export const W4_MISSIONS: readonly Mission[] = [
  {
    id: 'w4-m1-handshake',
    worldId: 'w4',
    title: 'The Three-Way Handshake',
    summary: 'How TCP opens a connection, and what open, closed and filtered ports look like.',
    minutes: 15,
    goals: [
      'You will be able to describe the TCP three-way handshake: SYN, SYN-ACK, ACK.',
      'You will be able to tell an open, a closed and a filtered port apart from the answer you get.',
      'You will be able to test a port with `nc -z` and list listening ports with `ss -tl`.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-handshake',
        conceptId: 'w4-tcp',
        title: 'How TCP opens a conversation',
        cards: [
          {
            text: 'You open a chat app, and it connects to its server. Before a single message is sent, your phone and the server shake hands, a bit like saying “Hello? Can you hear me?” on a phone call. If that greeting fails, the app shows an error. In this mission you learn the greeting and what its answers tell you.',
          },
          {
            text: '**IP** (Internet Protocol, from World 2) delivers packets between computers but promises nothing: packets can be lost, duplicated or arrive out of order. **[[TCP|tcp]]** (Transmission Control Protocol) builds a reliable, ordered conversation on top of IP, between one program on each side. Think of IP as the postal service and TCP as a careful pen-friend who numbers every letter and asks “did you get letter 7?”.',
          },
          {
            text: 'Before any data flows, TCP opens the connection with a **[[three-way handshake]]**. Each side picks a starting **[[sequence number]]**, and the other side acknowledges it. Step through it.',
            widget: {
              kind: 'packet-walk',
              nodes: ['client', 'server'],
              hops: [
                {
                  at: 1,
                  label: 'SYN',
                  text: 'The client sends a **[[SYN|syn]]** (synchronise) carrying its starting sequence number, say `seq=1000`.',
                },
                {
                  at: 0,
                  label: 'SYN-ACK',
                  text: 'The server answers **SYN-ACK**: its own `seq=5000`, and `ack=1001`, meaning “I got your SYN; next I expect byte 1001”.',
                },
                {
                  at: 1,
                  label: 'ACK',
                  text: 'The client sends **[[ACK|ack]]** (acknowledge) with `ack=5001`. Both sides agree on the numbers: the connection is **ESTABLISHED** and data can flow.',
                },
              ],
            },
          },
          {
            text: 'Every TCP segment starts with a header. Open each field of this SYN to see what it does.',
            widget: {
              kind: 'header',
              title: 'TCP header of a SYN',
              fields: [
                {
                  name: 'Source port',
                  value: '49152',
                  text: 'Chosen by the client’s operating system from the high “ephemeral” range, so many connections can run at once.',
                  size: 2,
                },
                {
                  name: 'Destination port',
                  value: '80',
                  text: 'The service the client wants to reach: 80 is HTTP.',
                  size: 2,
                },
                {
                  name: 'Sequence number',
                  value: '1000',
                  text: 'Numbers the bytes this side sends. A SYN counts as one byte, so the next number is 1001.',
                  size: 4,
                },
                {
                  name: 'Acknowledgement number',
                  value: '0',
                  text: 'The next byte expected from the other side. Nothing has been received yet, so the first SYN leaves it at 0.',
                  size: 4,
                },
                {
                  name: 'Flags',
                  value: 'SYN',
                  text: 'Bits that say what the segment is for: SYN opens, ACK acknowledges, FIN closes politely, RST aborts at once.',
                  size: 2,
                },
                {
                  name: 'Window',
                  value: '64240',
                  text: 'How many bytes the sender can still buffer. You will meet it again with flow control.',
                  size: 2,
                },
              ],
            },
          },
          {
            text: 'The answer to a SYN tells you about the port. Build the table of the three possible outcomes.',
            widget: {
              kind: 'table',
              title: 'Answers to a SYN',
              columns: ['Reply', 'Port is', 'Your tool says'],
              rows: [
                {
                  cells: ['SYN-ACK', 'open', 'connected'],
                  text: 'A program listens on that port and accepts the connection.',
                },
                {
                  cells: ['RST', 'closed', 'connection refused'],
                  text: 'The host is up but nothing listens there, so it resets the attempt at once.',
                },
                {
                  cells: ['nothing', 'filtered', 'timed out or no route'],
                  text: 'Something, usually a firewall, dropped the SYN. The client waits, retries, then gives up: “timed out”. If the router that dropped it sends back an error, the tool says “No route to host” instead.',
                },
              ],
            },
            check: {
              prompt:
                'Port 443 on a host gets no reply at all, while port 80 on the same host answers SYN-ACK. Port 443 is…',
              options: [
                {
                  id: 'open',
                  text: 'Open',
                  feedback: 'An open port answers with SYN-ACK, and 443 answered nothing.',
                },
                {
                  id: 'closed',
                  text: 'Closed',
                  feedback:
                    'A closed port on a live host answers quickly with RST. Silence is something else.',
                },
                { id: 'filtered', text: 'Filtered' },
              ],
              correct: 'filtered',
              why: 'The host is clearly up, since port 80 answered. Silence on 443 means something dropped the SYN on the way.',
            },
          },
          {
            text: 'Attackers know this dance well. A **[[port scanner]]** sends SYNs to many ports and sorts the answers into open, closed and filtered, building a map of the services a machine runs. By the end of this world you will read those answers too.',
          },
          {
            text: 'A connection ends with a **FIN** (finish) from each side, a polite goodbye, or a single **[[RST|rst]]** (reset), an abort. On Linux, `ss -t` lists connections and their **state**: LISTEN, SYN-SENT, ESTABLISHED, TIME-WAIT and so on.',
          },
          {
            text: 'Now watch real packets. A client tests two ports on a server: port 80, where a web server listens, and port 23, where nothing listens. In each summary, look at the **Flags** part: SYN, then SYN-ACK and ACK, or RST.',
            widget: {
              kind: 'scenario',
              title: 'An open port and a closed port',
              scenario: {
                seed: 441,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw1',
                    name: 'SW1',
                  },
                  {
                    kind: 'host',
                    id: 'client',
                    ip: '10.60.0.10/24',
                  },
                  {
                    kind: 'host',
                    id: 'server',
                    ip: '10.60.0.80/24',
                    services: [
                      {
                        kind: 'http',
                        body: 'Hello from the server',
                      },
                      {
                        kind: 'tcp',
                        port: 22,
                        name: 'ssh',
                        banner: 'SSH-2.0-OpenSSH_9.6',
                      },
                    ],
                  },
                ],
                links: [
                  {
                    a: 'client:eth0',
                    b: 'sw1:Fa0/1',
                  },
                  {
                    a: 'server:eth0',
                    b: 'sw1:Fa0/2',
                  },
                ],
              },
              beats: [
                {
                  device: 'client',
                  command: 'nc -z 10.60.0.80 80',
                  caption:
                    'First ARP finds the server’s MAC address. Then the handshake: the client sends **SYN**, the server answers **SYN, ACK**, the client sends **ACK**. The port is open. Because `-z` only tests, the client closes at once with **FIN**.',
                },
                {
                  device: 'client',
                  command: 'nc -z 10.60.0.80 23',
                  caption:
                    'The SYN arrives, but no program listens on port 23. The server answers at once with **RST**: “no one here”. `nc` reports “Connection refused”. The port is closed, but the server is clearly up.',
                },
                {
                  device: 'server',
                  command: 'ss -tl',
                  caption:
                    'On the server itself, `ss -tl` lists the listening TCP ports: 22 and 80. Port 23 is not in the list, which explains the RST.',
                },
              ],
            },
          },
          {
            text: '**Recap.** TCP opens every connection with three messages: SYN, SYN-ACK, ACK. The answer to a SYN tells you about the port: **SYN-ACK** means open, **RST** means closed (the computer is up, nothing listens), and **no answer** means filtered (something dropped it on the way). `nc -z` tests a port from outside; `ss -tl` lists listening ports on the machine itself.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-test-ports',
        conceptId: 'w4-tcp',
        title: 'Try it: knock on some ports',
        objective:
          'Find out which programs listen on the server, then test its ports from the client and read each answer.',
        scenario: {
          seed: 442,
          devices: [
            {
              kind: 'switch',
              id: 'sw1',
              name: 'SW1',
            },
            {
              kind: 'host',
              id: 'client',
              ip: '10.61.0.10/24',
            },
            {
              kind: 'host',
              id: 'server',
              ip: '10.61.0.80/24',
              services: [
                {
                  kind: 'http',
                  body: 'Hello from the server',
                },
                {
                  kind: 'tcp',
                  port: 22,
                  name: 'ssh',
                  banner: 'SSH-2.0-OpenSSH_9.6',
                },
              ],
            },
          ],
          links: [
            {
              a: 'client:eth0',
              b: 'sw1:Fa0/1',
            },
            {
              a: 'server:eth0',
              b: 'sw1:Fa0/2',
            },
          ],
        },
        consoles: ['client', 'server'],
        tasks: [
          {
            device: 'server',
            command: 'ss -tl',
            why: 'Start on the server itself: which TCP ports have a program listening?',
            explain:
              'One line per listening socket. `0.0.0.0:22` means: port 22 (SSH), on every address of this machine. `0.0.0.0:80` is the web server. Nothing else listens.',
            accept: ['ss -lt', 'ss -t -l'],
          },
          {
            device: 'client',
            command: 'nc -z 10.61.0.80 80',
            why: 'From the client, does port 80 accept a connection?',
            explain:
              '“succeeded!”: the server answered SYN-ACK and the handshake completed. `[tcp/http]` is the usual service name for port 80.',
          },
          {
            device: 'client',
            command: 'nc -z 10.61.0.80 22',
            why: 'And port 22?',
            explain: 'Also “succeeded!”: SSH listens there, as `ss -tl` showed.',
          },
          {
            device: 'client',
            command: 'nc -z 10.61.0.80 23',
            why: 'Now a port where nothing listens. What answer comes back?',
            explain:
              '“Connection refused”, and it comes back immediately. The server sent a RST. So the server is up and reachable; port 23 is just closed.',
          },
        ],
      },
      {
        kind: 'worked-example',
        id: 'worked-seq',
        conceptId: 'w4-tcp',
        title: 'Sequence numbers in the handshake',
        problem:
          'The client picks initial sequence number 1000, the server picks 5000. Follow the numbers.',
        lines: [
          { kind: 'shown', text: 'Client → server: SYN, seq=1000' },
          {
            kind: 'shown',
            text: 'Server → client: SYN-ACK, seq=5000, ack=1001',
            why: 'A SYN counts as one byte, so the server expects 1001 next.',
          },
          {
            kind: 'blank',
            prompt: 'Client → server: ACK, ack = ?',
            answer: {
              type: 'number',
              value: 5001,
              misconceptions: [
                {
                  match: ['5000'],
                  feedback: 'The server’s SYN also consumes one sequence number.',
                },
                {
                  match: ['1001'],
                  feedback: 'The ack number refers to the other side’s sequence.',
                },
              ],
            },
          },
          {
            kind: 'blank',
            prompt:
              'The client then sends 100 bytes starting at seq 1001. What ack does the server send?',
            answer: {
              type: 'number',
              value: 1101,
              misconceptions: [
                {
                  match: ['1100'],
                  feedback: 'The ack names the next byte expected, one past the last received.',
                },
              ],
            },
            why: 'Acknowledgement numbers always point at the next byte the receiver expects.',
          },
        ],
        hints: [
          'An ack number always means “I expect this byte next”.',
          'SYN and FIN each count as one byte.',
          'Add the number of bytes received to the starting sequence number.',
        ],
      },
      {
        kind: 'question',
        id: 'q-filtered',
        conceptId: 'w4-tcp',
        prompt:
          'A scan of a server shows port 22 as “no answer” while port 80 is open and port 25 is refused. What is the best explanation for port 22?',
        answer: {
          type: 'choice',
          correct: 'firewall',
          options: [
            {
              id: 'closed',
              text: 'SSH is not running',
              feedback: 'A closed port on a reachable host answers with RST, like port 25 did.',
            },
            { id: 'firewall', text: 'A firewall or ACL silently drops traffic to port 22' },
            {
              id: 'down',
              text: 'The server is down',
              feedback: 'Port 80 answered, so the server is up.',
            },
          ],
        },
        hints: [
          'Compare the three different results.',
          'A host that is up answers either SYN-ACK or RST.',
          'Something between the scanner and the server can stop packets from arriving.',
        ],
        explanation:
          'Open answers SYN-ACK, closed answers RST. No answer at all, from a host that is clearly up, means something on the path dropped the packets: a filtered port.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'In your own words: explain the three-way handshake, and how a scanner tells open, closed and filtered ports apart.',
        rubric: [
          { idea: 'SYN, SYN-ACK, ACK', keywords: ['syn-ack', 'syn ack', 'synack'] },
          { idea: 'Open ports answer with SYN-ACK', keywords: ['open'] },
          { idea: 'Closed ports answer with RST', keywords: ['rst', 'reset', 'refused'] },
          {
            idea: 'Filtered ports give no answer because something drops the packets',
            keywords: ['filtered', 'no answer', 'timeout', 'drop', 'firewall'],
          },
        ],
        modelAnswer:
          'The client sends SYN with its starting sequence number, the server answers SYN-ACK with its own and acknowledges the client’s, and the client ACKs. A scanner sends just the SYN: a SYN-ACK means the port is open, an RST means the host is up but nothing listens (closed), and no answer means a firewall or ACL dropped the packet (filtered).',
      },
    ],
  },
  {
    id: 'w4-m2-ports',
    worldId: 'w4',
    title: 'Ports and Sockets',
    summary: 'Find out which services listen where — and fix a filter that blocks the wrong one.',
    minutes: 25,
    goals: [
      'You will be able to explain what a port number and a socket are.',
      'You will be able to name the well-known ports for SSH, Telnet, DNS, HTTP and HTTPS.',
      'You will be able to prove with `nc` and `show access-lists` which ports a router blocks.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-ports',
        conceptId: 'w4-ports',
        title: 'Ports and sockets',
        cards: [
          {
            text: 'Your laptop can have a web page, a chat app and a music stream open at the same time, all through one IP address. How does each reply reach the right app? Each one has its own number, a port. In this mission you learn ports, and how a router can block one port and allow another.',
          },
          {
            text: 'An IP address gets a packet to the right **host** (computer). A **[[port number]]** (0–65535) gets it to the right **program** on that host. An address plus a port is a **[[socket]]**: think of a street address plus a flat number.',
          },
          {
            text: 'Servers **listen** on well-known ports, so clients know where to knock. Learn the ones you will meet most.',
            widget: {
              kind: 'table',
              title: 'Well-known ports',
              columns: ['Port', 'Service', 'Note'],
              rows: [
                {
                  cells: ['22', 'SSH', 'encrypted remote login'],
                  text: '**[[SSH|ssh]]** (Secure Shell) encrypts everything, passwords included.',
                },
                {
                  cells: ['23', 'Telnet', 'remote login in clear text'],
                  text: '**[[Telnet|telnet]]** sends everything, passwords included, as readable text. Anyone capturing traffic can read it.',
                },
                {
                  cells: ['53', 'DNS', 'name lookups'],
                  text: '**DNS** (Domain Name System) turns names into addresses. It uses UDP for most questions and TCP for large answers. You meet UDP in the next mission.',
                },
                {
                  cells: ['80', 'HTTP', 'web, unencrypted'],
                  text: 'Plain **HTTP** (HyperText Transfer Protocol): web pages without encryption.',
                },
                {
                  cells: ['443', 'HTTPS', 'web over TLS'],
                  text: '**HTTPS** (HTTP Secure): the same web, encrypted with TLS (Transport Layer Security).',
                },
              ],
            },
          },
          {
            text: 'Clients use a random high **[[ephemeral|ephemeral port]]** (short-lived) port as their source. That is what keeps two sessions from the same PC to the same server apart: their socket pairs differ.',
            widget: {
              kind: 'table',
              title: 'Two SSH sessions from one PC',
              columns: ['Client socket', 'Server socket'],
              rows: [
                {
                  cells: ['192.0.2.5:49152', '198.51.100.10:22'],
                  text: 'First session: the operating system picked ephemeral port 49152.',
                },
                {
                  cells: ['192.0.2.5:49153', '198.51.100.10:22'],
                  text: 'Second session: a different source port, so the two never get mixed up.',
                },
              ],
            },
            check: {
              prompt: 'The server replies to the first session. Which ports are in the reply?',
              options: [
                { id: 'swap', text: 'Source 22, destination 49152' },
                {
                  id: 'same',
                  text: 'Source 49152, destination 22',
                  feedback:
                    'That is the client-to-server direction. Think about who is sending now.',
                },
                {
                  id: 'both22',
                  text: 'Source 22, destination 22',
                  feedback:
                    'The client never used port 22 itself; its operating system picked a high port.',
                },
              ],
              correct: 'swap',
              why: 'A reply swaps source and destination: from the server’s 22 back to the client’s 49152.',
            },
          },
          {
            text: 'Two tools check ports from Linux. `ss -tl` lists the TCP sockets **listening** on this machine. `nc -z <host> <port>` tests whether a remote port accepts connections: it succeeds on SYN-ACK and fails on RST or silence.',
          },
          {
            text: 'A router can filter traffic by port with an **[[access list]]** (ACL): a numbered list of rules such as “deny TCP to port 23” or “permit everything else”. The router checks each packet against the rules from top to bottom, and the first rule that matches decides. Like a bouncer with a list at the door.',
            check: {
              prompt:
                'You must block Telnet to a server but keep SSH working. Which rule do you need?',
              options: [
                {
                  id: 'right',
                  text: 'Deny TCP port 23, then permit the rest',
                },
                {
                  id: 'reverse',
                  text: 'Deny TCP port 22, then permit the rest',
                  feedback:
                    'Port 22 is SSH, the encrypted login. That would block the one you must keep.',
                },
                {
                  id: 'web',
                  text: 'Deny TCP port 80',
                  feedback: 'Port 80 is the web. The task is about remote logins.',
                },
              ],
              correct: 'right',
              why: 'Telnet is port 23 and must go; SSH is port 22 and must keep working. Port numbers are easy to mix up, so always test after the change.',
            },
          },
          {
            text: 'You will study access lists in depth in World 7. For now, two commands are enough. `show access-lists` shows the rules in order, with a count of how many packets matched each one. In configuration mode, `no access-list <number>` deletes a whole list so you can write it again. Each rule matches traffic by protocol, addresses and **ports**, so read the port numbers carefully.',
          },
          {
            text: 'Watch the ports in real packets. The admin PC connects to the server twice: to SSH (22), then to the web (80). Look at the numbers after the addresses, for example `10.62.1.10.49152 > 10.62.2.80.22`: the last number of each address is the port.',
            widget: {
              kind: 'scenario',
              title: 'Ports in action',
              scenario: {
                seed: 451,
                devices: [
                  {
                    kind: 'host',
                    id: 'admin',
                    ip: '10.62.1.10/24',
                    gateway: '10.62.1.1',
                  },
                  {
                    kind: 'host',
                    id: 'srv',
                    ip: '10.62.2.80/24',
                    gateway: '10.62.2.1',
                    services: [
                      {
                        kind: 'tcp',
                        port: 21,
                        name: 'ftp',
                        banner: '220 FTP ready',
                      },
                      {
                        kind: 'tcp',
                        port: 22,
                        name: 'ssh',
                        banner: 'SSH-2.0-OpenSSH_9.6',
                      },
                      {
                        kind: 'http',
                        body: 'Intranet home',
                      },
                    ],
                  },
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.62.1.1/24',
                      },
                      'Gi0/1': {
                        ip: '10.62.2.1/24',
                      },
                    },
                    config: [
                      'access-list 130 deny tcp any any eq 21',
                      'access-list 130 permit ip any any',
                      'interface Gi0/0',
                      'ip access-group 130 in',
                      'exit',
                    ],
                  },
                ],
                links: [
                  {
                    a: 'admin:eth0',
                    b: 'r1:Gi0/0',
                  },
                  {
                    a: 'r1:Gi0/1',
                    b: 'srv:eth0',
                  },
                ],
              },
              beats: [
                {
                  device: 'admin',
                  command: 'nc -z 10.62.2.80 22',
                  caption:
                    'Source `10.62.1.10.49152`: the PC picked ephemeral port 49152. Destination `10.62.2.80.22`: the SSH port. The server’s replies swap them: from 22 back to 49152.',
                },
                {
                  device: 'admin',
                  command: 'nc -z 10.62.2.80 80',
                  caption:
                    'A new connection gets a new ephemeral port, 49153, so the two conversations never mix. The destination is now 80, the web server.',
                },
                {
                  device: 'srv',
                  command: 'ss -tl',
                  caption:
                    'The server listens on 21 (FTP, File Transfer Protocol), 22 (SSH) and 80 (web). Each listening program waits behind its own port.',
                },
              ],
            },
          },
          {
            text: '**Recap.** An IP address finds the computer; a **port number** finds the program. Servers listen on well-known ports (22 SSH, 23 Telnet, 53 DNS, 80 HTTP, 443 HTTPS); clients use a random ephemeral port. A router’s **access list** can block single ports. To check one: `nc -z` from a client, `ss -tl` on the server, `show access-lists` on the router.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-acl-ports',
        conceptId: 'w4-ports',
        title: 'Try it: find the blocked port',
        objective:
          'Router R1 has an access list on its admin-side interface. Find out which port it blocks, using only tests and `show` commands.',
        scenario: {
          seed: 452,
          devices: [
            {
              kind: 'host',
              id: 'admin',
              ip: '10.62.1.10/24',
              gateway: '10.62.1.1',
            },
            {
              kind: 'host',
              id: 'srv',
              ip: '10.62.2.80/24',
              gateway: '10.62.2.1',
              services: [
                {
                  kind: 'tcp',
                  port: 21,
                  name: 'ftp',
                  banner: '220 FTP ready',
                },
                {
                  kind: 'tcp',
                  port: 22,
                  name: 'ssh',
                  banner: 'SSH-2.0-OpenSSH_9.6',
                },
                {
                  kind: 'http',
                  body: 'Intranet home',
                },
              ],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: {
                'Gi0/0': {
                  ip: '10.62.1.1/24',
                },
                'Gi0/1': {
                  ip: '10.62.2.1/24',
                },
              },
              config: [
                'access-list 130 deny tcp any any eq 21',
                'access-list 130 permit ip any any',
                'interface Gi0/0',
                'ip access-group 130 in',
                'exit',
              ],
            },
          ],
          links: [
            {
              a: 'admin:eth0',
              b: 'r1:Gi0/0',
            },
            {
              a: 'r1:Gi0/1',
              b: 'srv:eth0',
            },
          ],
        },
        consoles: ['admin', 'srv', 'r1'],
        tasks: [
          {
            device: 'srv',
            command: 'ss -tl',
            why: 'First, what does the server offer? Look on the server itself.',
            explain: 'Three listening ports: 21 (FTP, for file transfer), 22 (SSH) and 80 (web).',
            accept: ['ss -lt', 'ss -t -l'],
          },
          {
            device: 'admin',
            command: 'nc -z 10.62.2.80 22',
            why: 'From the admin PC, through the router: does SSH answer?',
            explain:
              '“succeeded!”: the SYN crossed R1 and the server answered. Port 22 is open from here.',
          },
          {
            device: 'admin',
            command: 'nc -z 10.62.2.80 21',
            why: 'Now FTP, port 21. The server listens there, so it should succeed…',
            explain:
              '“No route to host”. This is not a refusal from the server: R1 dropped the SYN and sent back an error saying traffic is prohibited. The port is **filtered** by the router.',
          },
          {
            device: 'r1',
            command: 'show access-lists',
            why: 'Prove it on the router: which rule did that?',
            explain:
              '`access list 130`, read from the top. Rule 10, `deny tcp any any eq ftp`, blocks TCP to port 21 (the router shows the name “ftp” for 21); `(1 match)` is your test. Rule 20, `permit ip any any`, lets everything else through.',
            accept: ['sh access-lists', 'show access-list', 'sh access-list'],
          },
          {
            device: 'admin',
            command: 'curl http://10.62.2.80/',
            why: 'Last check: does the web page still work through the router?',
            explain: 'The page text comes back: “Intranet home”. Port 80 is allowed by rule 20.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-nc-result',
        conceptId: 'w4-tcp',
        prompt:
          'A router’s access list blocks Telnet (port 23) to a server. Telnet is still running on the server. From an admin PC, `nc -z` to port 23 fails. Why is the result not “Connection refused”?',
        answer: {
          type: 'choice',
          correct: 'router',
          options: [
            { id: 'router', text: 'The router dropped the SYN; the server never saw it' },
            {
              id: 'rst',
              text: 'The server sent a RST because Telnet is disabled',
              feedback: 'Telnet is listening: `ss -tl` on the server would still show port 23.',
            },
          ],
        },
        hints: [
          'Is anything listening on port 23 on the server?',
          'Where along the path is the packet stopped?',
          'Refused needs an answer from the server itself.',
        ],
        explanation:
          'The server would accept the connection, but the router discards the SYN before it gets there (and reports it as administratively prohibited, so `nc` says “No route to host”). The port is filtered, not closed. Blocking on the network does not turn the service off, which is why the server should also disable Telnet.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain how you found the blocked port in the Try it: what each test showed, and what `show access-lists` proved.',
        rubric: [
          {
            idea: 'Port 21 (FTP) was blocked by the router, while 22 and 80 worked',
            keywords: ['21', 'ftp'],
          },
          {
            idea: 'Evidence from nc, ss or show access-lists',
            keywords: ['nc', 'ss', 'show access-lists'],
          },
          {
            idea: 'The router dropped the SYN (no route to host), so the port was filtered, not closed',
            keywords: ['filtered', 'no route', 'dropped', 'prohibited', 'deny'],
          },
        ],
        modelAnswer:
          'ss -tl on the server showed it listening on 21, 22 and 80. From the admin PC, nc -z succeeded on 22 and curl loaded the page on 80, but port 21 failed with “No route to host”: the router dropped the SYN, so the port was filtered, not closed. show access-lists on R1 proved it: access list 130 rule 10 denies tcp any any eq ftp (port 21) and had a match from my test; rule 20 permits everything else.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-ports',
        conceptId: 'w4-ports',
        title: 'Block the right port',
        objective:
          'Carry out the ticket correctly: the admin PC must be able to use SSH on the server, Telnet to the server must be blocked, and the web page must stay reachable.',
        scenario: {
          seed: 42,
          devices: [
            { kind: 'host', id: 'admin', ip: '10.4.1.10/24', gateway: '10.4.1.1' },
            {
              kind: 'host',
              id: 'srv',
              ip: '10.4.2.80/24',
              gateway: '10.4.2.1',
              services: [
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
                { kind: 'tcp', port: 23, name: 'telnet', banner: 'srv login:' },
                { kind: 'http', body: 'Server status: OK' },
              ],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.4.1.1/24' }, 'Gi0/1': { ip: '10.4.2.1/24' } },
              config: [
                'access-list 120 deny tcp any any eq 22',
                'access-list 120 permit ip any any',
                'interface Gi0/0',
                'ip access-group 120 in',
                'exit',
              ],
            },
          ],
          links: [
            { a: 'admin:eth0', b: 'r1:Gi0/0' },
            { a: 'r1:Gi0/1', b: 'srv:eth0' },
          ],
        },
        consoles: ['admin', 'srv', 'r1'],
        checks: [
          {
            type: 'tcp-port',
            from: 'admin',
            to: '10.4.2.80',
            port: 22,
            expect: 'open',
            description: 'The admin PC can open an SSH connection to the server',
          },
          {
            type: 'tcp-port',
            from: 'admin',
            to: '10.4.2.80',
            port: 23,
            expect: 'closed',
            description: 'Telnet to the server is blocked',
          },
          {
            type: 'http',
            from: 'admin',
            to: '10.4.2.80',
            contains: 'Server status',
            description: 'The server’s web page still loads',
          },
        ],
        hints: [
          'Gather evidence: which ports does the server listen on (`ss -tl` on srv), and which ports answer from the admin PC? Then compare with `show access-lists` on R1.',
          'The list denies the SSH port instead of the Telnet port. Delete the whole list and write it again with the right port number; keep the entry that lets everything else through, and keep it last.',
          'The new first entry denies TCP from any to any with destination port 23. The second permits ip from any to any.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'no access-list 120' },
          { device: 'r1', command: 'access-list 120 deny tcp any any eq 23' },
          { device: 'r1', command: 'access-list 120 permit ip any any' },
        ],
        difficulty: 'medium',
        tags: ['acl', 'tcp', 'firewall'],
        minutes: 15,
        story:
          'Change request CR-88: “Block Telnet to the server (it sends passwords as plain text). Keep SSH and the web page open.” A junior admin changed router R1 yesterday. Since then the admin team cannot log in with SSH, and Telnet still works.',
        start:
          'Start on the admin PC: test the three ports with `nc -z 10.4.2.80 22`, then 23, then 80. Then run `show access-lists` on R1 and compare.',
        writeup:
          'Access list 120 denied port 22 (SSH) instead of port 23 (Telnet). `show access-lists` shows the wrong entry matching, and `nc -z` tests confirm SSH closed while Telnet is open. The fix is rebuilding the list: `no access-list 120`, `access-list 120 deny tcp any any eq 23`, `access-list 120 permit ip any any`. Lesson: test a firewall change against the request with real connection attempts; port numbers are easy to mix up and ACLs end in an implicit deny.',
      },
      {
        kind: 'lab',
        id: 'lab-extranet',
        conceptId: 'w4-ports',
        title: 'Partner access, nothing more',
        objective:
          'The partner’s host prt must reach the API on 10.40.20.30 TCP port 8443, and nothing else in the company: not the API server’s SSH, not the database, not the office. Admins in the office must keep SSH to the API server.',
        scenario: {
          seed: 471,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-SERVERS' },
            {
              kind: 'host',
              id: 'api',
              ip: '10.40.20.30/24',
              gateway: '10.40.20.1',
              services: [
                { kind: 'tcp', port: 8443, name: 'api' },
                { kind: 'tcp', port: 22, name: 'ssh', banner: 'SSH-2.0-OpenSSH_9.6' },
              ],
            },
            {
              kind: 'host',
              id: 'db',
              ip: '10.40.20.40/24',
              gateway: '10.40.20.1',
              services: [{ kind: 'tcp', port: 5432, name: 'postgres' }],
            },
            {
              kind: 'host',
              id: 'adm',
              name: 'admin-pc',
              ip: '10.40.10.5/24',
              gateway: '10.40.10.1',
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'CORP-EDGE',
              interfaces: {
                'Gi0/0': { ip: '10.40.20.1/24' },
                'Gi0/1': { ip: '172.31.40.1/30' },
                'Gi0/2': { ip: '10.40.10.1/24' },
              },
            },
            {
              kind: 'router',
              id: 'p1',
              name: 'PARTNER-GW',
              interfaces: { 'Gi0/0': { ip: '172.31.40.2/30' }, 'Gi0/1': { ip: '192.168.77.1/24' } },
              routes: [{ network: '10.40.10.0/24', via: '172.31.40.1' }],
            },
            {
              kind: 'host',
              id: 'prt',
              name: 'partner-app',
              ip: '192.168.77.25/24',
              gateway: '192.168.77.1',
            },
          ],
          links: [
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'api:eth0', b: 'sw1:Fa0/1' },
            { a: 'db:eth0', b: 'sw1:Fa0/2' },
            { a: 'adm:eth0', b: 'r1:Gi0/2' },
            { a: 'r1:Gi0/1', b: 'p1:Gi0/0' },
            { a: 'p1:Gi0/1', b: 'prt:eth0' },
          ],
        },
        consoles: ['prt', 'adm', 'r1', 'p1'],
        checks: [
          {
            type: 'tcp-port',
            from: 'prt',
            to: '10.40.20.30',
            port: 8443,
            expect: 'open',
            description: 'the partner reaches the API port',
          },
          {
            type: 'tcp-port',
            from: 'prt',
            to: '10.40.20.30',
            port: 22,
            expect: 'closed',
            description: 'the partner cannot reach SSH on the API server',
          },
          {
            type: 'tcp-port',
            from: 'prt',
            to: '10.40.20.40',
            port: 5432,
            expect: 'closed',
            description: 'the partner cannot reach the database',
          },
          {
            type: 'no-reach',
            from: 'prt',
            to: '10.40.10.5',
            description: 'the partner cannot reach the office',
          },
          {
            type: 'tcp-port',
            from: 'adm',
            to: '10.40.20.30',
            port: 22,
            expect: 'open',
            description: 'admins keep SSH to the API server',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/1',
            direction: 'in',
            description: 'CORP-EDGE filters what arrives from the partner',
          },
        ],
        hints: [
          'Split the job in two. First make the path work at all: which network does each router need to know, and which does it know today? Only then restrict it.',
          'CORP-EDGE has no route back to the partner LAN, and the partner router routes to the office subnet instead of the server subnet (the office should not be routable for them at all). After that, an inbound filter on the partner-facing interface with one permit entry does the restricting; the implicit deny does the rest.',
          'On PARTNER-GW, replace the route to 10.40.10.0/24 with one to 10.40.20.0/24 via 172.31.40.1. On CORP-EDGE, add a route to 192.168.77.0/24 via 172.31.40.2, create a list that permits TCP from 192.168.77.0 0.0.0.255 to host 10.40.20.30 on port 8443, and apply it inbound on Gi0/1.',
        ],
        solution: [
          { device: 'p1', command: 'conf t' },
          { device: 'p1', command: 'no ip route 10.40.10.0 255.255.255.0 172.31.40.1' },
          { device: 'p1', command: 'ip route 10.40.20.0 255.255.255.0 172.31.40.1' },
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'ip route 192.168.77.0 255.255.255.0 172.31.40.2' },
          {
            device: 'r1',
            command: 'access-list 160 permit tcp 192.168.77.0 0.0.0.255 host 10.40.20.30 eq 8443',
          },
          { device: 'r1', command: 'interface Gi0/1' },
          { device: 'r1', command: 'ip access-group 160 in' },
        ],
        difficulty: 'hard',
        tags: ['routing', 'acl', 'tcp', 'firewall'],
        minutes: 30,
        story:
          'Project EXT-9: a logistics partner will call our shipping API on 10.40.20.30, TCP 8443, over a private link that went in last week. The partner gave you temporary access to their router. The security policy is strict: they get that one port and nothing else. Today nothing works at all.',
        start:
          'From prt, test the API port. Then read the routing tables on both routers: for each, write down which networks it can reach and which it cannot.',
        writeup:
          'Two layers were wrong. Routing: CORP-EDGE had no route back to 192.168.77.0/24, and PARTNER-GW pointed at the office (10.40.10.0/24) instead of the servers (10.40.20.0/24), so packets could not even complete a handshake. Policy: nothing filtered the link, so once routing worked the partner could have reached SSH, the database, anything. The fix replaces the partner route, adds the return route, and applies `access-list 160 permit tcp 192.168.77.0 0.0.0.255 host 10.40.20.30 eq 8443` inbound on Gi0/1. The implicit deny drops everything else. Lesson: in an extranet, make the path work first, then make it narrow; and never advertise more of your network to a partner than they need.',
      },
    ],
  },
  {
    id: 'w4-m3-udp',
    worldId: 'w4',
    title: 'UDP, Windows and Retransmission',
    summary: 'When to skip the handshake, and how TCP stays fast and reliable.',
    minutes: 15,
    goals: [
      'You will be able to say when UDP is a better choice than TCP, and why.',
      'You will be able to explain how TCP acknowledgements, the window and retransmission work.',
      'You will be able to see UDP and TCP side by side with `nslookup`, `curl` and `ss`.',
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-dns-acl',
        conceptId: 'w4-udp',
        title: 'Names stopped working',
        objective:
          'pc1 must resolve intranet.corp again and keep loading the intranet, while the firewall stays strict: nothing new may be opened beyond what name lookups need.',
        scenario: {
          seed: 455,
          devices: [
            {
              kind: 'host',
              id: 'pc1',
              ip: '10.4.10.10/24',
              gateway: '10.4.10.1',
              dns: '10.4.20.53',
            },
            { kind: 'switch', id: 'sw1', name: 'SW-SERVERS' },
            {
              kind: 'host',
              id: 'dns1',
              ip: '10.4.20.53/24',
              gateway: '10.4.20.1',
              services: [{ kind: 'dns', records: { 'intranet.corp': '10.4.20.80' } }],
            },
            {
              kind: 'host',
              id: 'web',
              name: 'intranet',
              ip: '10.4.20.80/24',
              gateway: '10.4.20.1',
              services: [
                { kind: 'http', body: '<h1>Intranet</h1>' },
                { kind: 'tcp', port: 23, name: 'telnet', banner: 'intranet login:' },
              ],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.4.10.1/24' }, 'Gi0/1': { ip: '10.4.20.1/24' } },
              config: [
                'access-list 140 permit tcp 10.4.10.0 0.0.0.255 any eq 80',
                'access-list 140 permit tcp 10.4.10.0 0.0.0.255 any eq 443',
                'access-list 140 permit icmp 10.4.10.0 0.0.0.255 any',
                'access-list 141 permit tcp any 10.4.10.0 0.0.0.255 established',
                'access-list 141 permit icmp any 10.4.10.0 0.0.0.255',
                'interface Gi0/0',
                'ip access-group 140 in',
                'ip access-group 141 out',
              ],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'r1:Gi0/0' },
            { a: 'r1:Gi0/1', b: 'sw1:Fa0/8' },
            { a: 'dns1:eth0', b: 'sw1:Fa0/1' },
            { a: 'web:eth0', b: 'sw1:Fa0/2' },
          ],
        },
        consoles: ['pc1', 'r1', 'dns1'],
        checks: [
          {
            type: 'dns-resolves',
            host: 'pc1',
            name: 'intranet.corp',
            ip: '10.4.20.80',
            description: 'pc1 resolves intranet.corp',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '10.4.20.80',
            contains: 'Intranet',
            description: 'pc1 still loads the intranet',
          },
          {
            type: 'tcp-port',
            from: 'pc1',
            to: '10.4.20.80',
            port: 23,
            expect: 'closed',
            description: 'Telnet to the intranet server stays blocked',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/0',
            direction: 'in',
            description: 'R1 still filters what the office sends',
          },
          {
            type: 'acl-applied',
            routerId: 'r1',
            port: 'Gi0/0',
            direction: 'out',
            description: 'R1 still filters what reaches the office',
          },
        ],
        hints: [
          'Web by IP works, names do not. Which transport protocol and port does a DNS lookup use? Now read both access lists on R1 with their match counters.',
          'Both lists only know TCP and ICMP. A lookup is a UDP datagram to port 53, and its answer is a UDP datagram from port 53. These lists keep no state, and UDP has no “established” flag, so each direction needs its own entry.',
          'Add an entry to the inbound list that permits UDP from the office to the DNS server on port 53, and an entry to the outbound list that permits UDP from the DNS server’s port 53 back to the office subnet. Keep both specific to 10.4.20.53.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          {
            device: 'r1',
            command: 'access-list 140 permit udp 10.4.10.0 0.0.0.255 host 10.4.20.53 eq 53',
          },
          {
            device: 'r1',
            command: 'access-list 141 permit udp host 10.4.20.53 eq 53 10.4.10.0 0.0.0.255',
          },
        ],
        difficulty: 'medium',
        tags: ['acl', 'udp', 'dns', 'firewall'],
        minutes: 15,
        story:
          'Ticket #455: after this weekend’s “least privilege” firewall rollout on R1, every bookmark and link by name fails with “could not resolve”. Typing http://10.4.20.80 still works. Security does not want the rules loosened beyond what is needed.',
        start:
          'On pc1, compare a lookup of intranet.corp with loading the page by its IP address. Then read R1’s access lists and their counters.',
        writeup:
          'The new lists permitted only TCP web traffic and ICMP. DNS runs over UDP port 53, so the query died at the inbound list and, even if it had passed, the answer would have died at the outbound list: `established` only exists for TCP, and plain ACLs keep no state. The fix adds one precise entry each way: `permit udp 10.4.10.0 0.0.0.255 host 10.4.20.53 eq 53` inbound and `permit udp host 10.4.20.53 eq 53 10.4.10.0 0.0.0.255` outbound. Telnet stays blocked by the implicit deny. Lesson: when you write a stateless filter, list every protocol a task needs (DNS before HTTP!) and remember that UDP replies need their own rule.',
      },
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-udp',
        conceptId: 'w4-udp',
        title: 'Two ways to send',
        cards: [
          {
            text: 'In a video call, a frame that arrives one second late is useless: the conversation has moved on. But when you download an app, every single byte must arrive, even if it takes a little longer. The internet has two ways to send data for these two needs. In this mission you meet both.',
          },
          {
            text: '**[[UDP|udp]]** (User Datagram Protocol) is the bare-minimum way to send: no handshake, no acknowledgements, no ordering. A program hands UDP a message and UDP sends it once, as one **[[datagram]]**. Like dropping a postcard in the box: quick, but no receipt.',
          },
          {
            text: 'The whole UDP header is four 16-bit fields: 8 bytes in total, against at least 20 for TCP. Open each field of this DNS query.',
            widget: {
              kind: 'header',
              title: 'UDP header of a DNS query',
              fields: [
                {
                  name: 'Source port',
                  value: '50514',
                  text: 'The client’s ephemeral port, so the reply finds its way back to the right program.',
                },
                {
                  name: 'Destination port',
                  value: '53',
                  text: 'DNS, the service being asked.',
                },
                {
                  name: 'Length',
                  value: '41',
                  text: 'Header plus data, in bytes: 8 bytes of header and 33 bytes of query.',
                },
                {
                  name: 'Checksum',
                  value: '0x1c46',
                  text: 'Detects damage. A damaged datagram is simply thrown away, and nobody asks for it again.',
                },
              ],
            },
          },
          {
            text: 'UDP suits **short exchanges** such as DNS (name lookups) and DHCP (Dynamic Host Configuration Protocol, which hands out addresses), where asking again is simpler than opening a connection, and **real-time** traffic such as voice and games, where late data is useless anyway.',
            check: {
              prompt: 'Which of these fits UDP best?',
              options: [
                { id: 'call', text: 'A live video call' },
                {
                  id: 'file',
                  text: 'Downloading a file',
                  feedback:
                    'A file must arrive complete and in order: every lost byte has to be sent again.',
                },
                {
                  id: 'mail',
                  text: 'Sending an email',
                  feedback:
                    'An email must arrive complete and in order, so it travels over a reliable transport.',
                },
              ],
              correct: 'call',
              why: 'Audio or video that arrives late cannot be played anyway, so resending is pointless. Speed matters more than completeness.',
            },
          },
          {
            text: 'TCP is the opposite. It numbers every **byte**, and the receiver acknowledges what it has: `ack=3001` means “I have everything up to byte 3000; send 3001 next”.',
          },
          {
            text: 'The receiver also advertises a **[[window]]**: how many more bytes it can buffer. The sender may have a whole window of data **in flight** before it must wait for an ACK. Watch 1,000-byte segments with a 2,000-byte window.',
            widget: {
              kind: 'table',
              title: 'Sending with a 2,000-byte window',
              columns: ['Segment', 'Bytes', 'Status'],
              rows: [
                { cells: ['1', '1–1000', 'sent'], text: 'Inside the window: send at once.' },
                {
                  cells: ['2', '1001–2000', 'sent'],
                  text: 'Still inside the window: send without waiting for an ACK.',
                },
                {
                  cells: ['3', '2001–3000', 'waiting'],
                  text: 'The window is full: 2,000 bytes are unacknowledged. Segment 3 waits.',
                },
                {
                  cells: ['ACK 2001', '—', 'window slides'],
                  text: 'The ACK confirms bytes 1–2000, so the window slides forward and segment 3 may go.',
                },
              ],
            },
          },
          {
            text: 'If an ACK does not arrive in time, the sender **[[retransmits|retransmission]]** (sends again) the missing data. That is how TCP turns an unreliable network into a reliable stream, at the cost of some delay.',
            check: {
              prompt:
                'Segment 2 (bytes 1001–2000) is lost, but segment 3 arrives. What does the receiver acknowledge?',
              options: [
                { id: 'gap', text: 'ack=1001' },
                {
                  id: 'skip',
                  text: 'ack=3001',
                  feedback:
                    'The receiver cannot confirm past a gap: bytes 1001–2000 are still missing.',
                },
                {
                  id: 'none',
                  text: 'Nothing at all',
                  feedback:
                    'It still answers. The ACK just keeps naming the first byte it is missing.',
                },
              ],
              correct: 'gap',
              why: 'ACKs are cumulative: they name the first missing byte, 1001, until segment 2 is resent.',
            },
          },
          {
            text: 'See both side by side. A laptop first asks a DNS server for the address of `shop.lab` (UDP), then loads the shop’s web page (TCP). Count the packets before the real data starts.',
            widget: {
              kind: 'scenario',
              title: 'UDP question, TCP conversation',
              scenario: {
                seed: 461,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw1',
                    name: 'SW1',
                  },
                  {
                    kind: 'host',
                    id: 'laptop',
                    ip: '10.63.0.10/24',
                    dns: '10.63.0.53',
                  },
                  {
                    kind: 'host',
                    id: 'dns1',
                    ip: '10.63.0.53/24',
                    services: [
                      {
                        kind: 'dns',
                        records: {
                          'shop.lab': '10.63.0.80',
                        },
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'shop',
                    ip: '10.63.0.80/24',
                    services: [
                      {
                        kind: 'http',
                        body: 'Welcome to the shop',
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
                    a: 'dns1:eth0',
                    b: 'sw1:Fa0/2',
                  },
                  {
                    a: 'shop:eth0',
                    b: 'sw1:Fa0/3',
                  },
                ],
              },
              beats: [
                {
                  device: 'laptop',
                  command: 'nslookup shop.lab',
                  caption:
                    'After ARP, exactly two packets: the question (`UDP, DNS query ... shop.lab`) to port 53, and the answer with `10.63.0.80`. No handshake, no ACK, no goodbye.',
                },
                {
                  device: 'laptop',
                  command: 'curl http://10.63.0.80/',
                  caption:
                    'TCP needs more: SYN, SYN-ACK and ACK first. Only then the request travels (`length 73`: 73 bytes of data), each part is acknowledged, and both sides say goodbye with FIN. More packets, but nothing gets lost without being noticed.',
                },
              ],
            },
          },
          {
            text: '**Recap.** **UDP** sends each message once: fast and light, with no handshake and no recovery. It fits DNS, DHCP, voice and games. **TCP** numbers every byte, acknowledges what arrives and sends again what is lost, using a **window** to limit how much can be unacknowledged. It fits files, web pages and email.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-udp-tcp',
        conceptId: 'w4-udp',
        title: 'Try it: UDP and TCP on the same network',
        objective:
          'A laptop uses a DNS server (UDP) and a web shop (TCP). Look at what each server listens on, then use both.',
        scenario: {
          seed: 462,
          devices: [
            {
              kind: 'switch',
              id: 'sw1',
              name: 'SW1',
            },
            {
              kind: 'host',
              id: 'laptop',
              ip: '10.63.0.10/24',
              dns: '10.63.0.53',
            },
            {
              kind: 'host',
              id: 'dns1',
              ip: '10.63.0.53/24',
              services: [
                {
                  kind: 'dns',
                  records: {
                    'shop.lab': '10.63.0.80',
                  },
                },
              ],
            },
            {
              kind: 'host',
              id: 'shop',
              ip: '10.63.0.80/24',
              services: [
                {
                  kind: 'http',
                  body: 'Welcome to the shop',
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
              a: 'dns1:eth0',
              b: 'sw1:Fa0/2',
            },
            {
              a: 'shop:eth0',
              b: 'sw1:Fa0/3',
            },
          ],
        },
        consoles: ['laptop', 'dns1', 'shop'],
        tasks: [
          {
            device: 'dns1',
            command: 'ss -ul',
            why: 'On the DNS server: which UDP ports are open? (`-u` means UDP, `-l` means listening.)',
            explain:
              'One line: `udp UNCONN 0.0.0.0:53`. Port 53 is DNS. The state is UNCONN (not connected), not LISTEN: UDP has no connections at all.',
            accept: ['ss -lu', 'ss -u -l'],
          },
          {
            device: 'shop',
            command: 'ss -tl',
            why: 'On the shop server: which TCP ports listen?',
            explain:
              'One line: `tcp LISTEN 0.0.0.0:80`. The web server waits for TCP connections on port 80.',
            accept: ['ss -lt', 'ss -t -l'],
          },
          {
            device: 'laptop',
            command: 'nslookup shop.lab',
            why: 'Ask the DNS server for the shop’s address. This is one UDP question and one UDP answer.',
            explain:
              '`Server: 10.63.0.53` is the DNS server that answered, on port 53 (`#53`). `Name: shop.lab`, `Address: 10.63.0.80`: the address you asked for.',
          },
          {
            device: 'laptop',
            command: 'curl http://shop.lab/',
            why: 'Now load the page by name. curl first asks DNS (UDP), then opens a TCP connection to port 80.',
            explain:
              'The page text comes back: “Welcome to the shop”. Two transports worked together: UDP to find the address, TCP to carry the page safely.',
          },
        ],
      },
      {
        kind: 'worked-example',
        id: 'worked-window',
        conceptId: 'w4-udp',
        title: 'How much can be in flight?',
        problem:
          'A receiver advertises a window of 4,000 bytes. The sender uses 1,000-byte segments.',
        lines: [
          { kind: 'shown', text: 'Window ÷ segment size = 4,000 ÷ 1,000' },
          {
            kind: 'blank',
            prompt: 'How many segments may be unacknowledged at once?',
            answer: { type: 'number', value: 4 },
          },
          {
            kind: 'shown',
            text: 'The receiver’s buffer fills and it advertises a window of 0.',
            why: 'A zero window tells the sender to pause.',
          },
          {
            kind: 'blank',
            prompt: 'How many new bytes may the sender send now?',
            answer: {
              type: 'number',
              value: 0,
              misconceptions: [
                {
                  match: ['1000'],
                  feedback: 'The window is the limit, whatever the segment size.',
                },
              ],
            },
          },
        ],
        hints: [
          'The window is counted in bytes.',
          'Divide the window by the segment size.',
          'A window of zero means the receiver has no room.',
        ],
      },
      {
        kind: 'question',
        id: 'q-choose',
        conceptId: 'w4-udp',
        prompt: 'Which of these is the best fit for TCP rather than UDP?',
        answer: {
          type: 'choice',
          correct: 'file',
          options: [
            {
              id: 'voice',
              text: 'A live video call',
              feedback: 'Live media prefers fresh data over complete data.',
            },
            { id: 'file', text: 'Downloading a software update' },
            {
              id: 'dns',
              text: 'A single DNS lookup',
              feedback: 'One small query and answer: the handshake would cost more than the data.',
            },
          ],
        },
        hints: [
          'Which one is useless if a single byte is missing?',
          'Which one can tolerate a few lost packets?',
          'TCP guarantees complete, ordered delivery.',
        ],
        explanation:
          'A software update must arrive complete and unaltered, so TCP’s reliability is worth its overhead. Live media and single lookups are better served by UDP.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Compare TCP and UDP, and explain what the TCP window is for.',
        rubric: [
          {
            idea: 'TCP is connection-based and reliable (handshake, ACKs, retransmission)',
            keywords: ['reliable', 'retransmi', 'acknowledg', 'handshake'],
          },
          {
            idea: 'UDP has no connection and no recovery, but less overhead',
            keywords: ['no handshake', 'connectionless', 'no acknowledg', 'overhead', 'faster'],
          },
          {
            idea: 'The window limits unacknowledged data to what the receiver can buffer',
            keywords: ['window', 'buffer', 'in flight', 'flow control'],
          },
        ],
        modelAnswer:
          'TCP opens a connection with a handshake, numbers every byte, acknowledges what arrives and retransmits what is lost, so data arrives complete and in order. UDP just sends datagrams with ports and a checksum: no connection, no acknowledgements, no recovery, but very little overhead. The TCP window is the receiver telling the sender how many unacknowledged bytes it may have in flight, so a fast sender cannot overflow a slow receiver.',
      },
    ],
  },
  {
    id: 'w4-m4-boss-resets',
    worldId: 'w4',
    title: 'Boss: The Mystery Resets',
    summary: 'The payroll server sometimes refuses connections. Find the impostor.',
    minutes: 30,
    goals: [
      'You will be able to find out which machine really answered a connection.',
      'You will be able to spot a duplicate IP address with `ip neigh` and `ip addr`.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-resets',
        conceptId: 'w4-tcp',
        title: 'Who sent the RST?',
        cards: [
          {
            text: 'Here is a confusing kind of fault: a server works, then refuses, then works again, and its owners swear nothing changed. Often the server is fine, and **another machine** is answering in its place. In this boss mission you learn to find out which machine really answered.',
          },
          {
            text: 'Remember from World 1: on a local network, your PC sends frames to a MAC address, and it learns which MAC belongs to an IP address by asking with ARP. Now imagine two machines that were given the **same IP address**. Both answer the ARP question. Your PC believes whichever answer it heard last.',
          },
          {
            text: '“Refused” means your client received a **RST**. So the real question is not “why is the server refusing?” but **which machine actually sent that RST**.',
            check: {
              prompt: '`nc` to 10.0.0.80 port 80 says “connection refused”. What does that prove?',
              options: [
                { id: 'rst', text: 'Some host answered the SYN with a RST' },
                {
                  id: 'crash',
                  text: 'The web server crashed',
                  feedback:
                    'That would explain it, but so would any other machine that answered for that address. A refusal proves less than that.',
                },
                {
                  id: 'firewall',
                  text: 'A firewall dropped the SYN',
                  feedback:
                    'A dropped SYN gets no answer at all, which ends in a timeout, not a refusal.',
                },
              ],
              correct: 'rst',
              why: 'Refused only means a RST came back. Which machine sent it is what you have to find out.',
            },
          },
          {
            text: 'On a LAN (local area network), your PC sends frames to a **[[MAC address|mac address]]** that it learned with ARP. `ip neigh` shows the **[[ARP cache|arp cache]]**: the MAC your PC currently believes owns each IP. If that belief changes, your frames go to a different machine.',
          },
          {
            text: 'Collect evidence from every machine and compare what each one says about itself with what the clients believe.',
            widget: {
              kind: 'table',
              title: 'Which tool answers which question',
              columns: ['Tool', 'Question it answers'],
              rows: [
                {
                  cells: ['nc', 'Does the port answer, and how?'],
                  text: 'Connected, refused, or timed out.',
                },
                {
                  cells: ['curl', 'Does the web page come back?'],
                  text: 'Tests the whole HTTP exchange, not just the handshake.',
                },
                {
                  cells: ['ss -tl', 'Is a service listening on this machine?'],
                  text: 'Run it on the machine itself, not from a client.',
                },
                {
                  cells: ['ip neigh', 'Which MAC does this machine use for an IP?'],
                  text: 'The ARP cache, from World 1.',
                },
                {
                  cells: ['ip addr', 'Which IPs and MAC does this machine really have?'],
                  text: 'The ground truth for each machine.',
                },
              ],
            },
          },
          {
            text: 'Watch it happen. Two machines share `10.64.0.80`: a web server and a security camera. pc1 wants the web page. Watch who answers ARP, and who then answers the SYN.',
            widget: {
              kind: 'scenario',
              title: 'Two machines, one address',
              scenario: {
                seed: 404,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw1',
                    name: 'SW1',
                  },
                  {
                    kind: 'host',
                    id: 'pc1',
                    ip: '10.64.0.10/24',
                  },
                  {
                    kind: 'host',
                    id: 'web',
                    ip: '10.64.0.80/24',
                    services: [
                      {
                        kind: 'http',
                        body: '<h1>Timesheets</h1>',
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'camera',
                    ip: '10.64.0.80/24',
                    services: [
                      {
                        kind: 'tcp',
                        port: 554,
                        name: 'rtsp',
                      },
                    ],
                  },
                ],
                links: [
                  {
                    a: 'pc1:eth0',
                    b: 'sw1:Fa0/1',
                  },
                  {
                    a: 'web:eth0',
                    b: 'sw1:Fa0/2',
                    latencyMs: 5,
                  },
                  {
                    a: 'camera:eth0',
                    b: 'sw1:Fa0/3',
                  },
                ],
              },
              beats: [
                {
                  device: 'pc1',
                  command: 'nc -z 10.64.0.80 80',
                  caption:
                    'pc1 asks “who has 10.64.0.80?”. The camera answers first, so pc1 sends its SYN to the camera’s MAC. The camera has nothing on port 80 and answers **RST**: “Connection refused”. The web server’s ARP answer arrives a moment later and replaces the entry.',
                },
                {
                  device: 'pc1',
                  command: 'ip neigh',
                  caption:
                    'pc1’s ARP cache now holds the web server’s MAC (`ba:59:…`), because that answer came last. The next try will reach the real server. This is why the fault comes and goes.',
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
            text: '**Recap.** “Connection refused” only proves that **some** machine sent a RST. When a healthy server refuses now and then, compare the MAC in `ip neigh` on the client with the MAC in `ip addr` on each suspect. Two machines with the same IP address take turns answering. The fix is to give the impostor its own address, then clear the client’s ARP cache.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-who-answers',
        conceptId: 'w4-tcp',
        title: 'Try it: who really answered?',
        objective:
          'pc1 cannot reach the timesheet web server at 10.64.0.80. The server team says it runs fine. Collect evidence and find out who answers for that address. (Investigate only: you fix the real case in the challenge.)',
        scenario: {
          seed: 404,
          devices: [
            {
              kind: 'switch',
              id: 'sw1',
              name: 'SW1',
            },
            {
              kind: 'host',
              id: 'pc1',
              ip: '10.64.0.10/24',
            },
            {
              kind: 'host',
              id: 'web',
              ip: '10.64.0.80/24',
              services: [
                {
                  kind: 'http',
                  body: '<h1>Timesheets</h1>',
                },
              ],
            },
            {
              kind: 'host',
              id: 'camera',
              ip: '10.64.0.80/24',
              services: [
                {
                  kind: 'tcp',
                  port: 554,
                  name: 'rtsp',
                },
              ],
            },
          ],
          links: [
            {
              a: 'pc1:eth0',
              b: 'sw1:Fa0/1',
            },
            {
              a: 'web:eth0',
              b: 'sw1:Fa0/2',
              latencyMs: 5,
            },
            {
              a: 'camera:eth0',
              b: 'sw1:Fa0/3',
            },
          ],
        },
        consoles: ['pc1', 'web', 'camera'],
        tasks: [
          {
            device: 'pc1',
            command: 'nc -z 10.64.0.80 80',
            why: 'First, the symptom: does port 80 answer?',
            explain:
              '“Connection refused”: some machine answered the SYN with a RST. But which one?',
          },
          {
            device: 'pc1',
            command: 'ip neigh',
            why: 'Which MAC address does pc1 use for 10.64.0.80 right now?',
            explain:
              'One line: `10.64.0.80 ... lladdr ba:59:42:49:f6:04`. Remember this MAC. The entry changed after the attempt: a second ARP answer arrived late and replaced the first one.',
            accept: ['ip n', 'ip neighbor', 'ip neighbour'],
          },
          {
            device: 'web',
            command: 'ip addr',
            why: 'Ground truth on the web server: what address and MAC does it really have?',
            explain:
              '`inet 10.64.0.80/24` and `link/ether ba:59:42:49:f6:04`. This is the MAC pc1 holds now.',
            accept: ['ip a', 'ip address'],
          },
          {
            device: 'camera',
            command: 'ip addr',
            why: 'Check the camera too.',
            explain:
              'The camera also has `inet 10.64.0.80/24`, with a different MAC, `d2:49:71:c5:bc:87`. Two machines, one IP address. The refused attempt went to the camera, which has no web server.',
            accept: ['ip a', 'ip address'],
          },
          {
            device: 'pc1',
            command: 'nc -z 10.64.0.80 80',
            why: 'Try again now that pc1’s cache points at the web server.',
            explain:
              '“succeeded!”: this time the SYN reached the real web server. It works or fails depending on which ARP answer pc1 heard last: a duplicate IP address.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-intermittent',
        conceptId: 'w4-tcp',
        prompt:
          'Two machines share one IP address. Why does the problem come and go instead of failing every time?',
        answer: {
          type: 'choice',
          correct: 'arp',
          options: [
            {
              id: 'arp',
              text: 'The client’s ARP entry for that address keeps switching between the two MACs',
            },
            {
              id: 'load',
              text: 'The payroll server was overloaded at times',
              feedback: 'An overloaded server is slow; it does not send resets from another MAC.',
            },
            {
              id: 'switch',
              text: 'The switch was broken',
              feedback: 'The switch delivered every frame to the MAC it was addressed to.',
            },
          ],
        },
        hints: [
          'What did `ip neigh` show in the Try it, before and after the first attempt?',
          'Both machines answer ARP requests for the same address.',
          'An ARP reply overwrites the cached entry.',
        ],
        explanation:
          'Both hosts answer ARP for the same address, and each reply overwrites the client’s cache. Depending on which one answered last, the client talks to the real server or to the impostor, which resets the connection. A duplicate IP address is a classic cause of intermittent faults — and the same trick, done on purpose, is ARP spoofing.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Write a root-cause report for the Try it: the symptom, the evidence, the cause, and the fix you would apply.',
        rubric: [
          {
            idea: 'Symptom: intermittent connection refused (RST)',
            keywords: ['refused', 'rst', 'reset', 'intermittent'],
          },
          {
            idea: 'Evidence: the MAC in the ARP cache matched a different machine at different times',
            keywords: ['mac', 'ip neigh', 'arp'],
          },
          {
            idea: 'Cause: the camera was configured with the server’s IP (duplicate address)',
            keywords: ['duplicate', 'same ip', 'same address', 'camera'],
          },
          {
            idea: 'Fix: give the camera its own address and flush the client’s ARP cache',
            keywords: ['ip addr', 'new address', 'own address', 'flush'],
          },
        ],
        modelAnswer:
          'pc1 got “Connection refused” from 10.64.0.80 on port 80, then later succeeded. ip addr showed that both the web server and the camera had 10.64.0.80, with different MACs, and ip neigh on pc1 showed the MAC for that address changing. When pc1’s cache pointed at the camera, the camera answered the SYN with a RST because nothing listens on port 80 there. The fix: give the camera its own free address (ip addr del, then ip addr add on the camera) and clear pc1’s cache with ip neigh flush all.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-resets',
        conceptId: 'w4-tcp',
        title: 'Unmask the impostor',
        objective:
          'Make the payroll service on 10.0.0.80 reliably reachable from pc1, and the printer reachable at its planned address. Do not change the payroll server.',
        scenario: {
          seed: 54,
          devices: [
            { kind: 'switch', id: 'sw1', name: 'SW-FINANCE' },
            { kind: 'host', id: 'pc1', ip: '10.0.0.10/24' },
            {
              kind: 'host',
              id: 'payroll',
              ip: '10.0.0.80/24',
              services: [{ kind: 'http', body: '<h1>Payroll</h1>' }],
            },
            {
              kind: 'host',
              id: 'printer',
              ip: '10.0.0.80/24',
              services: [{ kind: 'tcp', port: 9100, name: 'jetdirect' }],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'payroll:eth0', b: 'sw1:Fa0/2', latencyMs: 5 },
            { a: 'printer:eth0', b: 'sw1:Fa0/3' },
          ],
        },
        consoles: ['pc1', 'payroll', 'printer', 'sw1'],
        checks: [
          {
            type: 'host-address',
            host: 'printer',
            cidr: '10.0.0.90/24',
            description: 'The printer uses the address from the plan',
          },
          {
            type: 'tcp-port',
            from: 'pc1',
            to: '10.0.0.80',
            port: 80,
            expect: 'open',
            description: 'pc1 can connect to the payroll service',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '10.0.0.80',
            contains: 'Payroll',
            description: 'pc1 loads the payroll page',
          },
          {
            type: 'tcp-port',
            from: 'pc1',
            to: '10.0.0.90',
            port: 9100,
            expect: 'open',
            description: 'pc1 can reach the printer’s print port',
          },
        ],
        hints: [
          'Try `nc -z 10.0.0.80 80` on pc1 a few times, and look at `ip neigh` after each try. Which MAC address does pc1 have for 10.0.0.80? Compare it with `ip addr` on the payroll server and on the printer.',
          'Two machines claim 10.0.0.80. Whichever answers ARP last wins pc1’s cache, so connections go to the printer at times, and the printer has nothing on port 80. Move the printer to its planned address.',
          'On the printer, delete the old address and add 10.0.0.90/24 on eth0. Then clear pc1’s neighbour cache so it forgets the printer’s MAC.',
        ],
        solution: [
          { device: 'printer', command: 'ip addr del 10.0.0.80/24 dev eth0' },
          { device: 'printer', command: 'ip addr add 10.0.0.90/24 dev eth0' },
          { device: 'pc1', command: 'ip neigh flush all' },
        ],
        difficulty: 'hard',
        tags: ['arp', 'tcp', 'troubleshooting'],
        minutes: 25,
        story:
          'Incident #430: Finance says the payroll web server at 10.0.0.80 “sometimes refuses connections, then works again”. The server team says the service never stopped. One more fact: a new network printer was installed on the same network this morning. The address plan says the printer should be 10.0.0.90.',
        start:
          'Start on pc1: run `nc -z 10.0.0.80 80`, then `ip neigh`. Write down the MAC address pc1 uses for 10.0.0.80. Then run `ip addr` on the payroll server and on the printer.',
        writeup:
          'The printer was configured with the payroll server’s IP, 10.0.0.80. pc1’s ARP entry flipped between the two MACs (`ip neigh`), and when it pointed at the printer, the printer answered the TCP SYN with a RST because nothing listened there. Moving the printer to its planned address (`ip addr del 10.0.0.80/24` and `ip addr add 10.0.0.90/24` on the printer) and flushing pc1’s stale cache (`ip neigh flush all`) restores the service. Lesson: duplicate IPs cause intermittent, misleading symptoms; check ARP when a healthy server seems to reset connections.',
      },
    ],
  },
];
