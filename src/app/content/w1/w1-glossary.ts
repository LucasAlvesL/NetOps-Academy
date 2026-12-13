import type { GlossaryEntry } from '../../learning/mission.model';

/** Plain-language definitions for the terms linked with [[term]] in World 1. */
export const W1_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'mac address',
    short:
      'The hardware address of a network card: 6 bytes in hex, like `3c:22:fb:0a:11:7e`. It is used to deliver frames on the local network.',
    analogy: 'Like the name on a mailbox inside one building.',
  },
  {
    term: 'oui',
    short:
      'Organizationally Unique Identifier: the first 3 bytes of a MAC address, which name the manufacturer of the network card.',
  },
  {
    term: 'mac address table',
    short:
      'The list a switch keeps of which MAC address lives behind which port. It is also called the CAM table.',
    analogy: 'Like a receptionist’s list of who sits at which desk.',
  },
  {
    term: 'switch port',
    short: 'One socket on a switch, with a name such as `Fa0/1` (FastEthernet 0/1).',
  },
  {
    term: 'flooding',
    short:
      'When a switch does not know where a destination is (or the frame is a broadcast), it copies the frame out of every port except the one it came in on.',
    analogy: 'Like asking every room when you do not know where someone sits.',
  },
  {
    term: 'arp cache',
    short:
      'The short-lived list a computer keeps of IP addresses and the MAC addresses that answered for them. `ip neigh` shows it.',
    analogy: 'Like a phone’s list of recent calls.',
  },
  {
    term: 'arp spoofing',
    short:
      'An attack where a device sends fake ARP answers, so other computers send their traffic to the attacker.',
    analogy: 'Like someone changing the name on your mailbox to steal your post.',
  },
  {
    term: 'loop',
    short:
      'Two or more paths between the same switches, forming a circle that frames can travel around forever.',
    analogy: 'Like a roundabout with no exit.',
  },
  {
    term: 'broadcast storm',
    short:
      'Broadcasts circling a loop and multiplying until the network is so full that nothing else can pass.',
    analogy: 'Like an echo that keeps getting louder until nobody can talk.',
  },
  {
    term: 'spanning tree',
    short:
      'Spanning Tree Protocol (STP): switches find loops by themselves and block a backup link until it is needed.',
    analogy: 'Like closing one road of a roundabout to stop cars going round forever.',
  },
  {
    term: 'vlan',
    short:
      'Virtual LAN: one physical switch network split into separate networks. Broadcasts stay inside their own VLAN.',
    analogy: 'Like walls inside an open-plan office.',
  },
  {
    term: 'cisco ios',
    short:
      'The operating system of Cisco routers and switches. You control it by typing commands, in different modes shown by the prompt.',
  },
];
