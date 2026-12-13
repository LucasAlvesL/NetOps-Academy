import type { GlossaryEntry } from '../../learning/mission.model';

/** Plain-language definitions for the terms linked with [[term]] in World 0. */
export const W0_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'bit',
    short: 'The smallest piece of computer information: a single 0 or 1.',
    analogy: 'Like a light switch: off is 0, on is 1.',
  },
  {
    term: 'byte',
    short: 'A group of 8 bits. One byte can hold a number from 0 to 255.',
    analogy: 'Like a row of 8 light switches read together.',
  },
  {
    term: 'octet',
    short: 'Another name for a byte: a group of 8 bits. Networking people use this word a lot.',
  },
  {
    term: 'binary',
    short:
      'Counting with only two digits, 0 and 1. Each position is worth double the one on its right.',
    analogy: 'Like counting with switches instead of fingers.',
  },
  {
    term: 'hexadecimal',
    short:
      'Counting in sixteens, with digits 0–9 and then a–f (a = 10, f = 15). One hex digit is 4 bits, so a byte is two hex digits. Often called “hex”.',
    analogy: 'A short way to write long rows of bits.',
  },
  {
    term: 'network',
    short: 'A group of devices that can send messages to each other.',
    analogy: 'Like the phone lines inside an office building.',
  },
  {
    term: 'host',
    short: 'Any device on a network that sends or receives messages: a laptop, a phone, a server.',
  },
  {
    term: 'switch',
    short:
      'A box with many sockets that joins the computers of one local network and passes each message to the right socket.',
    analogy: 'Like the post room of an office building.',
  },
  {
    term: 'ip address',
    short:
      'The number that identifies a host on a network, like `192.168.1.20`: four numbers from 0 to 255 with dots between them.',
    analogy: 'Like a phone number: others use it to reach you.',
  },
  {
    term: 'prefix length',
    short:
      'The number after the slash in `10.0.0.20/24`. It says how much of the address names the network; the rest names the host.',
    analogy: 'Like saying how many digits of a phone number are the area code.',
  },
  {
    term: 'interface',
    short:
      'A network connection point of a device, such as `eth0` on a computer or `Gi0/1` on a router. Addresses are set on interfaces.',
    analogy: 'Like a socket in the wall that a cable plugs into.',
  },
  {
    term: 'arp',
    short:
      'Address Resolution Protocol. A host asks everyone “who has this IP address?” and the owner answers with its hardware (MAC) address.',
    analogy: 'Like shouting a name in an office and waiting for someone to wave.',
  },
  {
    term: 'broadcast',
    short: 'A message sent to every device on the local network at once.',
    analogy: 'Like an announcement over the office loudspeaker.',
  },
  {
    term: 'ping',
    short:
      'A tool that sends a small “are you there?” message (an ICMP echo request) and waits for the answer (an echo reply).',
    analogy: 'Like knocking on a door and waiting for “come in”.',
  },
  {
    term: 'layer',
    short:
      'One level of the networking stack. Each layer does one job and relies on the layers below it.',
    analogy: 'Like the departments of a delivery company: packing, sorting, driving.',
  },
  {
    term: 'osi model',
    short:
      'Open Systems Interconnection model: a 7-layer map of networking. Engineers use its numbers, for example “Layer 2” for switches and MAC addresses.',
  },
  {
    term: 'port number',
    short:
      'A number from 0 to 65535 that says which program on a computer should get the data, for example 80 or 443 for a web server.',
    analogy: 'Like a flat number inside a building address.',
  },
  {
    term: 'header',
    short:
      'A small block of information that a layer puts in front of the data: addresses, type, length and so on.',
    analogy: 'Like the address written on an envelope.',
  },
  {
    term: 'encapsulation',
    short: 'Wrapping data in one header after another as it goes down the layers.',
    analogy: 'Like a letter in an envelope, inside a bigger envelope.',
  },
  {
    term: 'router',
    short: 'A device that joins different networks and passes packets between them.',
    analogy: 'Like a door between two rooms, or a post office between towns.',
  },
  {
    term: 'packet',
    short:
      'Data with an IP header: the unit that travels between networks, from the first sender to the final receiver.',
  },
  {
    term: 'frame',
    short: 'A packet wrapped in an Ethernet header, ready to cross one cable to the next device.',
    analogy: 'Like a parcel in a local delivery van that only drives to the next stop.',
  },
  {
    term: 'packet capture',
    short:
      'A recording of the frames that crossed a network connection, for reading later. `tcpdump` and Wireshark make captures.',
    analogy: 'Like a security camera recording for network traffic.',
  },
  {
    term: 'ethernet',
    short:
      'The standard used by almost all wired local networks. It defines the frame and the hardware (MAC) addresses.',
  },
  {
    term: 'ethertype',
    short:
      'The 2-byte field in an Ethernet header that says what is inside the frame: `0x0800` for IPv4, `0x0806` for ARP.',
    analogy: 'Like a “contents” label on a parcel.',
  },
  {
    term: 'ttl',
    short:
      'Time to live: a counter in every IP packet. Each router lowers it by one, and the packet is thrown away at zero, so lost packets cannot travel forever.',
  },
];
