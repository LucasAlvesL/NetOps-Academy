import { formatMacCisco, parseMac } from '../addressing/mac';
import { Switch, ViolationMode } from '../devices/switch';
import { SimError } from '../errors';
import { IOS_INVALID, IosCommand, IosContext, resolveInterface } from './ios';
import { CliResult, fail, ok } from './result';

/** Cisco port security on access ports: the fix for MAC flooding and DHCP starvation. */
export const PORT_SECURITY_COMMANDS: readonly IosCommand<Switch>[] = [
  {
    pattern: ['switchport', 'port-security'],
    modes: ['config-if'],
    help: 'switchport port-security           enable port security on this port',
    run: (ctx) => configure(ctx, { enabled: true }),
  },
  {
    pattern: ['no', 'switchport', 'port-security'],
    modes: ['config-if'],
    help: 'no switchport port-security        disable port security',
    run: (ctx) => configure(ctx, { enabled: false }),
  },
  {
    pattern: ['switchport', 'port-security', 'maximum', '<n>'],
    modes: ['config-if'],
    help: 'switchport port-security maximum <n>   allowed MAC addresses (default 1)',
    run: (ctx) => configure(ctx, { maximum: Number(ctx.args[0]) }),
  },
  {
    pattern: ['switchport', 'port-security', 'mac-address', '<mac|sticky>'],
    modes: ['config-if'],
    help: 'switchport port-security mac-address <mac>|sticky   fixed or learned-and-kept MACs',
    run: (ctx) =>
      ctx.args[0]?.toLowerCase() === 'sticky'
        ? configure(ctx, { sticky: true })
        : configure(ctx, { secureMac: parseMac(ctx.args[0] ?? '') }),
  },
  {
    pattern: ['switchport', 'port-security', 'violation', '<mode>'],
    modes: ['config-if'],
    help: 'switchport port-security violation shutdown|restrict|protect   what to do on a violation',
    run: (ctx) => {
      const mode = ctx.args[0]?.toLowerCase();
      if (mode !== 'shutdown' && mode !== 'restrict' && mode !== 'protect') {
        return fail([IOS_INVALID]);
      }
      return configure(ctx, { violation: mode as ViolationMode });
    },
  },
  {
    pattern: ['show', 'port-security'],
    modes: ['exec'],
    help: 'show port-security                 secure ports and violation counts',
    run: ({ device }) => ok(summary(device)),
  },
  {
    pattern: ['show', 'port-security', 'interface', '<...>'],
    modes: ['exec'],
    help: 'show port-security interface <if>  details for one port',
    run: ({ device, args }) =>
      guard(() => ok(detail(device, resolveInterface(device.ports, args[0] ?? '')))),
  },
];

function configure(
  ctx: IosContext<Switch>,
  change: Parameters<Switch['configurePortSecurity']>[1],
): CliResult {
  return guard(() => {
    if (!ctx.state.iface) return fail([IOS_INVALID]);
    ctx.device.configurePortSecurity(ctx.state.iface, change);
    return ok();
  });
}

function summary(sw: Switch): string[] {
  const rows = sw.ports
    .map((p) => sw.portSecurity(p))
    .filter((s) => s.enabled)
    .map(
      (s) =>
        `${s.port.padEnd(13)}${String(s.maximum).padStart(8)}${String(s.secureMacs.length).padStart(13)}${String(s.violations).padStart(19)}         ${capitalise(s.violation)}`,
    );
  return [
    'Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action',
    '                (Count)       (Count)          (Count)',
    '---------------------------------------------------------------------------',
    ...rows,
  ];
}

function detail(sw: Switch, port: string): string[] {
  const s = sw.portSecurity(port);
  const status = !s.enabled ? 'Disabled' : sw.isErrDisabled(port) ? 'Secure-shutdown' : 'Secure-up';
  return [
    `Port Security              : ${s.enabled ? 'Enabled' : 'Disabled'}`,
    `Port Status                : ${status}`,
    `Violation Mode             : ${capitalise(s.violation)}`,
    `Maximum MAC Addresses      : ${s.maximum}`,
    `Total MAC Addresses        : ${s.secureMacs.length}`,
    `Sticky MAC Addresses       : ${s.secureMacs.filter((m) => m.kind === 'sticky').length}`,
    `Last Source Address        : ${s.lastViolator ? formatMacCisco(s.lastViolator) : '0000.0000.0000'}`,
    `Security Violation Count   : ${s.violations}`,
  ];
}

function capitalise(text: string): string {
  return `${text[0]?.toUpperCase() ?? ''}${text.slice(1)}`;
}

function guard(action: () => CliResult): CliResult {
  try {
    return action();
  } catch (error) {
    if (error instanceof SimError) return fail([`% ${error.message.replace(/^% /, '')}`]);
    throw error;
  }
}
