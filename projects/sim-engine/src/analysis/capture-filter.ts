import { Ipv4Cidr, inSubnet, isIpv4, parseCidr, parseIpv4 } from '../addressing/ipv4';
import { SimError } from '../errors';
import { EthernetFrame } from '../packets';

/**
 * A subset of tcpdump/BPF capture filters:
 *
 *   arp | ip | icmp | tcp | udp
 *   [src|dst] host <ip>      [src|dst] net <ip/prefix>      [src|dst] port <n>
 *   not / ! , and / && , or / || , parentheses, and implicit "and" (`tcp port 80`)
 *
 * `and` binds tighter than `or`, as in tcpdump. An empty filter matches everything.
 */
export type CaptureFilter = (frame: EthernetFrame) => boolean;

type Direction = 'src' | 'dst' | 'any';

export function compileFilter(text: string): CaptureFilter {
  const tokens = tokenize(text);
  if (tokens.length === 0) return () => true;
  const parser = new Parser(tokens);
  const filter = parser.expression();
  parser.end();
  return filter;
}

function tokenize(text: string): string[] {
  return text
    .replace(/([()!])/g, ' $1 ')
    .replace(/&&/g, ' and ')
    .replace(/\|\|/g, ' or ')
    .trim()
    .split(/\s+/)
    .filter((t) => t !== '')
    .map((t) => t.toLowerCase());
}

function syntaxError(detail: string): SimError {
  return new SimError('invalid-argument', `syntax error in filter expression: ${detail}`);
}

class Parser {
  private index = 0;
  constructor(private readonly tokens: readonly string[]) {}

  expression(): CaptureFilter {
    let left = this.conjunction();
    while (this.peek() === 'or') {
      this.index++;
      const right = this.conjunction();
      const l = left;
      left = (f) => l(f) || right(f);
    }
    return left;
  }

  end(): void {
    const token = this.peek();
    if (token !== undefined) throw syntaxError(`unexpected "${token}"`);
  }

  private conjunction(): CaptureFilter {
    let left = this.unary();
    for (;;) {
      const token = this.peek();
      if (token === 'and') this.index++;
      else if (token === undefined || token === 'or' || token === ')') return left;
      // anything else: implicit "and", e.g. `tcp port 80`
      const right = this.unary();
      const l = left;
      left = (f) => l(f) && right(f);
    }
  }

  private unary(): CaptureFilter {
    const token = this.peek();
    if (token === 'not' || token === '!') {
      this.index++;
      const inner = this.unary();
      return (f) => !inner(f);
    }
    if (token === '(') {
      this.index++;
      const inner = this.expression();
      if (this.next() !== ')') throw syntaxError('missing ")"');
      return inner;
    }
    return this.primitive();
  }

  private primitive(): CaptureFilter {
    const token = this.next();
    switch (token) {
      case undefined:
        throw syntaxError('expression ends too early');
      case 'arp':
        return (f) => f.payload.kind === 'arp';
      case 'ip':
        return (f) => f.payload.kind === 'ipv4';
      case 'icmp':
      case 'tcp':
      case 'udp':
        return (f) => f.payload.kind === 'ipv4' && f.payload.payload.protocol === token;
      case 'src':
      case 'dst':
        return this.qualified(token);
      case 'host':
      case 'net':
      case 'port':
        this.index--;
        return this.qualified('any');
      default:
        if (isIpv4(token)) return hostFilter(parseIpv4(token), 'any');
        throw syntaxError(`unknown keyword "${token}"`);
    }
  }

  private qualified(direction: Direction): CaptureFilter {
    let kind = this.next();
    let value: string | undefined;
    if (kind !== undefined && isIpv4(kind)) {
      value = kind; // `src 10.0.0.1` means `src host 10.0.0.1`
      kind = 'host';
    } else {
      value = this.next();
    }
    if (value === undefined) throw syntaxError(`"${kind ?? direction}" needs a value`);
    switch (kind) {
      case 'host':
        if (!isIpv4(value)) throw syntaxError(`"${value}" is not an IPv4 address`);
        return hostFilter(parseIpv4(value), direction);
      case 'net':
        return netFilter(parseNet(value), direction);
      case 'port': {
        const port = Number(value);
        if (!Number.isInteger(port) || port < 0 || port > 65_535) {
          throw syntaxError(`illegal port number ${value}`);
        }
        return portFilter(port, direction);
      }
      default:
        throw syntaxError(`expected host, net or port after "${direction}"`);
    }
  }

  private peek(): string | undefined {
    return this.tokens[this.index];
  }

  private next(): string | undefined {
    return this.tokens[this.index++];
  }
}

function parseNet(text: string): Ipv4Cidr {
  try {
    const cidr = parseCidr(text);
    return cidr;
  } catch {
    throw syntaxError(`"${text}" is not a network like 10.0.0.0/24`);
  }
}

/** Source and destination IPv4 addresses of a frame (ARP: sender and target). */
function addresses(frame: EthernetFrame): { src: number; dst: number } {
  const p = frame.payload;
  return p.kind === 'arp' ? { src: p.senderIp, dst: p.targetIp } : { src: p.src, dst: p.dst };
}

function hostFilter(ip: number, direction: Direction): CaptureFilter {
  return (f) => {
    const a = addresses(f);
    return (direction !== 'dst' && a.src === ip) || (direction !== 'src' && a.dst === ip);
  };
}

function netFilter(net: Ipv4Cidr, direction: Direction): CaptureFilter {
  return (f) => {
    const a = addresses(f);
    return (
      (direction !== 'dst' && inSubnet(a.src, net)) || (direction !== 'src' && inSubnet(a.dst, net))
    );
  };
}

function portFilter(port: number, direction: Direction): CaptureFilter {
  return (f) => {
    if (f.payload.kind !== 'ipv4') return false;
    const t = f.payload.payload;
    if (t.protocol === 'icmp') return false;
    return (
      (direction !== 'dst' && t.srcPort === port) || (direction !== 'src' && t.dstPort === port)
    );
  };
}
