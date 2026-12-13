import { describe, expect, it } from 'vitest';
import { Ipv4 } from '../addressing/ipv4';
import { TcpSegment } from '../packets';
import { TimeMs } from '../scheduler';
import { ip } from '../testing/lan';
import { TcpService, httpRequest, httpService, parseHttpResponse, tcpService } from './services';
import { TcpIo, TcpStack } from './tcp';

/** Two TCP stacks joined by a 1 ms wire, driven by a tiny event queue. */
class Wire {
  now = 0;
  private queue: { at: number; action: () => void }[] = [];
  readonly stacks = new Map<Ipv4, TcpStack>();
  /** 'deliver' normally; 'drop' loses every segment; 'none' has no route; 'unreachable' fires the ICMP callback. */
  mode: 'deliver' | 'drop' | 'none' | 'unreachable' = 'deliver';

  schedule(delay: number, action: () => void): void {
    this.queue.push({ at: this.now + delay, action });
    this.queue.sort((a, b) => a.at - b.at);
  }

  run(): void {
    for (let next = this.queue.shift(); next; next = this.queue.shift()) {
      this.now = next.at;
      next.action();
    }
  }

  add(address: string, services: TcpService[] = [], hasAddress = true): TcpStack {
    const self = ip(address);
    const io: TcpIo = {
      now: () => this.now as TimeMs,
      schedule: (d, a) => this.schedule(d, a),
      localAddress: () => (hasAddress ? self : null),
      services: () => new Map(services.map((s) => [s.port, s])),
      send: (dst: Ipv4, seg: TcpSegment, onUnreachable?: () => void) => {
        if (this.mode === 'none') return false;
        if (this.mode === 'unreachable') this.schedule(1, () => onUnreachable?.());
        if (this.mode === 'deliver')
          this.schedule(1, () => this.stacks.get(dst)?.receive(self, seg));
        return true;
      },
    };
    const stack = new TcpStack(io, 1);
    this.stacks.set(self, stack);
    return stack;
  }
}

const SERVER = ip('10.0.0.80');

describe('TcpStack', () => {
  it('fetches a page over HTTP', () => {
    const wire = new Wire();
    const client = wire.add('10.0.0.10');
    wire.add('10.0.0.80', [httpService(80, 'hello')]);
    const session = client.connect(SERVER, 80, { request: httpRequest('web', '/') });
    wire.run();
    expect(session).toMatchObject({ outcome: 'open', done: true });
    expect(parseHttpResponse(session.response)).toEqual({
      status: 'HTTP/1.1 200 OK',
      body: 'hello',
    });
  });

  it('reads a service banner', () => {
    const wire = new Wire();
    const client = wire.add('10.0.0.10');
    wire.add('10.0.0.80', [tcpService(22, 'ssh', 'SSH-2.0-OpenSSH_9.6')]);
    const session = client.connect(SERVER, 22, { read: true });
    wire.run();
    expect(session.outcome).toBe('open');
    expect(session.response).toContain('SSH-2.0-OpenSSH_9.6');
  });

  it('is refused (RST) on a closed port', () => {
    const wire = new Wire();
    const client = wire.add('10.0.0.10');
    wire.add('10.0.0.80');
    const session = client.connect(SERVER, 23);
    wire.run();
    expect(session).toMatchObject({ outcome: 'refused', done: true });
  });

  it('times out when SYNs vanish and lists the socket meanwhile', () => {
    const wire = new Wire();
    wire.mode = 'drop';
    const client = wire.add('10.0.0.10');
    const session = client.connect(SERVER, 80, { timeoutMs: 2_000 });
    expect(client.sockets()).toEqual([
      { localPort: 49_152, remote: SERVER, remotePort: 80, state: 'SYN-SENT' },
    ]);
    wire.run();
    expect(session.outcome).toBe('timeout');
    expect(wire.now).toBe(2_000);
  });

  it('reports no-route without an address or a route', () => {
    const wire = new Wire();
    expect(wire.add('10.0.0.10', [], false).connect(SERVER, 80).outcome).toBe('no-route');
    wire.mode = 'none';
    expect(wire.add('10.0.0.11').connect(SERVER, 80)).toMatchObject({
      outcome: 'no-route',
      done: true,
    });
  });

  it('reports unreachable and filtered from ICMP errors', () => {
    const wire = new Wire();
    wire.mode = 'unreachable';
    const unreachable = wire.add('10.0.0.10').connect(SERVER, 80);
    wire.run();
    expect(unreachable.outcome).toBe('unreachable');

    wire.mode = 'drop';
    const client = wire.add('10.0.0.11');
    const filtered = client.connect(SERVER, 443);
    client.icmpError(client.sockets()[0].localPort, SERVER, 443, 'filtered');
    expect(filtered.outcome).toBe('filtered');
  });

  it('rejects invalid ports', () => {
    expect(() => new Wire().add('10.0.0.10').connect(SERVER, 0)).toThrow(/Invalid port/);
  });
});
