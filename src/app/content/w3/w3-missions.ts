import { Concept, Mission } from '../../learning/mission.model';

/**
 * World 3 — Routing: how a router picks a path (longest prefix match), static and default routes,
 * the ideas behind OSPF and BGP, and a boss mission that hunts a routing loop and a black hole.
 * The simulator routes statically, so OSPF and BGP are taught through concepts and questions.
 */

export const W3_CONCEPTS: readonly Concept[] = [
  {
    id: 'w3-lookup',
    worldId: 'w3',
    title: 'Route lookup and longest prefix match',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w3-lookup-r1',
        conceptId: 'w3-lookup',
        prompt:
          'A router has routes for 10.0.0.0/8, 10.20.0.0/16 and 0.0.0.0/0. Which route does it use for a packet to 10.20.5.9?',
        answer: {
          type: 'choice',
          correct: 'r16',
          options: [
            {
              id: 'r8',
              text: '10.0.0.0/8',
              feedback: 'It matches, but another matching route is more specific.',
            },
            { id: 'r16', text: '10.20.0.0/16' },
            {
              id: 'r0',
              text: '0.0.0.0/0',
              feedback: 'The default route is only used when nothing more specific matches.',
            },
          ],
        },
        hints: [
          'Which of the three routes contain 10.20.5.9 at all?',
          'Among matching routes, the router prefers the one with the most network bits.',
          'Compare the prefix lengths of the routes that match.',
        ],
        explanation:
          'All three match, but /16 is longer (more specific) than /8 and /0. Longest prefix match picks 10.20.0.0/16.',
      },
      {
        kind: 'question',
        id: 'w3-lookup-r2',
        conceptId: 'w3-lookup',
        prompt:
          'A router has no route that matches a packet’s destination and no default route. What does it do with the packet?',
        answer: {
          type: 'choice',
          correct: 'drop',
          options: [
            {
              id: 'flood',
              text: 'Sends it out of every interface',
              feedback: 'That is what a switch does with unknown MACs. Routers never flood.',
            },
            { id: 'drop', text: 'Drops it and may send back an ICMP “network unreachable”' },
            {
              id: 'back',
              text: 'Returns it to the sender unchanged',
              feedback: 'Routers do not bounce packets back as they are.',
            },
          ],
        },
        hints: [
          'A router only forwards along routes it has.',
          'Unknown destinations are not guessed at.',
          'Think of the error message ping shows in that case.',
        ],
        explanation:
          'With no matching route the packet has nowhere to go: the router drops it and usually reports “destination net unreachable” to the sender.',
      },
    ],
  },
  {
    id: 'w3-static',
    worldId: 'w3',
    title: 'Static and default routes',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w3-static-r1',
        conceptId: 'w3-static',
        prompt: 'Which network and mask make a default route on IOS?',
        answer: {
          type: 'choice',
          correct: 'zeros',
          options: [
            { id: 'zeros', text: '0.0.0.0 0.0.0.0' },
            {
              id: 'ones',
              text: '255.255.255.255 255.255.255.255',
              feedback: 'That would match a single address, not everything.',
            },
            {
              id: 'lan',
              text: 'The LAN network with mask 255.255.255.0',
              feedback: 'That is a route for one /24, not for “everything else”.',
            },
          ],
        },
        hints: [
          'A default route must match every possible destination.',
          'A mask with no network bits matches anything.',
          'How many network bits does a /0 have?',
        ],
        explanation:
          '0.0.0.0/0 has zero network bits, so it matches every address. Being the shortest prefix, it is used only when nothing else matches.',
      },
      {
        kind: 'question',
        id: 'w3-static-r2',
        conceptId: 'w3-static',
        prompt:
          'Host A reaches host B across two routers, but B’s replies never arrive. Pings from A get no reply at all. What is the most likely missing piece?',
        answer: {
          type: 'choice',
          correct: 'return',
          options: [
            {
              id: 'arp',
              text: 'A’s ARP cache',
              feedback: 'A only ARPs for its gateway, and that clearly works.',
            },
            { id: 'return', text: 'A route back to A’s network on the far router' },
            {
              id: 'mac',
              text: 'B’s MAC address on A’s router',
              feedback: 'Routers never need MACs of hosts that are not on their own segments.',
            },
          ],
        },
        hints: [
          'A conversation needs a path in both directions.',
          'Each router decides only from its own table.',
          'Who has to know where A’s network is for the reply to come back?',
        ],
        explanation:
          'Routing is decided hop by hop, in each direction separately. If the router near B has no route to A’s network, the replies die there.',
      },
    ],
  },
  {
    id: 'w3-dynamic',
    worldId: 'w3',
    title: 'Dynamic routing: OSPF and BGP',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w3-dynamic-r1',
        conceptId: 'w3-dynamic',
        prompt: 'OSPF picks between two paths to the same network. Which one wins?',
        answer: {
          type: 'choice',
          correct: 'cost',
          options: [
            { id: 'cost', text: 'The path with the lowest total cost' },
            {
              id: 'hops',
              text: 'The path with the fewest routers',
              feedback: 'Hop count is what old RIP used. OSPF adds up link costs.',
            },
            {
              id: 'first',
              text: 'The path it learned first',
              feedback: 'OSPF recomputes the best path whenever the topology changes.',
            },
          ],
        },
        hints: [
          'OSPF gives every link a number based on its bandwidth.',
          'Faster links have smaller numbers.',
          'It adds up those numbers along each path.',
        ],
        explanation:
          'OSPF is a link-state protocol: every router knows the whole map, and each link has a cost (by default from its bandwidth). The path with the lowest total cost wins.',
      },
      {
        kind: 'question',
        id: 'w3-dynamic-r2',
        conceptId: 'w3-dynamic',
        prompt: 'What is BGP mainly used for?',
        answer: {
          type: 'choice',
          correct: 'between',
          options: [
            {
              id: 'inside',
              text: 'Finding the fastest path inside one company network',
              feedback: 'That is the job of an interior protocol such as OSPF.',
            },
            { id: 'between', text: 'Exchanging routes between organisations (autonomous systems)' },
            {
              id: 'addresses',
              text: 'Handing out IP addresses to hosts',
              feedback: 'That is DHCP, which you will meet in World 5.',
            },
          ],
        },
        hints: [
          'BGP is the routing protocol of the internet as a whole.',
          'The internet is made of many independently run networks.',
          'Each of those networks has its own AS number.',
        ],
        explanation:
          'BGP connects autonomous systems (ISPs, clouds, large companies). It chooses paths by policy and AS path, not by speed, which is why a wrong BGP announcement can reroute traffic for half the internet.',
      },
    ],
  },
];

export const W3_MISSIONS: readonly Mission[] = [
  {
    id: 'w3-m1-lookup',
    worldId: 'w3',
    title: 'Reading the Routing Table',
    summary: 'How a router chooses where every packet goes: longest prefix match.',
    minutes: 15,
    goals: [
      'You will be able to read a router’s routing table, line by line.',
      'You will be able to pick the route a router uses when several routes match.',
      'You will be able to explain what TTL is and why every router lowers it.',
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-stale-route',
        conceptId: 'w3-lookup',
        title: 'The route that wins',
        objective:
          'HQ must reach the order app at 10.20.5.10 in the new data centre again, and mail in the same data centre must keep working.',
        scenario: {
          seed: 331,
          devices: [
            { kind: 'host', id: 'pc1', ip: '10.3.1.10/24', gateway: '10.3.1.1' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1-HQ',
              interfaces: {
                'Gi0/0': { ip: '10.3.1.1/24' },
                'Gi0/1': { ip: '172.16.0.1/30' },
                'Gi0/2': { ip: '172.16.9.1/30' },
              },
              routes: [
                { network: '10.20.0.0/16', via: '172.16.0.2' },
                { network: '10.20.5.0/24', via: '172.16.9.2' },
              ],
            },
            {
              kind: 'router',
              id: 'r2',
              name: 'R2-DC-NEW',
              interfaces: {
                'Gi0/0': { ip: '172.16.0.2/30' },
                'Gi0/1': { ip: '10.20.5.1/24' },
                'Gi0/2': { ip: '10.20.1.1/24' },
              },
              routes: [{ network: '10.3.1.0/24', via: '172.16.0.1' }],
            },
            {
              kind: 'router',
              id: 'r3',
              name: 'R3-DC-OLD',
              interfaces: { 'Gi0/0': { ip: '172.16.9.2/30' } },
            },
            {
              kind: 'host',
              id: 'app',
              name: 'orders',
              ip: '10.20.5.10/24',
              gateway: '10.20.5.1',
              services: [{ kind: 'http', body: '<h1>Orders</h1>' }],
            },
            {
              kind: 'host',
              id: 'mail',
              ip: '10.20.1.25/24',
              gateway: '10.20.1.1',
              services: [{ kind: 'tcp', port: 25, name: 'smtp', banner: '220 mail ESMTP' }],
            },
          ],
          links: [
            { a: 'pc1:eth0', b: 'r1:Gi0/0' },
            { a: 'r1:Gi0/1', b: 'r2:Gi0/0' },
            { a: 'r1:Gi0/2', b: 'r3:Gi0/0' },
            { a: 'r2:Gi0/1', b: 'app:eth0' },
            { a: 'r2:Gi0/2', b: 'mail:eth0' },
          ],
        },
        consoles: ['pc1', 'r1', 'r2', 'r3'],
        checks: [
          {
            type: 'reach',
            from: 'pc1',
            to: '10.20.5.10',
            description: 'pc1 reaches the order app',
          },
          {
            type: 'http',
            from: 'pc1',
            to: '10.20.5.10',
            contains: 'Orders',
            description: 'pc1 loads the order app',
          },
          {
            type: 'tcp-port',
            from: 'pc1',
            to: '10.20.1.25',
            port: 25,
            expect: 'open',
            description: 'pc1 still reaches the mail server',
          },
        ],
        hints: [
          'Mail and orders live in the same data centre, yet only one works. Trace the path to each one from pc1 and compare.',
          'R1 has two routes that both match 10.20.5.10. A router always picks the longest matching prefix, however old that route is. Where does that route send the traffic?',
          'The /24 route towards the old data-centre router is left over from before the migration. Remove it, and the /16 route to the new data centre takes over.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'no ip route 10.20.5.0 255.255.255.0 172.16.9.2' },
        ],
        difficulty: 'medium',
        tags: ['routing', 'troubleshooting'],
        minutes: 15,
        story:
          'Change CHG-331 moved the order app to the new data centre last month. This morning the old data-centre router was powered on again for a decommissioning test, and since then HQ cannot reach orders. Mail, in the same new data centre, works fine.',
        start:
          'On pc1, run traceroute to the order app and to the mail server. Which router does each path go through?',
        writeup:
          'R1 held two routes covering the app: 10.20.0.0/16 towards the new data centre and an older, more specific 10.20.5.0/24 towards the old one. Longest prefix match always prefers the /24, so orders traffic went to R3-DC-OLD, which no longer knows that network and drops it. Removing the stale route with `no ip route 10.20.5.0 255.255.255.0 172.16.9.2` lets the /16 carry the traffic to the new data centre. Lesson: after a migration, delete the old specific routes, because a summary route can never beat them.',
      },
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-lookup',
        conceptId: 'w3-lookup',
        title: 'How a router picks a route',
        cards: [
          {
            text: 'You open a website and the page appears in a second, even if the server is on another continent. On the way, your request passes through 10 or 20 **[[routers|router]]**. Each one makes one quick decision: where should this packet go next? In this mission you learn how that decision is made.',
          },
          {
            text: 'For every packet, a router reads the **destination address**: the IP address the packet is going to. Then it asks one question: which of my routes fits this address best? The winning route says which cable to send the packet out of. For a far-away network, it also names the router to hand the packet to next: the **[[next-hop|next hop]]**.',
          },
          {
            text: 'Routes live in the **[[routing table]]**. On IOS, `show ip route` prints it, and each line starts with a code that says where the route came from. Build a small table row by row.',
            widget: {
              kind: 'table',
              title: 'A routing table',
              columns: ['Code', 'Network', 'Via'],
              rows: [
                {
                  cells: ['C', '10.1.0.0/24', 'Gi0/0 (directly connected)'],
                  text: '**C** = connected: a network on one of the router’s own interfaces. The router learns it by itself as soon as the interface has an address.',
                },
                {
                  cells: ['L', '10.1.0.1/32', 'Gi0/0 (the router itself)'],
                  text: '**L** = local: the router’s own address on that interface. A /32 matches exactly one address.',
                },
                {
                  cells: ['S', '10.0.0.0/8', 'via 10.0.12.2'],
                  text: '**S** = static: typed in by an administrator. Anything in 10.0.0.0/8 is handed to the next-hop router 10.0.12.2.',
                },
                {
                  cells: ['S*', '0.0.0.0/0', 'via 203.0.113.1'],
                  text: '**S*** = the default route. A /0 matches every address, so it catches whatever nothing else matches.',
                },
              ],
            },
          },
          {
            text: 'A route **matches** when the destination’s first N bits equal the route’s network bits, where N is the prefix length. With /8 only the first octet has to match; with /24, the first three. Slide the prefix to /24 and watch which network 10.1.0.77 falls into.',
            widget: { kind: 'subnet', address: '10.1.0.77', prefix: 8, target: 24 },
          },
          {
            text: 'Often several routes match. The router then picks the **longest prefix**: the route with the most network bits describes the smallest, most precise group of addresses. This rule is **[[longest prefix match]]**, and the order the routes were typed in does not matter.',
            check: {
              prompt:
                'Routes: 10.0.0.0/8, 10.1.0.0/16, 10.1.0.0/24 and 0.0.0.0/0. Which one is used for 10.1.0.77?',
              options: [
                {
                  id: 'r8',
                  text: '10.0.0.0/8',
                  feedback: 'It matches, but other matching routes have more network bits.',
                },
                {
                  id: 'r16',
                  text: '10.1.0.0/16',
                  feedback:
                    'It matches, but there is a matching route with even more network bits.',
                },
                { id: 'r24', text: '10.1.0.0/24' },
                {
                  id: 'r0',
                  text: '0.0.0.0/0',
                  feedback: 'The default route matches everything, so it is only the last resort.',
                },
              ],
              correct: 'r24',
              why: 'All four contain 10.1.0.77. /24 is the longest prefix, so 10.1.0.0/24 wins.',
            },
          },
          {
            text: 'If **no route matches** and there is no default route, the router **drops** the packet. It usually sends a short error message back to the sender: an ICMP “destination unreachable”. (ICMP, the Internet Control Message Protocol, is how networks report errors. `ping` uses it too.) Routers never flood packets the way switches flood unknown frames.',
          },
          {
            text: 'Every router along the path repeats the same lookup on its own, and lowers the packet’s **[[TTL|ttl]]** (time to live) by one. Step through a packet’s trip.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc1', 'R1', 'R2', 'server'],
              hops: [
                {
                  at: 0,
                  label: 'Off to the gateway',
                  text: 'The server is on another network, so pc1 sends the packet to its **[[default gateway]]**, R1. The destination IP stays the server’s address the whole way.',
                },
                {
                  at: 1,
                  label: 'R1 looks up',
                  text: 'R1’s longest matching route points at R2. R1 lowers the TTL by one and forwards the packet.',
                },
                {
                  at: 2,
                  label: 'R2 looks up',
                  text: 'For R2 the server’s network is **connected**, so no next hop is needed: R2 delivers the packet straight onto that LAN.',
                },
                {
                  at: 3,
                  label: 'Delivered',
                  text: 'Each router made its own decision. No router knows the whole path, only the next step.',
                },
              ],
            },
          },
          {
            text: 'Now watch it happen in a real network. **pc1** pings a server on another network, through two routers. Before you press play, look at R1’s routing table on the right. Then follow the packet: every router looks it up and hands it on.',
            widget: {
              kind: 'scenario',
              title: 'One packet, two routers',
              scenario: {
                seed: 331,
                devices: [
                  {
                    kind: 'host',
                    id: 'pc1',
                    ip: '10.30.1.10/24',
                    gateway: '10.30.1.1',
                  },
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.30.1.1/24',
                      },
                      'Gi0/1': {
                        ip: '10.30.12.1/30',
                      },
                    },
                    routes: [
                      {
                        network: '10.30.2.0/24',
                        via: '10.30.12.2',
                      },
                    ],
                  },
                  {
                    kind: 'router',
                    id: 'r2',
                    name: 'R2',
                    interfaces: {
                      'Gi0/1': {
                        ip: '10.30.12.2/30',
                      },
                      'Gi0/0': {
                        ip: '10.30.2.1/24',
                      },
                    },
                    routes: [
                      {
                        network: '10.30.1.0/24',
                        via: '10.30.12.1',
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'srv',
                    ip: '10.30.2.50/24',
                    gateway: '10.30.2.1',
                  },
                ],
                links: [
                  {
                    a: 'pc1:eth0',
                    b: 'r1:Gi0/0',
                  },
                  {
                    a: 'r1:Gi0/1',
                    b: 'r2:Gi0/1',
                  },
                  {
                    a: 'r2:Gi0/0',
                    b: 'srv:eth0',
                  },
                ],
              },
              beats: [
                {
                  device: 'r1',
                  command: 'show ip route',
                  caption:
                    'R1’s routing table. Each **C** line is a network on one of R1’s own cables. Each **L** line is R1’s own address. The **S** line says: to reach `10.30.2.0/24`, hand packets to `10.30.12.2`, which is R2.',
                },
                {
                  device: 'pc1',
                  command: 'ping -c 1 10.30.2.50',
                  caption:
                    'First pc1 asks for its gateway’s MAC address (ARP, from World 1). Then the ping goes to R1. R1 finds the S route and passes it to R2. The server’s network is on R2’s own cable, so R2 delivers it. Watch the TTL in each summary: 64, then 63, then 62. The reply comes back the same way.',
                },
                {
                  device: 'pc1',
                  command: 'traceroute 10.30.2.50',
                  caption:
                    '`traceroute` sends test packets with TTL 1, then 2, then 3. Each router that sees the TTL reach 0 answers “time exceeded”, which shows its address. Three lines: R1, R2, then the server itself.',
                },
              ],
              watch: [
                {
                  device: 'r1',
                  table: 'routes',
                },
              ],
            },
          },
          {
            text: 'Let’s test the rule on a new case.',
            check: {
              prompt:
                'A router has `192.168.0.0/16` via R2 and `192.168.7.0/24` via R3. A packet arrives for `192.168.7.50`. Where does it go?',
              options: [
                {
                  id: 'r2',
                  text: 'To R2, because that route was configured first',
                  feedback:
                    'The order you type routes in does not matter. Compare how many network bits each route has.',
                },
                {
                  id: 'r3',
                  text: 'To R3',
                },
                {
                  id: 'both',
                  text: 'To both, to be safe',
                  feedback: 'A router sends each packet one way only. It has to choose one route.',
                },
              ],
              correct: 'r3',
              why: 'Both routes contain `192.168.7.50`, but /24 is longer than /16, so it describes a smaller, more precise group of addresses. The longest match wins.',
            },
          },
          {
            text: '**Recap.** A router reads the destination address of each packet and compares it with every route in its routing table. If several routes match, the one with the **longest prefix** wins. If nothing matches and there is no default route, the packet is dropped. Every router on the path does this again, on its own, and lowers the TTL by one.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-read-routes',
        conceptId: 'w3-lookup',
        title: 'Try it: read a routing table',
        objective:
          'Two routers join pc1’s network and a server’s network. Read the routing tables and follow a packet with `ping` and `traceroute`.',
        scenario: {
          seed: 332,
          devices: [
            {
              kind: 'host',
              id: 'pc1',
              ip: '10.30.1.10/24',
              gateway: '10.30.1.1',
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: {
                'Gi0/0': {
                  ip: '10.30.1.1/24',
                },
                'Gi0/1': {
                  ip: '10.30.12.1/30',
                },
              },
              routes: [
                {
                  network: '10.30.2.0/24',
                  via: '10.30.12.2',
                },
              ],
            },
            {
              kind: 'router',
              id: 'r2',
              name: 'R2',
              interfaces: {
                'Gi0/1': {
                  ip: '10.30.12.2/30',
                },
                'Gi0/0': {
                  ip: '10.30.2.1/24',
                },
              },
              routes: [
                {
                  network: '10.30.1.0/24',
                  via: '10.30.12.1',
                },
              ],
            },
            {
              kind: 'host',
              id: 'srv',
              ip: '10.30.2.50/24',
              gateway: '10.30.2.1',
            },
          ],
          links: [
            {
              a: 'pc1:eth0',
              b: 'r1:Gi0/0',
            },
            {
              a: 'r1:Gi0/1',
              b: 'r2:Gi0/1',
            },
            {
              a: 'r2:Gi0/0',
              b: 'srv:eth0',
            },
          ],
        },
        consoles: ['pc1', 'r1', 'r2'],
        tasks: [
          {
            device: 'r1',
            command: 'show ip route',
            why: 'We want to see what R1 knows. This command prints its routing table.',
            explain:
              'Read it line by line. The first lines explain the codes. “Gateway of last resort is not set” means R1 has no default route. Each **C** line is a network on one of R1’s interfaces; each **L** line (/32) is R1’s own address there. The **S** line is a static route: `10.30.2.0/24` is reached via `10.30.12.2`, which is R2.',
            accept: ['sh ip route', 'sh ip ro', 'show ip ro'],
          },
          {
            device: 'pc1',
            command: 'ip route',
            why: 'A computer has a routing table too, a very small one. Where does pc1 send packets for other networks?',
            explain:
              'Two lines. `default via 10.30.1.1` means: anything that is not on my own network goes to R1, my default gateway. The second line is pc1’s own network, reached directly on its network card, `eth0`.',
            accept: ['ip r', 'ip route show'],
          },
          {
            device: 'pc1',
            command: 'ping -c 1 10.30.2.50',
            why: 'Does a packet really reach the server on the other network?',
            explain:
              '`1 received`: the request got there and the reply came back. Look at `ttl=62` in the reply: the server sent it with TTL 64, and two routers each lowered it by one.',
            accept: ['ping 10.30.2.50'],
          },
          {
            device: 'pc1',
            command: 'traceroute 10.30.2.50',
            why: 'Which routers did the packet cross?',
            explain:
              'One line per hop. Line 1 is R1 (`10.30.1.1`). Line 2 is R2, shown with its address on the link to R1 (`10.30.12.2`). Line 3 is the server itself, which means the trace is complete.',
          },
          {
            device: 'r2',
            command: 'show ip route',
            why: 'The reply also needs a way back. Does R2 know where pc1’s network is?',
            explain:
              'Yes: an **S** line for `10.30.1.0/24` via `10.30.12.1`, which is R1. Without this line, the server’s replies would be dropped at R2.',
            accept: ['sh ip route', 'sh ip ro', 'show ip ro'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-ttl',
        conceptId: 'w3-lookup',
        prompt:
          'Every router that forwards a packet lowers its TTL by 1. A packet leaves a host with TTL 64 and crosses 3 routers. What TTL does the destination see?',
        answer: {
          type: 'number',
          value: 61,
          misconceptions: [{ match: ['64'], feedback: 'Each router hop lowers the TTL.' }],
        },
        hints: [
          'The sender itself does not lower the TTL.',
          'Each of the routers in between lowers it once.',
          'Subtract the number of routers from the starting value.',
        ],
        explanation:
          '64 − 3 = 61. The TTL exists so that a packet caught in a routing loop dies instead of circling forever; traceroute uses it to discover each hop.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain to a new colleague how a router decides where to send a packet when several routes match its destination.',
        rubric: [
          {
            idea: 'The router compares the destination with every route',
            keywords: ['match', 'compare', 'table'],
          },
          {
            idea: 'The longest (most specific) prefix wins',
            keywords: ['longest', 'specific', 'most bits'],
          },
          {
            idea: 'The default route is the fallback when nothing else matches',
            keywords: ['default', '0.0.0.0', 'fallback', 'last resort'],
          },
        ],
        modelAnswer:
          'The router checks the destination address against every route in its table. Several may match; it picks the one with the longest prefix, because that describes the smallest, most precise group of addresses. The default route 0.0.0.0/0 matches everything but is the least specific, so it is used only when nothing better matches. If no route matches at all, the packet is dropped.',
      },
    ],
  },
  {
    id: 'w3-m2-static',
    worldId: 'w3',
    title: 'Static Routes',
    summary: 'Teach two routers about each other’s networks, in both directions.',
    minutes: 20,
    goals: [
      'You will be able to explain why a router only knows its own networks at first.',
      'You will be able to add a static route with `ip route`.',
      'You will be able to check that a path works in both directions.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-static',
        conceptId: 'w3-static',
        title: 'Static routes',
        cards: [
          {
            text: 'Your company opens a second office. Each office has its own router, and a new cable now joins the two routers. But when someone in office A tries to reach a printer in office B, nothing happens. The routers do not know about each other’s networks yet. In this mission you teach them, one route at a time.',
          },
          {
            text: 'Two sites: **site A** (`172.20.1.0/24`) behind **R1**, and **site B** (`172.20.2.0/24`) behind **R2**. The routers share a small **[[transit link]]**, `172.20.0.0/30`: R1 is `.1`, R2 is `.2`. A /30 has exactly two usable addresses, one for each router.',
            widget: { kind: 'subnet', address: '172.20.0.1', prefix: 30 },
          },
          {
            text: 'A router learns its **[[connected|connected route]]** networks by itself. R1 knows the two networks on its own interfaces, and nothing else.',
            widget: {
              kind: 'table',
              title: 'What R1 knows at first',
              columns: ['Code', 'Network', 'Via'],
              rows: [
                {
                  cells: ['C', '172.20.1.0/24', 'Gi0/0 (site A)'],
                  text: 'Site A is on R1’s own interface, so R1 knows it.',
                },
                {
                  cells: ['C', '172.20.0.0/30', 'Gi0/1 (transit link)'],
                  text: 'The transit link is connected too, so R1 can reach R2’s address on it. Site B appears nowhere.',
                },
              ],
            },
            check: {
              prompt: 'pcA pings pcB at 172.20.2.20. What does R1 do with the packet?',
              options: [
                {
                  id: 'forward',
                  text: 'Forwards it to R2',
                  feedback:
                    'Nothing in R1’s table says R2 can reach 172.20.2.0/24, so R1 has no next hop to choose.',
                },
                { id: 'drop', text: 'Drops it' },
                {
                  id: 'flood',
                  text: 'Sends it out of every interface',
                  feedback:
                    'Routers never flood. That is what switches do with unknown MAC addresses.',
                },
              ],
              correct: 'drop',
              why: 'No route matches 172.20.2.20 and there is no default route, so R1 drops the packet (and may answer with ICMP “unreachable”).',
            },
          },
          {
            text: 'A **[[static route]]** fills the gap. On IOS, in configuration mode: `ip route <network> <mask> <next-hop>`. The **[[next hop]]** must be a neighbour on a link the router shares, here the other router’s transit address. `show ip route` then lists the new route with the code **S**.',
            check: {
              prompt: 'Site B is 172.20.2.0/24. Which mask goes into the route?',
              options: [
                { id: 'mask24', text: '255.255.255.0' },
                {
                  id: 'mask16',
                  text: '255.255.0.0',
                  feedback: 'That is a /16: 16 network bits. Count the ones a /24 needs.',
                },
                {
                  id: 'wild',
                  text: '0.0.0.255',
                  feedback:
                    'That is the inverse (a wildcard). A mask has its ones on the left, for the network bits.',
                },
              ],
              correct: 'mask24',
              why: '/24 means 24 network bits: three octets of ones, 255.255.255.0.',
            },
          },
        ],
      },
      {
        kind: 'explain',
        id: 'explain-both-ways',
        conceptId: 'w3-static',
        title: 'Routes go both ways',
        cards: [
          {
            text: 'Routing works **one direction at a time**: each router decides only for itself. A ping needs a path to the destination **and** a path back. Follow a ping when only R1 has a route to site B.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pcA', 'R1', 'R2', 'pcB'],
              hops: [
                {
                  at: 0,
                  label: 'Request leaves',
                  text: 'pcA sends the echo request to its gateway, R1.',
                },
                {
                  at: 1,
                  label: 'R1 has a route',
                  text: 'R1 has a static route to site B, so it forwards the request across the transit link to R2.',
                },
                {
                  at: 2,
                  label: 'R2 delivers',
                  text: 'Site B is connected to R2, so R2 delivers the request to pcB.',
                },
                {
                  at: 3,
                  label: 'Reply',
                  text: 'pcB replies to 172.20.1.10 through its gateway R2. With no route to 172.20.1.0/24, R2 drops the reply: pcA sees a timeout.',
                },
              ],
            },
          },
          {
            text: 'When a path fails, check the route table on **each** router in **each** direction. In `show ip route`, read the code, the network, the prefix length and the next hop: a typo in any of them sends packets the wrong way.',
            check: {
              prompt:
                'A router shows `S 172.16.5.0/24 [1/0] via 192.168.1.2`. What does the S mean?',
              options: [
                { id: 'static', text: 'Static: an administrator typed it in' },
                {
                  id: 'switched',
                  text: 'Switched',
                  feedback: 'The code says where the route came from, not how packets are moved.',
                },
                {
                  id: 'secure',
                  text: 'Secure',
                  feedback: 'Route codes describe the source of a route, not how safe it is.',
                },
              ],
              correct: 'static',
              why: 'S = static. C would be connected, L local; dynamic protocols have their own letters, such as O for OSPF.',
            },
          },
          {
            text: 'Watch this happen. Only R1 has a route to site B; R2 has no route back. Press play and watch where the reply stops.',
            widget: {
              kind: 'scenario',
              title: 'A route in one direction only',
              scenario: {
                seed: 341,
                devices: [
                  {
                    kind: 'host',
                    id: 'pca',
                    ip: '172.20.1.10/24',
                    gateway: '172.20.1.1',
                  },
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: {
                      'Gi0/0': {
                        ip: '172.20.1.1/24',
                      },
                      'Gi0/1': {
                        ip: '172.20.0.1/30',
                      },
                    },
                    routes: [
                      {
                        network: '172.20.2.0/24',
                        via: '172.20.0.2',
                      },
                    ],
                  },
                  {
                    kind: 'router',
                    id: 'r2',
                    name: 'R2',
                    interfaces: {
                      'Gi0/1': {
                        ip: '172.20.0.2/30',
                      },
                      'Gi0/0': {
                        ip: '172.20.2.1/24',
                      },
                    },
                  },
                  {
                    kind: 'host',
                    id: 'pcb',
                    ip: '172.20.2.20/24',
                    gateway: '172.20.2.1',
                  },
                ],
                links: [
                  {
                    a: 'pca:eth0',
                    b: 'r1:Gi0/0',
                  },
                  {
                    a: 'r1:Gi0/1',
                    b: 'r2:Gi0/1',
                  },
                  {
                    a: 'r2:Gi0/0',
                    b: 'pcb:eth0',
                  },
                ],
              },
              beats: [
                {
                  device: 'pca',
                  command: 'ping -c 1 172.20.2.20',
                  caption:
                    'The request goes out: pcA → R1 → R2 → pcB. pcB answers and sends the reply to its gateway, R2. But R2 has no route to `172.20.1.0/24`, so the reply stops there. R2 sends an “unreachable” error to pcB, and pcA waits for nothing.',
                },
                {
                  device: 'r2',
                  command: 'show ip route',
                  caption:
                    'Here is why. R2 knows only its two own networks (the **C** lines). There is no line for `172.20.1.0/24`, so the reply has nowhere to go.',
                },
              ],
              watch: [
                {
                  device: 'r2',
                  table: 'routes',
                },
              ],
            },
            check: {
              prompt: 'Only R1 has a route to site B. pcA pings pcB. What happens?',
              options: [
                {
                  id: 'works',
                  text: 'The ping works: R1 knows the way',
                  feedback: 'R1 knows the way there. But who decides where the reply goes?',
                },
                {
                  id: 'one-way',
                  text: 'The request reaches pcB, but the reply is lost at R2',
                },
                {
                  id: 'nothing',
                  text: 'The request never leaves R1',
                  feedback: 'R1 has a route to site B, so it does forward the request.',
                },
              ],
              correct: 'one-way',
              why: 'Each router decides only for itself. R1’s route carries the request; the reply needs a route on R2, and there is none.',
            },
          },
          {
            text: '**Recap.** At first a router knows only its **connected** networks. A static route teaches it one more: `ip route <network> <mask> <next hop>`. The next hop is the neighbour router’s address on the link you share. And every path needs routes in **both** directions: one for the request, one for the reply.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-static-route',
        conceptId: 'w3-static',
        title: 'Try it: add the route back',
        objective:
          'Only R1 has a route between the two sites, so pings from pcA fail. Find the missing route, add it on R2, and test again.',
        scenario: {
          seed: 342,
          devices: [
            {
              kind: 'host',
              id: 'pca',
              ip: '172.20.1.10/24',
              gateway: '172.20.1.1',
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: {
                'Gi0/0': {
                  ip: '172.20.1.1/24',
                },
                'Gi0/1': {
                  ip: '172.20.0.1/30',
                },
              },
              routes: [
                {
                  network: '172.20.2.0/24',
                  via: '172.20.0.2',
                },
              ],
            },
            {
              kind: 'router',
              id: 'r2',
              name: 'R2',
              interfaces: {
                'Gi0/1': {
                  ip: '172.20.0.2/30',
                },
                'Gi0/0': {
                  ip: '172.20.2.1/24',
                },
              },
            },
            {
              kind: 'host',
              id: 'pcb',
              ip: '172.20.2.20/24',
              gateway: '172.20.2.1',
            },
          ],
          links: [
            {
              a: 'pca:eth0',
              b: 'r1:Gi0/0',
            },
            {
              a: 'r1:Gi0/1',
              b: 'r2:Gi0/1',
            },
            {
              a: 'r2:Gi0/0',
              b: 'pcb:eth0',
            },
          ],
        },
        consoles: ['pca', 'r1', 'r2'],
        tasks: [
          {
            device: 'pca',
            command: 'ping -c 1 172.20.2.20',
            why: 'First see the problem with your own eyes. Does pcA get an answer from pcB?',
            explain:
              '`0 received, 100% packet loss`: no reply came back. The request may have arrived; something on the way back is missing.',
            accept: ['ping 172.20.2.20'],
          },
          {
            device: 'r2',
            command: 'show ip route',
            why: 'pcB sends its replies to its gateway, R2. Does R2 know where pcA’s network is?',
            explain:
              'Only **C** and **L** lines: R2’s own networks. Nothing for `172.20.1.0/24`. That is the missing piece.',
            accept: ['sh ip route', 'sh ip ro', 'show ip ro'],
          },
          {
            device: 'r2',
            command: 'configure terminal',
            why: 'To change a router’s settings, you first enter configuration mode.',
            explain:
              'The router answers “Enter configuration commands”. You can now type configuration commands.',
            accept: ['conf t', 'config t', 'configure t', 'conf term'],
          },
          {
            device: 'r2',
            command: 'ip route 172.20.1.0 255.255.255.0 172.20.0.1',
            why: 'Tell R2: to reach network `172.20.1.0` with mask `255.255.255.0` (a /24), hand packets to `172.20.0.1`. That is R1’s address on the link between the two routers.',
            explain:
              'No output means the command was accepted. R2 now has a static route back to site A.',
          },
          {
            device: 'r2',
            command: 'end',
            why: 'Leave configuration mode so you can run `show` commands again.',
            explain: 'You are back in the normal mode, at the `#` prompt.',
          },
          {
            device: 'pca',
            command: 'ping -c 1 172.20.2.20',
            why: 'Test again from pcA.',
            explain:
              '`1 received`: the request found its way there and the reply found its way back. Both directions work now.',
            accept: ['ping 172.20.2.20'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-next-hop',
        conceptId: 'w3-static',
        prompt:
          'Why must a static route’s next hop be an address on a network the router is directly connected to?',
        answer: {
          type: 'choice',
          correct: 'arp',
          options: [
            { id: 'arp', text: 'The router must ARP for the next hop to build the frame' },
            {
              id: 'security',
              text: 'It is a security rule to stop hijacking',
              feedback: 'It is a mechanical need, not a security policy.',
            },
            {
              id: 'speed',
              text: 'Farther next hops would be slower',
              feedback: 'Speed has nothing to do with it: think about layer 2.',
            },
          ],
        },
        hints: [
          'To forward, the router builds a new Ethernet frame.',
          'A frame needs a destination MAC address.',
          'Which protocol finds a MAC, and how far does it reach?',
        ],
        explanation:
          'The router sends the packet in a frame addressed to the next hop’s MAC, which it learns with ARP. ARP only works on a shared segment, so the next hop must be on a connected network. A route with an unreachable next hop is not used.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Describe what you configured in the Try it, and why the ping needed a route on both routers.',
        rubric: [
          {
            idea: 'Added a route on R1 to site B and on R2 to site A',
            keywords: ['172.20.2.0', '172.20.1.0', 'both routers', 'each router', 'r2'],
          },
          {
            idea: 'The next hop is the neighbour’s address on the transit link',
            keywords: ['next hop', 'next-hop', '172.20.0'],
          },
          {
            idea: 'Replies need a route back too',
            keywords: ['reply', 'return', 'both directions', 'back'],
          },
        ],
        modelAnswer:
          'At first only R1 had a route to pcB’s network. The request reached pcB, but R2 had no route back to 172.20.1.0/24, so the reply was dropped. I added `ip route 172.20.1.0 255.255.255.0 172.20.0.1` on R2; the next hop is R1’s address on the link between the routers. A ping needs both: R1’s route carries the request, R2’s route carries the reply.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-static',
        conceptId: 'w3-static',
        title: 'Join the sites',
        objective:
          'Make pcA (site A) and pcB (site B) able to ping each other. Change only the routers.',
        scenario: {
          seed: 31,
          devices: [
            { kind: 'host', id: 'pca', name: 'pca', ip: '10.1.1.10/24', gateway: '10.1.1.1' },
            { kind: 'host', id: 'pcb', name: 'pcb', ip: '10.2.2.20/24', gateway: '10.2.2.1' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.1.1.1/24' }, 'Gi0/1': { ip: '10.0.12.1/30' } },
            },
            {
              kind: 'router',
              id: 'r2',
              name: 'R2',
              interfaces: { 'Gi0/0': { ip: '10.2.2.1/24' }, 'Gi0/1': { ip: '10.0.12.2/30' } },
            },
          ],
          links: [
            { a: 'pca:eth0', b: 'r1:Gi0/0' },
            { a: 'r1:Gi0/1', b: 'r2:Gi0/1' },
            { a: 'r2:Gi0/0', b: 'pcb:eth0' },
          ],
        },
        consoles: ['pca', 'pcb', 'r1', 'r2'],
        checks: [
          {
            type: 'reach',
            from: 'pca',
            to: '10.2.2.20',
            description: 'pcA gets replies from pcB',
          },
          {
            type: 'reach',
            from: 'pcb',
            to: '10.1.1.10',
            description: 'pcB gets replies from pcA',
          },
        ],
        hints: [
          'Look at `show ip route` on both routers. Which networks does each one know?',
          'R1 needs to learn site B, and R2 needs to learn site A. The next hop is always the other router’s address on the 10.0.12.0/30 link.',
          'On R1 the route is for network 10.2.2.0 with mask 255.255.255.0 via R2’s transit address. Build the mirror image on R2.',
        ],
        solution: [
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'ip route 10.2.2.0 255.255.255.0 10.0.12.2' },
          { device: 'r2', command: 'conf t' },
          { device: 'r2', command: 'ip route 10.1.1.0 255.255.255.0 10.0.12.1' },
        ],
        difficulty: 'easy',
        tags: ['routing'],
        minutes: 10,
        story:
          'Ticket #302: The company opened a second site this morning. A new cable joins router R1 (site A) and router R2 (site B). The two routers can ping each other, but no computer in site A can reach a computer in site B, and the other way round fails too.',
        start:
          'Start on R1: run `show ip route` and write down the networks R1 knows. Then do the same on R2. Is the other site’s network in each list?',
        writeup:
          'Each router knew only its directly connected networks, so packets for the far site had nowhere to go. `show ip route` on each router lacks the remote LAN. Adding `ip route 10.2.2.0 255.255.255.0 10.0.12.2` on R1 and `ip route 10.1.1.0 255.255.255.0 10.0.12.1` on R2 gives both directions a path. Lesson: routing must work both ways; a route only one way still fails, because the replies can’t get back.',
      },
      {
        kind: 'lab',
        id: 'lab-wan',
        conceptId: 'w3-static',
        title: 'Stitch the WAN',
        objective:
          'All three sites must reach each other: HQ ↔ branch B, HQ ↔ branch C, and branch B ↔ branch C (through HQ). There are several faults, on more than one device.',
        scenario: {
          seed: 344,
          devices: [
            { kind: 'host', id: 'pca', ip: '10.30.0.10/24', gateway: '10.30.0.1' },
            { kind: 'host', id: 'pcb', ip: '10.31.0.10/24', gateway: '10.31.0.1' },
            { kind: 'host', id: 'pcc', ip: '10.32.0.10/24', gateway: '10.32.0.254' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1-HQ',
              interfaces: {
                'Gi0/0': { ip: '10.30.0.1/24' },
                'Gi0/1': { ip: '172.30.12.1/30' },
                'Gi0/2': { ip: '172.30.13.1/30' },
              },
              routes: [{ network: '10.31.0.0/24', via: '172.30.12.2' }],
            },
            {
              kind: 'router',
              id: 'r2',
              name: 'R2-BRANCH-B',
              interfaces: { 'Gi0/0': { ip: '172.30.12.2/30' }, 'Gi0/1': { ip: '10.31.0.1/24' } },
              routes: [{ network: '10.30.0.0/24', via: '172.30.12.1' }],
            },
            {
              kind: 'router',
              id: 'r3',
              name: 'R3-BRANCH-C',
              interfaces: {
                'Gi0/0': { ip: '172.30.13.2/30' },
                'Gi0/1': { ip: '10.32.0.1/24', shutdown: true },
              },
              routes: [{ network: '0.0.0.0/0', via: '172.30.13.1' }],
            },
          ],
          links: [
            { a: 'pca:eth0', b: 'r1:Gi0/0' },
            { a: 'r1:Gi0/1', b: 'r2:Gi0/0' },
            { a: 'r1:Gi0/2', b: 'r3:Gi0/0' },
            { a: 'r2:Gi0/1', b: 'pcb:eth0' },
            { a: 'r3:Gi0/1', b: 'pcc:eth0' },
          ],
        },
        consoles: ['pca', 'pcb', 'pcc', 'r1', 'r2', 'r3'],
        checks: [
          { type: 'reach', from: 'pca', to: '10.31.0.10', description: 'HQ reaches branch B' },
          { type: 'reach', from: 'pca', to: '10.32.0.10', description: 'HQ reaches branch C' },
          {
            type: 'reach',
            from: 'pcb',
            to: '10.32.0.10',
            description: 'branch B reaches branch C',
          },
          {
            type: 'reach',
            from: 'pcc',
            to: '10.31.0.10',
            description: 'branch C reaches branch B',
          },
        ],
        hints: [
          'Work outwards from branch C, one hop at a time: can pcc reach its own router? Can that router reach HQ? Does HQ know where 10.32.0.0/24 is? Then do the same for branch B to C.',
          'Four faults: pcc points at a gateway nobody owns, R3’s LAN interface is administratively down, R1 has no route to branch C’s LAN, and R2 only knows the HQ LAN, so it has no way to branch C.',
          'Point pcc’s default route at 10.32.0.1 and bring R3’s Gi0/1 up. On R1, add a static route for 10.32.0.0/24 via R3 (172.30.13.2). Give R2 the same design as R3: a default route via HQ (172.30.12.1).',
        ],
        solution: [
          { device: 'pcc', command: 'ip route del default' },
          { device: 'pcc', command: 'ip route add default via 10.32.0.1' },
          { device: 'r3', command: 'conf t' },
          { device: 'r3', command: 'interface Gi0/1' },
          { device: 'r3', command: 'no shutdown' },
          { device: 'r1', command: 'conf t' },
          { device: 'r1', command: 'ip route 10.32.0.0 255.255.255.0 172.30.13.2' },
          { device: 'r2', command: 'conf t' },
          { device: 'r2', command: 'ip route 0.0.0.0 0.0.0.0 172.30.12.1' },
        ],
        difficulty: 'hard',
        tags: ['routing', 'troubleshooting', 'addressing'],
        minutes: 30,
        story:
          'Merger day: the newly acquired branch C was patched into HQ last night by a contractor. HQ can reach branch B, but nobody can reach branch C, and branch C cannot reach anything. The agreed design: every branch sends whatever it does not know to HQ, and HQ knows every branch LAN.',
        start:
          'Draw the three sites and the two WAN links with their addresses. Then look at the routing table on all three routers and mark which LAN each one knows how to reach.',
        writeup:
          'Four independent faults stacked up. pcc used 10.32.0.254 as its gateway (nobody owns it). R3’s LAN interface Gi0/1 was shut down. R1, the hub, had no route to 10.32.0.0/24. And R2 had only a route to the HQ LAN instead of the agreed default route, so branch B could reply to HQ but never reach branch C. Each fix is small: the right host gateway, `no shutdown`, `ip route 10.32.0.0 255.255.255.0 172.30.13.2` on the hub, and `ip route 0.0.0.0 0.0.0.0 172.30.12.1` on R2. Lesson: in hub-and-spoke designs, test every pair in both directions; a path can work one way and fail the other, and every hop needs a route out and a route back.',
      },
    ],
  },
  {
    id: 'w3-m3-default',
    worldId: 'w3',
    title: 'The Default Route',
    summary: 'Send everything unknown to the ISP, and follow the path with traceroute.',
    minutes: 20,
    goals: [
      'You will be able to explain what the default route `0.0.0.0/0` does.',
      'You will be able to add a default route towards an internet provider.',
      'You will be able to read `traceroute` output, one hop per line.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-default',
        conceptId: 'w3-static',
        title: 'The gateway of last resort',
        cards: [
          {
            text: 'A small office has one router and one internet connection. There are close to a million networks on the internet: nobody could type a route for each one! Instead, the router gets one special route that says: “for anything I don’t know, ask the internet provider”. In this mission you meet that route.',
          },
          {
            text: 'A branch office cannot hold a route for every network on the internet: there are close to a million of them. Instead it keeps one **[[default route]]**, `0.0.0.0/0`, pointing at its internet provider. IOS calls it the **[[gateway of last resort]]**.',
          },
          {
            text: 'A /0 has **zero** network bits, so it matches every possible address. And because it is the shortest prefix there is, any other matching route beats it.',
            check: {
              prompt:
                'A router has C 192.168.10.0/24, S 10.0.0.0/8 and S* 0.0.0.0/0. Where does a packet for 8.8.8.8 go?',
              options: [
                { id: 'default', text: 'Out via the default route' },
                {
                  id: 'ten',
                  text: 'Out via 10.0.0.0/8',
                  feedback: '8.8.8.8 starts with 8, not 10, so it is outside 10.0.0.0/8.',
                },
                {
                  id: 'drop',
                  text: 'Dropped',
                  feedback: 'One of these routes matches every address. Check it before giving up.',
                },
              ],
              correct: 'default',
              why: 'Only 0.0.0.0/0 contains 8.8.8.8, so the default route sends it towards the provider.',
            },
          },
          {
            text: 'Here is a small office. Router **R1** connects the office network `192.168.40.0/24` to the internet provider (ISP) over a small link, `203.0.113.0/30`: the ISP router is `.1`, R1 is `.2`. The ISP already knows the way back to the office. A web server sits out on the internet at `198.51.100.80`.',
            widget: {
              kind: 'packet-walk',
              nodes: ['pc1', 'R1', 'ISP', 'web server'],
              hops: [
                {
                  at: 0,
                  label: 'To the gateway',
                  text: '`198.51.100.80` is not on the office network, so pc1 sends the packet to its gateway, R1.',
                },
                {
                  at: 1,
                  label: 'Last resort',
                  text: 'No specific route on R1 matches `198.51.100.80`. The default route does, so R1 hands the packet to the ISP.',
                },
                {
                  at: 2,
                  label: 'The ISP forwards',
                  text: 'The ISP’s router knows the way to the web server and delivers the packet.',
                },
                {
                  at: 3,
                  label: 'And back',
                  text: 'The reply returns because the ISP has a route for `192.168.40.0/24` that points at R1.',
                },
              ],
            },
          },
          {
            text: '`traceroute` shows each router on the way. It sends probes with TTL 1, 2, 3… Each router that drops a probe because its TTL hit 0 replies “time exceeded”, which reveals its address. The destination itself answers last.',
            widget: {
              kind: 'table',
              title: 'traceroute 203.0.113.9 from a home PC',
              columns: ['Hop', 'Address', 'Who'],
              rows: [
                {
                  cells: ['1', '192.168.1.1', 'home router'],
                  text: 'TTL 1 expires at the first router, the PC’s gateway.',
                },
                {
                  cells: ['2', '100.64.0.1', 'ISP edge router'],
                  text: 'TTL 2 gets one router further before it runs out.',
                },
                {
                  cells: ['3', '203.0.113.254', 'last router'],
                  text: 'TTL 3 dies at the router in front of the destination network.',
                },
                {
                  cells: ['4', '203.0.113.9', 'destination'],
                  text: 'TTL 4 reaches the target, which answers directly. The trace is complete.',
                },
              ],
            },
          },
          {
            text: 'Now watch the real thing. Look at R1’s routing table on the right: find the line with a star. Then press play and follow the packet out to the internet and back.',
            widget: {
              kind: 'scenario',
              title: 'Out through the default route',
              scenario: {
                seed: 351,
                devices: [
                  {
                    kind: 'host',
                    id: 'pc1',
                    ip: '192.168.40.10/24',
                    gateway: '192.168.40.1',
                  },
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: {
                      'Gi0/0': {
                        ip: '192.168.40.1/24',
                      },
                      'Gi0/1': {
                        ip: '203.0.113.2/30',
                      },
                    },
                    routes: [
                      {
                        network: '0.0.0.0/0',
                        via: '203.0.113.1',
                      },
                    ],
                  },
                  {
                    kind: 'router',
                    id: 'isp',
                    name: 'ISP',
                    interfaces: {
                      'Gi0/0': {
                        ip: '203.0.113.1/30',
                      },
                      'Gi0/1': {
                        ip: '198.51.100.1/24',
                      },
                    },
                    routes: [
                      {
                        network: '192.168.40.0/24',
                        via: '203.0.113.2',
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'web',
                    ip: '198.51.100.80/24',
                    gateway: '198.51.100.1',
                  },
                ],
                links: [
                  {
                    a: 'pc1:eth0',
                    b: 'r1:Gi0/0',
                  },
                  {
                    a: 'r1:Gi0/1',
                    b: 'isp:Gi0/0',
                  },
                  {
                    a: 'isp:Gi0/1',
                    b: 'web:eth0',
                  },
                ],
              },
              beats: [
                {
                  device: 'r1',
                  command: 'show ip route',
                  caption:
                    'R1’s table has two **C** networks and one line starting with **S***. The star marks the default route, `0.0.0.0/0`, via the provider at `203.0.113.1`. The top line now says “Gateway of last resort is 203.0.113.1”.',
                },
                {
                  device: 'pc1',
                  command: 'ping -c 1 198.51.100.80',
                  caption:
                    'R1 has no specific route for `198.51.100.80`, so the default route catches it and the packet goes to the ISP. The ISP knows the server and delivers it. The reply comes back the same way.',
                },
                {
                  device: 'pc1',
                  command: 'traceroute 198.51.100.80',
                  caption:
                    'Three lines: R1, the ISP router, then the web server. Each line is a router where a test packet’s TTL ran out; the last line is the destination answering.',
                },
              ],
              watch: [
                {
                  device: 'r1',
                  table: 'routes',
                },
              ],
            },
          },
          {
            text: 'A default route can overlap with more specific routes. Which one wins?',
            check: {
              prompt:
                'A branch router has a route to `10.0.0.0/8` through a private tunnel to head office, and a default route to the ISP. Where does a packet for `10.4.4.4` go?',
              options: [
                {
                  id: 'vpn',
                  text: 'Into the tunnel to head office',
                },
                {
                  id: 'isp',
                  text: 'To the ISP',
                  feedback:
                    'Both routes match `10.4.4.4`. The default route is the weakest match of all.',
                },
                {
                  id: 'drop',
                  text: 'Nowhere: two routes match, so it is dropped',
                  feedback:
                    'Overlapping routes are normal. The router simply picks the most specific one.',
                },
              ],
              correct: 'vpn',
              why: '`10.0.0.0/8` is longer than `0.0.0.0/0`, so it wins. The default route only catches what nothing else matches.',
            },
          },
          {
            text: '**Recap.** The default route is `0.0.0.0/0`. It matches every address, but it has the shortest possible prefix, so any other matching route beats it. It is the last resort, for everything the router does not know. `traceroute` shows every router on the path, one line per hop.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-default-route',
        conceptId: 'w3-static',
        title: 'Try it: send the unknown to the provider',
        objective:
          'The office router R1 has no default route, so pc1 cannot reach the web server on the internet. Add one and test it.',
        scenario: {
          seed: 352,
          devices: [
            {
              kind: 'host',
              id: 'pc1',
              ip: '192.168.40.10/24',
              gateway: '192.168.40.1',
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: {
                'Gi0/0': {
                  ip: '192.168.40.1/24',
                },
                'Gi0/1': {
                  ip: '203.0.113.2/30',
                },
              },
            },
            {
              kind: 'router',
              id: 'isp',
              name: 'ISP',
              interfaces: {
                'Gi0/0': {
                  ip: '203.0.113.1/30',
                },
                'Gi0/1': {
                  ip: '198.51.100.1/24',
                },
              },
              routes: [
                {
                  network: '192.168.40.0/24',
                  via: '203.0.113.2',
                },
              ],
            },
            {
              kind: 'host',
              id: 'web',
              ip: '198.51.100.80/24',
              gateway: '198.51.100.1',
            },
          ],
          links: [
            {
              a: 'pc1:eth0',
              b: 'r1:Gi0/0',
            },
            {
              a: 'r1:Gi0/1',
              b: 'isp:Gi0/0',
            },
            {
              a: 'isp:Gi0/1',
              b: 'web:eth0',
            },
          ],
        },
        consoles: ['pc1', 'r1'],
        tasks: [
          {
            device: 'pc1',
            command: 'ping -c 1 198.51.100.80',
            why: 'First see the problem: can pc1 reach the web server on the internet?',
            explain:
              '`0 received`: no reply. R1 gets the packet, but no route matches `198.51.100.80`, so R1 drops it.',
            accept: ['ping 198.51.100.80'],
          },
          {
            device: 'r1',
            command: 'show ip route',
            why: 'Look at R1’s routing table. Is there any route towards the internet?',
            explain:
              'Only the two **C** networks (and their **L** addresses). The top line says “Gateway of last resort is not set”: R1 has no default route.',
            accept: ['sh ip route', 'sh ip ro', 'show ip ro'],
          },
          {
            device: 'r1',
            command: 'configure terminal',
            why: 'Enter configuration mode to change R1.',
            explain: 'You can now type configuration commands.',
            accept: ['conf t', 'config t', 'configure t', 'conf term'],
          },
          {
            device: 'r1',
            command: 'ip route 0.0.0.0 0.0.0.0 203.0.113.1',
            why: 'Network `0.0.0.0` with mask `0.0.0.0` means “every address”. The next hop is the ISP’s router, `203.0.113.1`, on the link R1 shares with it.',
            explain: 'No output: the command was accepted. R1 now has a default route.',
          },
          {
            device: 'r1',
            command: 'end',
            why: 'Leave configuration mode.',
            explain: 'Back at the normal `#` prompt.',
          },
          {
            device: 'pc1',
            command: 'traceroute 198.51.100.80',
            why: 'Test, and see the whole path at the same time.',
            explain:
              'Line 1: R1 (`192.168.40.1`). Line 2: the ISP router (`203.0.113.1`). Line 3: the web server. The default route sent the packet to the ISP, and the ISP knew the rest of the way.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-traceroute',
        conceptId: 'w3-lookup',
        prompt:
          'An office PC reaches a public server at 8.8.8.8 through two routers: the office router, then the ISP router. How many lines (hops) does `traceroute 8.8.8.8` print, including the server itself?',
        answer: {
          type: 'number',
          value: 3,
          misconceptions: [
            { match: ['1'], feedback: 'Count every router on the way, then the server.' },
            { match: ['2'], feedback: 'Do not forget the destination itself.' },
          ],
        },
        hints: [
          'Each router on the path answers one probe when the TTL runs out there.',
          'There are two routers between pc1 and the server.',
          'The last line is the destination answering.',
        ],
        explanation:
          'Probe 1 expires at the office router, probe 2 at the ISP router, and probe 3 reaches 8.8.8.8, which answers with a port-unreachable. Three lines. Traceroute is the quickest way to see where a path stops.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Explain what a default route is, how you added one in the Try it, and when the router uses it.',
        rubric: [
          {
            idea: 'A default route matches every destination (0.0.0.0/0)',
            keywords: ['0.0.0.0', 'every', 'all destinations', 'everything'],
          },
          {
            idea: 'It points at the ISP as next hop',
            keywords: ['isp', 'provider', '203.0.113.1', 'next hop'],
          },
          {
            idea: 'It is used only when no more specific route matches',
            keywords: ['specific', 'last resort', 'no other', 'nothing else'],
          },
        ],
        modelAnswer:
          'R1 had no route for anything beyond its own two networks, so packets for the web server were dropped. I added a default route, `ip route 0.0.0.0 0.0.0.0 203.0.113.1`, pointing at the ISP. It matches every destination but with the shortest possible prefix, so the router uses it only when no more specific route matches: it is the gateway of last resort.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-default',
        conceptId: 'w3-static',
        title: 'Get the branch online',
        objective: 'Make pc1 in the branch office able to reach the public server 8.8.8.8.',
        scenario: {
          seed: 32,
          devices: [
            { kind: 'host', id: 'pc1', ip: '192.168.10.10/24', gateway: '192.168.10.1' },
            {
              kind: 'router',
              id: 'br1',
              name: 'BR-1',
              interfaces: {
                'Gi0/0': { ip: '192.168.10.1/24' },
                'Gi0/1': { ip: '198.51.100.2/30' },
              },
            },
            {
              kind: 'router',
              id: 'isp',
              name: 'ISP',
              interfaces: { 'Gi0/0': { ip: '198.51.100.1/30' }, 'Gi0/1': { ip: '8.8.8.1/24' } },
              routes: [{ network: '192.168.10.0/24', via: '198.51.100.2' }],
            },
            { kind: 'host', id: 'srv', name: 'public-dns', ip: '8.8.8.8/24', gateway: '8.8.8.1' },
          ],
          links: [
            { a: 'pc1:eth0', b: 'br1:Gi0/0' },
            { a: 'br1:Gi0/1', b: 'isp:Gi0/0' },
            { a: 'isp:Gi0/1', b: 'srv:eth0' },
          ],
        },
        consoles: ['pc1', 'br1'],
        checks: [
          {
            type: 'reach',
            from: 'pc1',
            to: '8.8.8.8',
            description: 'pc1 gets replies from 8.8.8.8',
          },
        ],
        hints: [
          'Run `show ip route` on BR-1. What does the “Gateway of last resort” line say?',
          'BR-1 needs a route that matches every destination, pointing at the ISP’s address on the shared link.',
          'The network and the mask of that route are both all zeros; the next hop is 198.51.100.1.',
        ],
        solution: [
          { device: 'br1', command: 'conf t' },
          { device: 'br1', command: 'ip route 0.0.0.0 0.0.0.0 198.51.100.1' },
        ],
        difficulty: 'easy',
        tags: ['routing'],
        minutes: 8,
        story:
          'Ticket #309: The branch office has a new internet line. Computers inside the office can talk to each other, but nobody can reach anything on the internet. The internet provider says their router at 198.51.100.1 is working fine.',
        start:
          'Start on the branch router (BR-1): run `show ip route` and read the line near the top that starts with “Gateway of last resort”.',
        writeup:
          'The branch router had no route for destinations outside its own networks, so traffic to 8.8.8.8 was dropped; `show ip route` says “Gateway of last resort is not set”. A default route, `ip route 0.0.0.0 0.0.0.0 198.51.100.1`, sends everything unknown to the ISP. Lesson: edge routers rarely know the internet’s routes; one default route pointing upstream is the standard design.',
      },
    ],
  },
  {
    id: 'w3-m4-dynamic',
    worldId: 'w3',
    title: 'Routers That Talk: OSPF and BGP',
    summary:
      'Why big networks let routers learn routes from each other, and how that can go wrong.',
    minutes: 15,
    goals: [
      'You will be able to say why static routes do not fix themselves when a link fails.',
      'You will be able to explain how OSPF picks the cheapest path.',
      'You will be able to explain what BGP does and how a BGP hijack works.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-dynamic',
        conceptId: 'w3-dynamic',
        title: 'Routers that talk to each other',
        cards: [
          {
            text: 'Big networks have hundreds of routers. If a cable breaks at night, someone would have to change static routes by hand, router by router, while users wait. Instead, routers can talk to each other and repair their routes on their own, in seconds. In this mission you see why that matters.',
          },
          {
            text: 'Static routes are fine for a handful of networks. With hundreds of routers nobody could keep up, and a failed link would stay broken until someone noticed. **[[Dynamic routing protocols|dynamic routing]]** let routers tell each other what they can reach, and recalculate when something fails.',
          },
          {
            text: '**[[OSPF|ospf]]** (Open Shortest Path First) runs inside one organisation. Every router floods a description of its links, so all routers share the same map. Each one then computes the **cheapest path** by adding up the **[[cost|link cost]]** of every link on it.',
            widget: {
              kind: 'table',
              title: 'Two paths to the data centre',
              columns: ['Path', 'Links (cost)', 'Total'],
              rows: [
                {
                  cells: ['A', '10 + 10 + 10', '30'],
                  text: 'Three fast links, each with cost 10.',
                },
                {
                  cells: ['B', '100', '100'],
                  text: 'Only one link, but a slow one with cost 100.',
                },
              ],
            },
            check: {
              prompt: 'Which path does OSPF choose?',
              options: [
                { id: 'a', text: 'Path A' },
                {
                  id: 'b',
                  text: 'Path B',
                  feedback: 'Fewer hops does not matter to OSPF: compare the totals.',
                },
              ],
              correct: 'a',
              why: 'The lowest total cost wins: 30 beats 100, even though path A has more hops.',
            },
          },
          {
            text: 'When a link fails, the routers at both ends notice that their neighbour is gone. They flood the news, every router recalculates, and traffic moves to the next-best path, usually within seconds. Nobody has to type anything.',
          },
          {
            text: '**[[BGP|bgp]]** (Border Gateway Protocol) runs between organisations. Each network on the internet is an **[[autonomous system]]** (AS) with its own AS number, and BGP routers announce which address blocks their AS can reach. They choose paths by **policy**, such as business agreements, not just by cost.',
          },
          {
            text: 'BGP routers largely **trust** what neighbours announce. A wrong or malicious announcement, a **[[BGP hijack|bgp hijack]]**, can pull traffic for someone else’s addresses into the wrong network. Remember longest prefix match: a /25 is more specific than a /24. Slide to /25 to see how much of the block it covers.',
            widget: { kind: 'subnet', address: '203.0.113.10', prefix: 24, target: 25 },
          },
          {
            text: 'Here is a network with **two** paths to a data centre: one through R2, one through R3. R1 has only a static route via R2. Watch which way the packets go, then look at R1’s table.',
            widget: {
              kind: 'scenario',
              title: 'Two paths, one static route',
              scenario: {
                seed: 361,
                devices: [
                  {
                    kind: 'host',
                    id: 'pc1',
                    ip: '10.40.1.10/24',
                    gateway: '10.40.1.1',
                  },
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.40.1.1/24',
                      },
                      'Gi0/1': {
                        ip: '10.40.12.1/30',
                      },
                      'Gi0/2': {
                        ip: '10.40.13.1/30',
                      },
                    },
                    routes: [
                      {
                        network: '10.40.9.0/24',
                        via: '10.40.12.2',
                      },
                    ],
                  },
                  {
                    kind: 'router',
                    id: 'r2',
                    name: 'R2',
                    interfaces: {
                      'Gi0/1': {
                        ip: '10.40.12.2/30',
                      },
                      'Gi0/0': {
                        ip: '10.40.24.1/30',
                      },
                    },
                    routes: [
                      {
                        network: '10.40.9.0/24',
                        via: '10.40.24.2',
                      },
                      {
                        network: '10.40.1.0/24',
                        via: '10.40.12.1',
                      },
                    ],
                  },
                  {
                    kind: 'router',
                    id: 'r3',
                    name: 'R3',
                    interfaces: {
                      'Gi0/1': {
                        ip: '10.40.13.2/30',
                      },
                      'Gi0/0': {
                        ip: '10.40.34.1/30',
                      },
                    },
                    routes: [
                      {
                        network: '10.40.9.0/24',
                        via: '10.40.34.2',
                      },
                      {
                        network: '10.40.1.0/24',
                        via: '10.40.13.1',
                      },
                    ],
                  },
                  {
                    kind: 'router',
                    id: 'r4',
                    name: 'R4',
                    interfaces: {
                      'Gi0/1': {
                        ip: '10.40.24.2/30',
                      },
                      'Gi0/2': {
                        ip: '10.40.34.2/30',
                      },
                      'Gi0/0': {
                        ip: '10.40.9.1/24',
                      },
                    },
                    routes: [
                      {
                        network: '10.40.1.0/24',
                        via: '10.40.24.1',
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'dc',
                    ip: '10.40.9.9/24',
                    gateway: '10.40.9.1',
                  },
                ],
                links: [
                  {
                    a: 'pc1:eth0',
                    b: 'r1:Gi0/0',
                  },
                  {
                    a: 'r1:Gi0/1',
                    b: 'r2:Gi0/1',
                  },
                  {
                    a: 'r1:Gi0/2',
                    b: 'r3:Gi0/1',
                  },
                  {
                    a: 'r2:Gi0/0',
                    b: 'r4:Gi0/1',
                  },
                  {
                    a: 'r3:Gi0/0',
                    b: 'r4:Gi0/2',
                  },
                  {
                    a: 'r4:Gi0/0',
                    b: 'dc:eth0',
                  },
                ],
              },
              beats: [
                {
                  device: 'pc1',
                  command: 'traceroute 10.40.9.9',
                  caption:
                    'Four lines: R1, R2, R4, then the data-centre server. The path through R3 is cabled and working, but nothing sends traffic that way.',
                },
                {
                  device: 'r1',
                  command: 'show ip route',
                  caption:
                    'R1 has one **S** line for `10.40.9.0/24`: via `10.40.12.2`, which is R2. A static route names one path only. If the R2 side breaks, R1 keeps sending packets there until a person types a new route. OSPF would know both paths and switch by itself.',
                },
              ],
              watch: [
                {
                  device: 'r1',
                  table: 'routes',
                },
              ],
            },
            check: {
              prompt:
                'Two paths lead to a data centre. The main link fails. With only static routes, what happens?',
              options: [
                {
                  id: 'reroute',
                  text: 'Traffic moves to the second path within seconds',
                  feedback:
                    'That is what a dynamic protocol such as OSPF does. A static route never changes by itself.',
                },
                {
                  id: 'black',
                  text: 'Traffic keeps going to the dead path until someone changes the routes',
                },
                {
                  id: 'split',
                  text: 'Traffic is split evenly between the two paths',
                  feedback: 'A static route names one next hop. Nothing splits the traffic.',
                },
              ],
              correct: 'black',
              why: 'A static route stays exactly as it was typed. (Real routers do remove a static route when their own interface goes down, but not when the failure is further away.) A dynamic protocol notices the lost neighbour and recalculates.',
            },
          },
          {
            text: '**Recap.** Static routes are typed by hand and never change on their own. **OSPF** shares a map of all links inside one organisation, picks the lowest total cost, and reroutes by itself when a link fails. **BGP** connects organisations (autonomous systems) across the internet; it trusts what neighbours announce, which makes hijacks possible.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-static-failover',
        conceptId: 'w3-dynamic',
        title: 'Try it: break a link and watch static routing fail',
        objective:
          'Traffic from pc1 to the data centre goes through R2. Break the link behind R2 and see what a static route does about it: nothing.',
        scenario: {
          seed: 362,
          devices: [
            {
              kind: 'host',
              id: 'pc1',
              ip: '10.40.1.10/24',
              gateway: '10.40.1.1',
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: {
                'Gi0/0': {
                  ip: '10.40.1.1/24',
                },
                'Gi0/1': {
                  ip: '10.40.12.1/30',
                },
                'Gi0/2': {
                  ip: '10.40.13.1/30',
                },
              },
              routes: [
                {
                  network: '10.40.9.0/24',
                  via: '10.40.12.2',
                },
              ],
            },
            {
              kind: 'router',
              id: 'r2',
              name: 'R2',
              interfaces: {
                'Gi0/1': {
                  ip: '10.40.12.2/30',
                },
                'Gi0/0': {
                  ip: '10.40.24.1/30',
                },
              },
              routes: [
                {
                  network: '10.40.9.0/24',
                  via: '10.40.24.2',
                },
                {
                  network: '10.40.1.0/24',
                  via: '10.40.12.1',
                },
              ],
            },
            {
              kind: 'router',
              id: 'r3',
              name: 'R3',
              interfaces: {
                'Gi0/1': {
                  ip: '10.40.13.2/30',
                },
                'Gi0/0': {
                  ip: '10.40.34.1/30',
                },
              },
              routes: [
                {
                  network: '10.40.9.0/24',
                  via: '10.40.34.2',
                },
                {
                  network: '10.40.1.0/24',
                  via: '10.40.13.1',
                },
              ],
            },
            {
              kind: 'router',
              id: 'r4',
              name: 'R4',
              interfaces: {
                'Gi0/1': {
                  ip: '10.40.24.2/30',
                },
                'Gi0/2': {
                  ip: '10.40.34.2/30',
                },
                'Gi0/0': {
                  ip: '10.40.9.1/24',
                },
              },
              routes: [
                {
                  network: '10.40.1.0/24',
                  via: '10.40.24.1',
                },
              ],
            },
            {
              kind: 'host',
              id: 'dc',
              ip: '10.40.9.9/24',
              gateway: '10.40.9.1',
            },
          ],
          links: [
            {
              a: 'pc1:eth0',
              b: 'r1:Gi0/0',
            },
            {
              a: 'r1:Gi0/1',
              b: 'r2:Gi0/1',
            },
            {
              a: 'r1:Gi0/2',
              b: 'r3:Gi0/1',
            },
            {
              a: 'r2:Gi0/0',
              b: 'r4:Gi0/1',
            },
            {
              a: 'r3:Gi0/0',
              b: 'r4:Gi0/2',
            },
            {
              a: 'r4:Gi0/0',
              b: 'dc:eth0',
            },
          ],
        },
        consoles: ['pc1', 'r1', 'r2'],
        tasks: [
          {
            device: 'pc1',
            command: 'traceroute 10.40.9.9',
            why: 'First see the normal path from pc1 to the data-centre server.',
            explain:
              'Four lines: R1 (`10.40.1.1`), R2 (`10.40.12.2`), R4 (`10.40.24.2`), then the server. The path goes through R2.',
          },
          {
            device: 'r2',
            command: 'configure terminal',
            why: 'Now we simulate a cable failure on R2. Enter configuration mode.',
            explain: 'You can now type configuration commands on R2.',
            accept: ['conf t', 'config t', 'configure t', 'conf term'],
          },
          {
            device: 'r2',
            command: 'interface gi0/0',
            why: 'Select R2’s interface towards R4. `gi0/0` is short for GigabitEthernet0/0.',
            explain: 'The next commands apply to this interface only.',
            accept: ['int gi0/0', 'interface GigabitEthernet0/0', 'int GigabitEthernet0/0'],
          },
          {
            device: 'r2',
            command: 'shutdown',
            why: '`shutdown` switches the interface off, just like pulling out its cable.',
            explain:
              'R2 reports that the interface “changed state to administratively down”. The R2–R4 link is now dead.',
            accept: ['shut'],
          },
          {
            device: 'pc1',
            command: 'ping -c 1 10.40.9.9',
            why: 'The path through R3 still works. Does pc1 still reach the server?',
            explain:
              '`0 received`. The packets still go to R2, and R2 has nowhere to send them any more.',
            accept: ['ping 10.40.9.9'],
          },
          {
            device: 'r1',
            command: 'show ip route',
            why: 'Why does R1 still send packets to R2?',
            explain:
              'The **S** line for `10.40.9.0/24` still says via `10.40.12.2` (R2). R1’s own link to R2 is fine, so R1 cannot tell that the path behind R2 is broken. A static route never changes by itself. With OSPF, R2 would tell R1 about the failure and R1 would switch to R3 within seconds.',
            accept: ['sh ip route', 'sh ip ro', 'show ip ro'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-ospf-cost',
        conceptId: 'w3-dynamic',
        prompt:
          'Path A has two links of cost 10 each. Path B has one link of cost 30. Which path does OSPF choose?',
        answer: {
          type: 'choice',
          correct: 'a',
          options: [
            { id: 'a', text: 'Path A (total cost 20)' },
            {
              id: 'b',
              text: 'Path B (fewer hops)',
              feedback: 'OSPF does not count hops: add up the costs.',
            },
          ],
        },
        hints: [
          'OSPF adds the cost of every link on a path.',
          'Work out the total for each path.',
          'The lowest total wins.',
        ],
        explanation: 'Path A costs 10 + 10 = 20, path B costs 30. Lowest total wins: path A.',
      },
      {
        kind: 'question',
        id: 'q-hijack',
        conceptId: 'w3-dynamic',
        prompt:
          'A network announces 203.0.113.0/25 and 203.0.113.128/25 through BGP, while the real owner announces 203.0.113.0/24. Where does most internet traffic for 203.0.113.50 go?',
        answer: {
          type: 'choice',
          correct: 'hijacker',
          options: [
            {
              id: 'owner',
              text: 'To the real owner, because it was there first',
              feedback:
                'Routers do not care who was first. What decides between overlapping routes?',
            },
            { id: 'hijacker', text: 'To the network announcing the two /25s' },
          ],
        },
        hints: [
          'Both announcements cover 203.0.113.50.',
          'Routers everywhere apply the same lookup rule you learned in mission 1.',
          'Compare the prefix lengths.',
        ],
        explanation:
          'The /25s are more specific than the /24, so longest prefix match sends traffic to whoever announced them. This is how real BGP hijacks steal traffic, and why route filtering and RPKI exist.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Compare static routing, OSPF and BGP: where each is used and one weakness of each.',
        rubric: [
          {
            idea: 'Static routes are manual and do not react to failures',
            keywords: ['manual', 'typed', 'failure', 'does not adapt', 'by hand'],
          },
          {
            idea: 'OSPF works inside one organisation and picks the lowest-cost path',
            keywords: ['inside', 'cost', 'link-state', 'interior'],
          },
          {
            idea: 'BGP connects autonomous systems and can be hijacked by false announcements',
            keywords: ['autonomous', 'as', 'hijack', 'between', 'announce'],
          },
        ],
        modelAnswer:
          'Static routes are typed by hand: simple and predictable for small sites, but they do not react to failures. OSPF runs inside one organisation; routers share a full map of links and pick the lowest-cost path, and recalculate when a link fails, but a misconfigured router can disturb the whole area. BGP connects autonomous systems across the internet and chooses by policy; it trusts announcements, so a false, more specific announcement can hijack traffic.',
      },
    ],
  },
  {
    id: 'w3-m5-boss-loop',
    worldId: 'w3',
    title: 'Boss: Loop and Black Hole',
    summary: 'Three routers, two sites, and packets that never arrive. Find out why.',
    minutes: 30,
    goals: [
      'You will be able to recognise a routing loop and a black hole in `traceroute` output.',
      'You will be able to troubleshoot a path router by router, in both directions.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-loop',
        conceptId: 'w3-lookup',
        title: 'Loops and black holes',
        cards: [
          {
            text: 'Sometimes a network is broken in a strange way: every cable is fine, every router is up, and yet packets never arrive. Two classic causes are a **[[routing loop]]** and a **[[black hole]]**. In this boss mission you learn to recognise both, with `traceroute` and `show ip route`.',
          },
          {
            text: 'In a **routing loop**, two routers point at each other for the same network. Each pass lowers the TTL, so the packet does not circle forever, but it never arrives either.',
            widget: {
              kind: 'packet-walk',
              nodes: ['RA', 'RB'],
              hops: [
                {
                  at: 0,
                  label: 'TTL 64 at RA',
                  text: 'RA’s route for the destination says: send it to RB.',
                },
                {
                  at: 1,
                  label: 'TTL 63 at RB',
                  text: 'RB’s route for the same network says: send it back to RA.',
                },
                {
                  at: 0,
                  label: 'TTL 62 at RA',
                  text: 'Round and round. A traceroute would show the same two addresses alternating.',
                },
                {
                  at: 1,
                  label: 'Many hops later: TTL 0',
                  text: 'When the TTL reaches 0, a router drops the packet and sends back ICMP “time exceeded”.',
                },
              ],
            },
          },
          {
            text: 'A **black hole** is a router with no matching route and no default: the packet is dropped there. Remember that a ping needs routes in **both** directions, so a missing route can kill the reply even when the request arrives.',
          },
          {
            text: 'Troubleshoot hop by hop. `traceroute` from a PC shows how far packets get; `show ip route` on the last router that answered shows its decision. Then do the same from the other side.',
            check: {
              prompt:
                'traceroute from pcA prints 10.50.1.1, 10.50.12.2, 10.50.12.1, 10.50.12.2, … What is going on?',
              options: [
                { id: 'loop', text: 'A routing loop' },
                {
                  id: 'hole',
                  text: 'A black hole',
                  feedback:
                    'A black hole ends the trace: later hops stop answering. Here they keep answering.',
                },
                {
                  id: 'down',
                  text: 'The lab PC is switched off',
                  feedback:
                    'The probes never get past the first two routers, so they cannot tell whether the lab PC is on.',
                },
              ],
              correct: 'loop',
              why: 'The same two routers alternate: they keep handing the packet back and forth until its TTL runs out.',
            },
          },
          {
            text: 'Watch a real routing loop. R2’s route for the lab network points **back** to R1. Press play and watch the ping bounce between R1 and R2. Look at the TTL in each summary: it drops by one at every pass.',
            widget: {
              kind: 'scenario',
              title: 'A ping caught in a loop',
              scenario: {
                seed: 371,
                devices: [
                  {
                    kind: 'host',
                    id: 'pca',
                    ip: '10.50.1.10/24',
                    gateway: '10.50.1.1',
                  },
                  {
                    kind: 'host',
                    id: 'pcc',
                    ip: '10.50.3.30/24',
                    gateway: '10.50.3.1',
                  },
                  {
                    kind: 'router',
                    id: 'r1',
                    name: 'R1',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.50.1.1/24',
                      },
                      'Gi0/1': {
                        ip: '10.50.12.1/30',
                      },
                    },
                    routes: [
                      {
                        network: '10.50.3.0/24',
                        via: '10.50.12.2',
                      },
                    ],
                  },
                  {
                    kind: 'router',
                    id: 'r2',
                    name: 'R2',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.50.12.2/30',
                      },
                      'Gi0/1': {
                        ip: '10.50.23.1/30',
                      },
                    },
                    routes: [
                      {
                        network: '10.50.1.0/24',
                        via: '10.50.12.1',
                      },
                      {
                        network: '10.50.3.0/24',
                        via: '10.50.12.1',
                      },
                    ],
                  },
                  {
                    kind: 'router',
                    id: 'r3',
                    name: 'R3',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.50.3.1/24',
                      },
                      'Gi0/1': {
                        ip: '10.50.23.2/30',
                      },
                    },
                    routes: [
                      {
                        network: '10.50.1.0/24',
                        via: '10.50.23.1',
                      },
                    ],
                  },
                ],
                links: [
                  {
                    a: 'pca:eth0',
                    b: 'r1:Gi0/0',
                  },
                  {
                    a: 'r1:Gi0/1',
                    b: 'r2:Gi0/0',
                  },
                  {
                    a: 'r2:Gi0/1',
                    b: 'r3:Gi0/1',
                  },
                  {
                    a: 'r3:Gi0/0',
                    b: 'pcc:eth0',
                  },
                ],
              },
              beats: [
                {
                  device: 'pca',
                  command: 'ping -c 1 10.50.3.30',
                  caption:
                    'The ping reaches R1, which sends it to R2. R2 sends it back to R1, R1 to R2 again… The TTL falls from 64 towards 0. When it reaches 0, a router drops the packet and sends “time exceeded” back to pcA. The ping never arrives.',
                },
                {
                  device: 'r2',
                  command: 'show ip route',
                  caption:
                    'Here is the fault. On R2, the **S** line for `10.50.3.0/24` says via `10.50.12.1`: that is R1, the router the packet just came from. It should point to R3 (`10.50.23.2`).',
                },
              ],
              watch: [
                {
                  device: 'r2',
                  table: 'routes',
                },
              ],
            },
            check: {
              prompt:
                'R1 sends packets for the lab to R2, and R2 sends them back to R1. What finally happens to such a packet?',
              options: [
                {
                  id: 'forever',
                  text: 'It circles forever and slows the network down for good',
                  feedback: 'Every pass lowers the TTL. Something stops it in the end.',
                },
                {
                  id: 'ttl',
                  text: 'Its TTL reaches 0 and a router drops it, sending “time exceeded”',
                },
                {
                  id: 'arrives',
                  text: 'It arrives in the end, by luck',
                  feedback:
                    'Both routers make the same decision every time. Luck does not change a routing table.',
                },
              ],
              correct: 'ttl',
              why: 'Each hop lowers the TTL. When it reaches 0, a router drops the packet and reports “time exceeded”. A routing loop limits itself packet by packet, but it still wastes bandwidth, and traceroute shows the same addresses repeating.',
            },
          },
          {
            text: '**Recap.** A **routing loop** shows up in traceroute as the same router addresses repeating; the TTL finally kills each packet. A **black hole** shows up as a trace that stops: the packets vanish at a router with no matching route. Run `show ip route` on the last router that answered, and always check the way back too.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-break-loop',
        conceptId: 'w3-static',
        title: 'Try it: find and break a loop',
        objective:
          'pcA cannot reach pcC. Follow the path with traceroute, find the router that sends traffic the wrong way, and fix its route.',
        scenario: {
          seed: 372,
          devices: [
            {
              kind: 'host',
              id: 'pca',
              ip: '10.50.1.10/24',
              gateway: '10.50.1.1',
            },
            {
              kind: 'host',
              id: 'pcc',
              ip: '10.50.3.30/24',
              gateway: '10.50.3.1',
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: {
                'Gi0/0': {
                  ip: '10.50.1.1/24',
                },
                'Gi0/1': {
                  ip: '10.50.12.1/30',
                },
              },
              routes: [
                {
                  network: '10.50.3.0/24',
                  via: '10.50.12.2',
                },
              ],
            },
            {
              kind: 'router',
              id: 'r2',
              name: 'R2',
              interfaces: {
                'Gi0/0': {
                  ip: '10.50.12.2/30',
                },
                'Gi0/1': {
                  ip: '10.50.23.1/30',
                },
              },
              routes: [
                {
                  network: '10.50.1.0/24',
                  via: '10.50.12.1',
                },
                {
                  network: '10.50.3.0/24',
                  via: '10.50.12.1',
                },
              ],
            },
            {
              kind: 'router',
              id: 'r3',
              name: 'R3',
              interfaces: {
                'Gi0/0': {
                  ip: '10.50.3.1/24',
                },
                'Gi0/1': {
                  ip: '10.50.23.2/30',
                },
              },
              routes: [
                {
                  network: '10.50.1.0/24',
                  via: '10.50.23.1',
                },
              ],
            },
          ],
          links: [
            {
              a: 'pca:eth0',
              b: 'r1:Gi0/0',
            },
            {
              a: 'r1:Gi0/1',
              b: 'r2:Gi0/0',
            },
            {
              a: 'r2:Gi0/1',
              b: 'r3:Gi0/1',
            },
            {
              a: 'r3:Gi0/0',
              b: 'pcc:eth0',
            },
          ],
        },
        consoles: ['pca', 'pcc', 'r1', 'r2', 'r3'],
        tasks: [
          {
            device: 'pca',
            command: 'traceroute 10.50.3.30',
            why: 'Where do the packets go? traceroute shows every router on the way.',
            explain:
              'Line 1 is R1 (`10.50.1.1`). Then `10.50.12.2` (R2) and `10.50.12.1` (R1) keep alternating until traceroute gives up. The same two routers repeating means a routing loop between R1 and R2.',
          },
          {
            device: 'r2',
            command: 'show ip route',
            why: 'R1 sends lab traffic to R2, so R2 is the router that turns it back. Read its table.',
            explain:
              'Find the **S** line for `10.50.3.0/24`: via `10.50.12.1`. That is R1’s address, so R2 sends lab traffic straight back. It should go to R3, whose address on the R2–R3 link is `10.50.23.2`.',
            accept: ['sh ip route', 'sh ip ro', 'show ip ro'],
          },
          {
            device: 'r2',
            command: 'configure terminal',
            why: 'Enter configuration mode on R2.',
            explain: 'You can now type configuration commands.',
            accept: ['conf t', 'config t', 'configure t', 'conf term'],
          },
          {
            device: 'r2',
            command: 'no ip route 10.50.3.0 255.255.255.0 10.50.12.1',
            why: 'Remove the wrong route. In IOS you delete a line by typing it again with `no` in front, exactly as it was.',
            explain: 'No output: the wrong route is gone.',
          },
          {
            device: 'r2',
            command: 'ip route 10.50.3.0 255.255.255.0 10.50.23.2',
            why: 'Add the right route: the lab network goes to R3.',
            explain: 'No output: accepted. R2 now sends lab traffic forward, to R3.',
          },
          {
            device: 'pca',
            command: 'ping -c 1 10.50.3.30',
            why: 'Test from pcA. (R3 already has a route back to pcA’s network in this Try it.)',
            explain:
              '`1 received`. Look at `ttl=61`: the reply crossed three routers. The loop is gone.',
            accept: ['ping 10.50.3.30'],
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-trace-loop',
        missionOnly: true,
        conceptId: 'w3-lookup',
        prompt:
          'In the Try it, before your fix, what did `traceroute 10.50.3.30` on pcA show after the first hop?',
        answer: {
          type: 'choice',
          correct: 'repeat',
          options: [
            {
              id: 'stars',
              text: 'Only * * * from hop 2 onwards',
              feedback: 'Silence is what a black hole looks like. These routers were answering.',
            },
            { id: 'repeat', text: 'The addresses of R1 and R2 alternating, hop after hop' },
            {
              id: 'r3',
              text: 'R3, then nothing',
              feedback: 'Did the packets ever reach R3 before the fix?',
            },
          ],
        },
        hints: [
          'Each traceroute line is the router where the probe’s TTL ran out.',
          'Where did R2 send lab traffic before the fix?',
          'A packet bouncing between two routers expires at one, then the other.',
        ],
        explanation:
          'In a loop the probes expire alternately at R1 and R2, so traceroute prints them in turn until it gives up. A black hole looks different: the probes vanish and traceroute prints stars.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Write the incident note for the Try it: the fault, how you found it and how you fixed it. Then describe the other classic fault from this mission, a black hole, and how you would spot it.',
        rubric: [
          {
            idea: 'R2’s route to the lab pointed back to R1: a routing loop',
            keywords: ['loop', 'back to r1', 'r2'],
          },
          {
            idea: 'A black hole: a router with no matching route drops packets, and the trace stops there',
            keywords: ['black hole', 'no route', 'r3', 'return'],
          },
          {
            idea: 'Evidence from traceroute and show ip route',
            keywords: ['traceroute', 'show ip route', 'routing table'],
          },
          {
            idea: 'Fixed R2’s next hop so lab traffic goes to R3',
            keywords: ['10.50.23.2', 'r3', 'next hop', 'replaced', 'added'],
          },
        ],
        modelAnswer:
          'traceroute from pcA showed R1 and R2 alternating. show ip route on R2 showed its route for 10.50.3.0/24 pointing back to R1 (10.50.12.1): a routing loop, where each packet bounces until its TTL runs out. I removed that route with `no ip route ...` and added 10.50.3.0/24 via 10.50.23.2 (R3); the ping then worked. The other classic fault is a black hole: a router with no matching route (often for the replies) drops the packets, and traceroute stops with stars. You find it with show ip route on the last router that answered, in both directions.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-loop',
        conceptId: 'w3-static',
        title: 'Fix the paths',
        objective:
          'Make pcA (office) and pcC (lab) able to ping each other through R1, R2 and R3. There is more than one problem.',
        scenario: {
          seed: 35,
          devices: [
            { kind: 'host', id: 'pca', name: 'pca', ip: '10.1.0.10/24', gateway: '10.1.0.1' },
            { kind: 'host', id: 'pcc', name: 'pcc', ip: '10.3.0.30/24', gateway: '10.3.0.1' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '10.1.0.1/24' }, 'Gi0/1': { ip: '10.0.12.1/30' } },
              routes: [{ network: '10.3.0.0/24', via: '10.0.12.2' }],
            },
            {
              kind: 'router',
              id: 'r2',
              name: 'R2',
              interfaces: { 'Gi0/0': { ip: '10.0.12.2/30' }, 'Gi0/1': { ip: '10.0.23.1/30' } },
              routes: [
                { network: '10.1.0.0/24', via: '10.0.12.1' },
                { network: '10.3.0.0/24', via: '10.0.12.1' },
              ],
            },
            {
              kind: 'router',
              id: 'r3',
              name: 'R3',
              interfaces: { 'Gi0/0': { ip: '10.3.0.1/24' }, 'Gi0/1': { ip: '10.0.23.2/30' } },
            },
          ],
          links: [
            { a: 'pca:eth0', b: 'r1:Gi0/0' },
            { a: 'r1:Gi0/1', b: 'r2:Gi0/0' },
            { a: 'r2:Gi0/1', b: 'r3:Gi0/1' },
            { a: 'r3:Gi0/0', b: 'pcc:eth0' },
          ],
        },
        consoles: ['pca', 'pcc', 'r1', 'r2', 'r3'],
        checks: [
          {
            type: 'reach',
            from: 'pca',
            to: '10.3.0.30',
            description: 'pcA gets replies from pcC',
          },
          {
            type: 'reach',
            from: 'pcc',
            to: '10.1.0.10',
            description: 'pcC gets replies from pcA',
          },
        ],
        hints: [
          'Follow a packet hop by hop: at each router, which route matches 10.3.0.30, and which neighbour does it point to? Then do the same for the reply.',
          'One router sends lab traffic back the way it came (a loop). Another router has no idea where the office is (a black hole for the replies).',
          'On R2, remove the lab route that points back at R1 (use the “no” form of the exact same route) and add one via R3’s transit address. R3 needs a route to the office via R2’s address on their shared link.',
        ],
        solution: [
          { device: 'r2', command: 'conf t' },
          { device: 'r2', command: 'no ip route 10.3.0.0 255.255.255.0 10.0.12.1' },
          { device: 'r2', command: 'ip route 10.3.0.0 255.255.255.0 10.0.23.2' },
          { device: 'r3', command: 'conf t' },
          { device: 'r3', command: 'ip route 10.1.0.0 255.255.255.0 10.0.23.1' },
        ],
        difficulty: 'medium',
        tags: ['routing', 'troubleshooting'],
        minutes: 20,
        story:
          'Ticket #315: Users in the office cannot reach the lab network. Three routers sit between them: R1, R2 and R3. Every cable and interface is up, yet pings fail, and traceroute output looks strange. There may be more than one cause.',
        start:
          'Start on pcA: run `traceroute 10.3.0.30` and note which router addresses appear, and in what order.',
        writeup:
          'Two faults: R2 had a static route sending lab traffic back towards R1 (a routing loop, visible in traceroute as hops bouncing until the TTL expires), and R3 had no route back to the office. The fix is replacing R2’s route with one via R3 (`no ip route 10.3.0.0 ... 10.0.12.1` then `ip route 10.3.0.0 255.255.255.0 10.0.23.2`) and adding `ip route 10.1.0.0 255.255.255.0 10.0.23.1` on R3. Lesson: traceroute shows the path hop by hop, and a loop or a missing return route each have a distinct signature.',
      },
    ],
  },
];
