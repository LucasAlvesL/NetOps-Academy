import type { GlossaryEntry } from '../../learning/mission.model';

export const W6_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'tcpdump',
    short:
      'A command that prints the frames a computer has sent and received, one line per frame. `-e` adds MAC addresses and `-c 5` shows only the last five.',
    analogy: 'A notebook where someone writes down every letter that passes through the door.',
  },
  {
    term: 'capture filter',
    short:
      'Words that tell tcpdump or flows which frames to keep, such as `tcp port 80` or `host 10.0.0.5`. Join them with and, or and not.',
    analogy: 'A search box for your capture.',
  },
  {
    term: 'protocol dissection',
    short:
      'Taking a captured packet apart, layer by layer, to read each header field: addresses, ports, flags and the data inside.',
    analogy: 'Opening a parcel and reading every label before you look at what is inside.',
  },
  {
    term: 'tcp flags',
    short:
      'Small on/off markers in every TCP header that say what the segment is for: SYN to open, ACK to confirm, PSH to deliver data, FIN to close, RST to abort.',
    analogy: 'The ticked boxes on a form: “new request”, “reply”, “cancel”.',
  },
  {
    term: 'payload',
    short:
      'The data a packet carries, after all its headers. In tcpdump, `length 73` on a TCP line means 73 bytes of payload.',
    analogy: 'The letter inside the envelope, not the address written on it.',
  },
  {
    term: 'flow',
    short:
      'All the packets of one conversation, grouped together: the same two addresses, protocol and ports. A flow summary counts them instead of listing them.',
    analogy: 'A phone bill: who called whom and for how long, not what was said.',
  },
  {
    term: 'top talker',
    short: 'A host that sends or receives more frames than the others in a flow summary.',
    analogy: 'The loudest person in a quiet room.',
  },
  {
    term: 'baseline',
    short:
      'A record of what normal traffic looks like: who talks to whom, how much and when. You compare today’s traffic against it.',
    analogy: 'Your normal resting heart rate, which a doctor compares with today’s reading.',
  },
  {
    term: 'anomaly',
    short:
      'Something on the network that does not match the baseline: a new server, a changed MAC address, a host suddenly talking to hundreds of ports.',
    analogy: 'A car parked in your driveway that you have never seen before.',
  },
  {
    term: 'sensor',
    short:
      'A computer that receives a copy of other devices’ traffic so it can capture and analyse it, without being in the path itself.',
    analogy: 'A security camera: it watches the corridor but does not stand in the way.',
  },
];
