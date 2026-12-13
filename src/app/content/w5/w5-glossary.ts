import type { GlossaryEntry } from '../../learning/mission.model';

export const W5_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'dhcp',
    short:
      'Dynamic Host Configuration Protocol: hands a new device its IP address, mask, gateway and DNS server automatically.',
    analogy: 'A hotel reception that gives every new guest a room key and a map.',
  },
  {
    term: 'lease',
    short:
      'An address that a DHCP server lends to a client for a set time. The client must renew it, or the server may give it to someone else.',
    analogy: 'A library book: yours until the due date, unless you renew it.',
  },
  {
    term: 'dns',
    short:
      'Domain Name System: turns names such as `intranet.corp` into IP addresses. Clients ask a DNS server on port 53.',
    analogy: 'The contacts app on your phone: you tap a name, it dials the number.',
  },
  {
    term: 'a record',
    short: 'A DNS entry that maps a name to an IPv4 address. AAAA is the same for IPv6.',
  },
  {
    term: 'nxdomain',
    short:
      'The DNS answer “no such name”. A server did reply, but it has no record for the name you asked about.',
  },
  {
    term: 'pat',
    short:
      'Port Address Translation, or NAT overload: many inside hosts share one public address, told apart by port numbers.',
    analogy:
      'One office phone number with extensions: callers dial the same number, the extension finds the person.',
  },
  {
    term: 'http',
    short:
      'Hypertext Transfer Protocol: how browsers ask web servers for pages. Plain, readable text over TCP port 80.',
  },
  {
    term: 'status code',
    short:
      'The three-digit number at the start of an HTTP response: 2xx success, 3xx redirect, 4xx client error, 5xx server error.',
  },
  {
    term: 'tls',
    short:
      'Transport Layer Security: encrypts a connection, detects changes to it, and proves the server’s identity. HTTPS is HTTP inside TLS, on port 443.',
    analogy: 'A sealed, tamper-proof envelope instead of a postcard.',
  },
  {
    term: 'certificate',
    short:
      'A digital document that ties a server’s name to its public key. A certificate authority signs it, so browsers can trust it.',
    analogy: 'A passport: it names you, and a trusted authority vouches for it.',
  },
  {
    term: 'certificate authority',
    short:
      'A CA: an organisation that browsers trust to check who owns a name and to sign certificates for it.',
    analogy: 'The passport office.',
  },
];
