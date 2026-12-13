import { describe, expect, it } from 'vitest';
import { parseCidr } from '../addressing/ipv4';
import { parseMac } from '../addressing/mac';
import { DhcpMessage, DhcpOp, UdpPayload } from '../packets';
import { ip } from '../testing/lan';
import {
  DhcpServer,
  DnsServer,
  describePool,
  httpRequest,
  httpService,
  normalizeName,
  parseHttpResponse,
  tcpService,
} from './services';

describe('HTTP service', () => {
  const web = httpService(80, '<h1>hi</h1>');

  it('waits for the full header, then answers GET with 200', () => {
    expect(web.respond('GET / HTTP/1.1\r\n')).toBeNull();
    const parsed = parseHttpResponse(web.respond(httpRequest('example.com', '/'))!);
    expect(parsed).toEqual({ status: 'HTTP/1.1 200 OK', body: '<h1>hi</h1>' });
  });

  it('answers other methods with 405', () => {
    const reply = web.respond('POST / HTTP/1.1\r\nHost: x\r\n\r\n')!;
    expect(parseHttpResponse(reply)?.status).toBe('HTTP/1.1 405 Method Not Allowed');
  });

  it('rejects invalid ports and unparsable responses', () => {
    expect(() => tcpService(0, 'x')).toThrow(/Invalid port/);
    expect(() => httpService(70_000, '')).toThrow(/Invalid port/);
    expect(parseHttpResponse('garbage')).toBeNull();
  });
});

describe('DnsServer', () => {
  const query = (name: string): UdpPayload => ({
    app: 'dns',
    id: 7,
    response: false,
    name,
    rcode: 'noerror',
    answers: [],
  });

  it('resolves names case-insensitively and ignores a trailing dot', () => {
    const dns = new DnsServer({ 'Web.Corp.Local': ip('10.0.0.80') });
    const reply = dns.handle(query('web.corp.local.'));
    expect(reply).toMatchObject({ app: 'dns', id: 7, response: true, rcode: 'noerror' });
    expect(reply?.app === 'dns' && reply.answers[0].ip).toBe(ip('10.0.0.80'));
    expect(normalizeName(' A.B. ')).toBe('a.b');
  });

  it('returns NXDOMAIN for unknown names and ignores responses', () => {
    const dns = new DnsServer();
    expect(dns.handle(query('nope.local'))).toMatchObject({ rcode: 'nxdomain', answers: [] });
    expect(
      dns.handle({ app: 'dns', id: 1, response: true, name: 'x', rcode: 'noerror', answers: [] }),
    ).toBeNull();
  });
});

describe('DhcpServer', () => {
  const ctx = { from: 0, local: parseCidr('192.168.1.1/24') };
  const macA = parseMac('00:00:00:00:00:0a');
  const macB = parseMac('00:00:00:00:00:0b');

  function msg(op: DhcpOp, mac = macA, extra: Partial<DhcpMessage> = {}): DhcpMessage {
    return {
      app: 'dhcp',
      op,
      xid: 1,
      clientMac: mac,
      ciaddr: 0,
      yiaddr: 0,
      serverId: null,
      requestedIp: null,
      prefix: null,
      router: null,
      dns: null,
      leaseSeconds: null,
      ...extra,
    };
  }

  function server(): DhcpServer {
    const dhcp = new DhcpServer();
    const pool = dhcp.pool('LAN');
    pool.network = parseCidr('192.168.1.0/24');
    pool.router = ip('192.168.1.1');
    pool.dns = ip('8.8.8.8');
    return dhcp;
  }

  function lease(dhcp: DhcpServer, mac = macA): DhcpMessage {
    const offer = dhcp.handle(msg('discover', mac), ctx) as DhcpMessage;
    return dhcp.handle(
      msg('request', mac, { requestedIp: offer.yiaddr, serverId: ctx.local.address }),
      ctx,
    ) as DhcpMessage;
  }

  it('completes DORA with the lowest free address and pool options', () => {
    const dhcp = server();
    const ack = lease(dhcp);
    expect(ack).toMatchObject({
      op: 'ack',
      yiaddr: ip('192.168.1.2'),
      prefix: 24,
      router: ip('192.168.1.1'),
      dns: ip('8.8.8.8'),
    });
    expect(dhcp.bindingList()).toEqual([{ ip: ip('192.168.1.2'), mac: macA, pool: 'LAN' }]);
  });

  it('skips excluded addresses and addresses offered to others', () => {
    const dhcp = server();
    dhcp.exclude(ip('192.168.1.2'), ip('192.168.1.9'));
    expect((dhcp.handle(msg('discover', macA), ctx) as DhcpMessage).yiaddr).toBe(
      ip('192.168.1.10'),
    );
    expect((dhcp.handle(msg('discover', macB), ctx) as DhcpMessage).yiaddr).toBe(
      ip('192.168.1.11'),
    );
  });

  it('gives a returning client its existing lease', () => {
    const dhcp = server();
    lease(dhcp);
    expect((dhcp.handle(msg('discover'), ctx) as DhcpMessage).yiaddr).toBe(ip('192.168.1.2'));
  });

  it('NAKs a request for an address it never offered', () => {
    const dhcp = server();
    expect(
      dhcp.handle(msg('request', macA, { requestedIp: ip('192.168.1.200') }), ctx),
    ).toMatchObject({ op: 'nak', router: null });
  });

  it('stays silent when the client picked another server', () => {
    const dhcp = server();
    dhcp.handle(msg('discover'), ctx);
    expect(
      dhcp.handle(
        msg('request', macA, { requestedIp: ip('192.168.1.2'), serverId: ip('192.168.1.254') }),
        ctx,
      ),
    ).toBeNull();
  });

  it('frees the address on release', () => {
    const dhcp = server();
    lease(dhcp);
    dhcp.handle(msg('release', macA, { ciaddr: ip('192.168.1.2') }), ctx);
    expect(dhcp.bindingList()).toEqual([]);
  });

  it('gives no offer when the pool is exhausted or no pool matches', () => {
    const dhcp = new DhcpServer();
    dhcp.pool('TINY').network = parseCidr('192.168.1.0/30'); // .1 server, .2 the only host
    lease(dhcp, macA);
    expect(dhcp.handle(msg('discover', macB), ctx)).toBeNull();
    expect(dhcp.handle(msg('discover'), { from: 0, local: parseCidr('10.0.0.1/24') })).toBeNull();
  });

  it('removing a pool drops its bindings; exclusion ranges must be ordered', () => {
    const dhcp = server();
    lease(dhcp);
    expect(dhcp.removePool('LAN')).toBe(true);
    expect(dhcp.bindingList()).toEqual([]);
    expect(() => dhcp.exclude(ip('10.0.0.9'), ip('10.0.0.1'))).toThrow(/end address/);
  });

  it('describes a pool for show output', () => {
    expect(describePool(server().poolList()[0])).toBe('LAN 192.168.1.0/24');
  });
});
