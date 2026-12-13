import type { GlossaryEntry } from '../../learning/mission.model';

export const W4_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'tcp',
    short:
      'Transmission Control Protocol: opens a connection, numbers every byte, confirms what arrives and sends again what is lost.',
    analogy: 'Registered post with a receipt for every letter.',
  },
  {
    term: 'udp',
    short:
      'User Datagram Protocol: sends each message once, with no connection and no receipt. Fast and light, but nothing is resent.',
    analogy: 'A postcard: quick and cheap, but you never know if it arrived.',
  },
  {
    term: 'three-way handshake',
    short:
      'How TCP opens a connection: SYN from the client, SYN-ACK from the server, ACK from the client.',
    analogy: '“Hello?” — “Hello, I hear you!” — “Great, let’s talk.”',
  },
  {
    term: 'sequence number',
    short:
      'The number TCP gives the bytes it sends, so the receiver can put them in order and say exactly what it has received.',
    analogy: 'Page numbers in a book that arrives one page at a time.',
  },
  {
    term: 'syn',
    short:
      'Synchronise: the first TCP message, asking to open a connection and carrying a starting sequence number.',
  },
  {
    term: 'ack',
    short:
      'Acknowledge: a TCP message that confirms what was received. `ack=1001` means “send byte 1001 next”.',
  },
  {
    term: 'rst',
    short:
      'Reset: a TCP message that aborts a connection at once. A computer sends it when nothing listens on the requested port.',
    analogy: 'A door slammed shut: someone is home, but not for you.',
  },
  {
    term: 'port scanner',
    short:
      'A tool that tries many ports on a computer and sorts the answers into open, closed and filtered.',
    analogy: 'Walking along a hallway and knocking on every door.',
  },
  {
    term: 'socket',
    short: 'An IP address plus a port, such as `10.0.0.80:443`. A connection joins two sockets.',
  },
  {
    term: 'ephemeral port',
    short:
      'A short-lived, random high port that a client uses as its source port. Each new connection gets a new one.',
  },
  {
    term: 'ssh',
    short: 'Secure Shell: encrypted remote login, on TCP port 22.',
  },
  {
    term: 'telnet',
    short:
      'An old remote-login protocol on TCP port 23. It sends everything, passwords too, as readable text.',
  },
  {
    term: 'access list',
    short:
      'An ACL: a numbered list of permit and deny rules on a router. The first rule that matches a packet decides.',
    analogy: 'A bouncer’s guest list, read from the top.',
  },
  {
    term: 'datagram',
    short: 'One UDP message, sent on its own, with no connection around it.',
  },
  {
    term: 'window',
    short:
      'How many bytes a TCP receiver can take before the sender must wait for an acknowledgement.',
    analogy: 'How many plates a waiter may carry before going back to the kitchen.',
  },
  {
    term: 'retransmission',
    short: 'Sending data again because no acknowledgement came back in time.',
  },
];
