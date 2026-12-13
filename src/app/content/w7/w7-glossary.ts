import type { GlossaryEntry } from '../../learning/mission.model';

export const W7_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'acl',
    short:
      'Access control list: an ordered list of permit and deny rules on a router interface. The first rule that matches a packet decides what happens to it.',
    analogy: 'A bouncer’s list, read from the top until a line fits.',
  },
  {
    term: 'inbound',
    short:
      'Traffic arriving at an interface from its cable. An ACL applied inbound checks packets before the router forwards them.',
    analogy: 'Checking tickets at the entrance.',
  },
  {
    term: 'outbound',
    short:
      'Traffic leaving an interface towards its cable. An ACL applied outbound checks packets just before they are sent out.',
    analogy: 'Checking bags at the exit.',
  },
  {
    term: 'implicit deny',
    short:
      'The invisible last line of every ACL: a packet that matches no rule is dropped. Nobody writes it, but it is always there.',
    analogy: 'If your name is not on the list, you are not coming in.',
  },
  {
    term: 'established',
    short:
      'An ACL keyword that matches only TCP replies, packets with ACK or RST set. It lets answers back in but never a new connection attempt.',
    analogy: 'A door that opens only for someone you already invited.',
  },
  {
    term: 'dmz',
    short:
      'Demilitarised zone: a separate network for servers the public must reach, such as a website. It keeps visitors away from the internal network.',
    analogy: 'The front room of a shop: customers may enter, but not the back office.',
  },
  {
    term: 'zone',
    short:
      'A part of the network with one level of trust, such as the internet, the DMZ or the office. Rules decide what may pass between zones.',
    analogy: 'Rooms in a building, each with its own key.',
  },
  {
    term: 'segmentation',
    short:
      'Splitting a network into zones and giving each one only the access it needs. A break-in in one zone then cannot easily reach the others.',
    analogy: 'Watertight compartments in a ship: one leak does not sink it.',
  },
  {
    term: 'vpn',
    short:
      'Virtual private network: an encrypted tunnel across the internet, between two sites or between a remote worker and the office.',
    analogy: 'A sealed pipe laid through a public street.',
  },
  {
    term: 'zero trust',
    short:
      'An approach where no zone is trusted by default. Every request must prove who it comes from and that it is allowed, even from inside.',
    analogy: 'Showing your badge at every door, not just the front gate.',
  },
  {
    term: 'ids',
    short:
      'Intrusion detection system: a sensor that watches traffic and raises an alert when it matches a rule. It never blocks anything.',
    analogy: 'A burglar alarm: it rings, but it does not lock the door.',
  },
  {
    term: 'ips',
    short:
      'Intrusion prevention system: like an IDS, but it sits in the path of the traffic and can drop what matches a rule.',
    analogy: 'A guard at the door who can turn people away.',
  },
  {
    term: 'mirror port',
    short:
      'A switch port that receives a copy of the frames from other ports. A sensor plugged into it sees the traffic without touching the originals.',
    analogy: 'A CCTV screen: you watch the corridor without standing in it.',
  },
  {
    term: 'snort rule',
    short:
      'One line telling an IDS what to look for, in the format used by the Snort tool: action, protocol, addresses, ports and options in brackets.',
  },
  {
    term: 'sid',
    short:
      'Signature id: the unique number of an IDS rule. Each alert carries it, so you can see which rule fired.',
    analogy: 'A case number on a police report.',
  },
  {
    term: 'dhcp starvation',
    short:
      'An attack where one machine pretends to be many new clients and asks for an address for each, until the DHCP pool is empty and real clients get nothing.',
    analogy: 'One person booking every table in a restaurant under false names.',
  },
  {
    term: 'port security',
    short:
      'A switch feature that limits how many MAC addresses one port accepts. By default the limit is one.',
    analogy: 'One badge per desk: a second person cannot sit there.',
  },
  {
    term: 'violation mode',
    short:
      'What port security does when a port sees one MAC too many: shut the port down (shutdown), drop and count (restrict), or drop silently (protect).',
  },
  {
    term: 'defense in depth',
    short:
      'Using several independent layers of protection, so one mistake or one broken layer does not open everything.',
    analogy: 'A castle with a moat, a wall and a locked keep.',
  },
];
