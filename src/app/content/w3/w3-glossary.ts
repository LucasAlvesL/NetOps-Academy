import type { GlossaryEntry } from '../../learning/mission.model';

export const W3_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'next hop',
    short:
      'The next router a packet is handed to on its way. It is always a neighbour on a directly connected link.',
    analogy: 'In a relay race, the runner you pass the baton to.',
  },
  {
    term: 'longest prefix match',
    short:
      'The rule routers use when several routes fit an address: the route with the longest prefix (the most network bits) wins.',
    analogy:
      'A letter for “Flat 4, 12 High Street” goes to the most precise address you know, not just to the town.',
  },
  {
    term: 'static route',
    short:
      'A route typed in by hand with `ip route`. It stays exactly as written until someone changes it.',
    analogy: 'Directions written on paper: they do not change when a road closes.',
  },
  {
    term: 'connected route',
    short:
      'A route the router adds by itself for a network on one of its own interfaces. Shown as **C** in `show ip route`.',
  },
  {
    term: 'transit link',
    short: 'A small network (often a /30) that only joins two routers. No computers live on it.',
    analogy: 'A bridge between two towns: you cross it, you do not live on it.',
  },
  {
    term: 'default route',
    short:
      'The route `0.0.0.0/0`. It matches every address but loses to any more specific route, so it catches only what nothing else matches.',
    analogy: 'At a post office, the box marked “everything else”.',
  },
  {
    term: 'gateway of last resort',
    short: 'The next hop of a router’s default route. `show ip route` shows it near the top.',
  },
  {
    term: 'dynamic routing',
    short:
      'Routers share what they know with each other and build their routes by themselves, and they reroute when a link fails.',
    analogy: 'A sat-nav that gets traffic news, instead of a paper map.',
  },
  {
    term: 'ospf',
    short:
      'Open Shortest Path First: a dynamic routing protocol used inside one organisation. Each router learns the full map and picks the path with the lowest total cost.',
  },
  {
    term: 'link cost',
    short:
      'A number OSPF gives each link. Faster links get lower costs; the path with the lowest total wins.',
    analogy: 'Travel time on a map: you pick the quickest total route, not the fewest roads.',
  },
  {
    term: 'bgp',
    short:
      'Border Gateway Protocol: the routing protocol between organisations. It joins the networks that make up the internet.',
  },
  {
    term: 'autonomous system',
    short:
      'A network run by one organisation, such as an internet provider, with its own number (AS number). BGP connects autonomous systems.',
  },
  {
    term: 'bgp hijack',
    short:
      'Someone announces addresses in BGP that are not theirs, often a more specific prefix, so traffic for those addresses goes to them.',
    analogy: 'Putting up a fake, more precise road sign that sends drivers to your car park.',
  },
  {
    term: 'routing loop',
    short:
      'Two or more routers send packets back and forth to each other. Each packet circles until its TTL reaches 0.',
    analogy: 'Two people each pointing a lost tourist to the other one.',
  },
  {
    term: 'black hole',
    short:
      'A place in the network where packets disappear, for example a router with no route for them. traceroute stops there.',
  },
];
