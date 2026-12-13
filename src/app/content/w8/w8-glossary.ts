import type { GlossaryEntry } from '../../learning/mission.model';

export const W8_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'reconnaissance',
    short:
      'The first stage of an attack: mapping which hosts are up and which services they offer, before trying to break in.',
    analogy: 'A burglar walking round the house to count the doors and windows.',
  },
  {
    term: 'port scan',
    short:
      'Trying many ports on a host to see which answer. An open port replies SYN-ACK; a closed one replies RST.',
    analogy: 'Knocking on every door in a hallway to hear who answers.',
  },
  {
    term: 'threshold',
    short:
      'A limit in an IDS rule: it fires only when one source does something many times in a short period, such as sending many SYNs.',
    analogy: 'One knock is a visitor; fifty knocks in a minute is worth a look.',
  },
  {
    term: 'static arp entry',
    short:
      'An ARP cache entry typed in by hand. It never expires and forged ARP replies cannot overwrite it.',
    analogy: 'A phone number written in ink, not in pencil.',
  },
  {
    term: 'dynamic arp inspection',
    short:
      'A switch feature that checks every ARP reply against the known pairs of IP and MAC addresses, and drops replies that lie.',
    analogy: 'A receptionist who checks each caller’s name against the staff list.',
  },
  {
    term: 'rogue dhcp server',
    short:
      'A DHCP server that should not be there. It hands out addresses and can name itself as gateway, so new clients send it their traffic.',
    analogy: 'A fake information desk that sends visitors down the wrong corridor.',
  },
  {
    term: 'dhcp snooping',
    short:
      'A switch feature that lets only trusted ports, the ones towards the real DHCP server, send DHCP offers. Offers from any other port are dropped.',
  },
  {
    term: 'syn flood',
    short:
      'An attack that sends many connection requests and never finishes the handshake. The half-open connections fill the server’s table, so real users cannot connect.',
    analogy: 'Ringing a restaurant to book every table, then never turning up.',
  },
  {
    term: 'lateral movement',
    short: 'An attacker who controls one machine moving on to others inside the same network.',
    analogy: 'A burglar who got in through one window now trying the inside doors.',
  },
];
