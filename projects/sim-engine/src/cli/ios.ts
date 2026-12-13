import { SimError } from '../errors';
import { NetworkDevice } from '../network';
import { Simulation } from '../simulation';
import {
  CompletionEntry,
  CompletionResult,
  complete,
  formatHelp,
  splitHelp,
  splitLine,
} from './complete';
import { CliResult, fail, ok } from './result';

/**
 * Cisco IOS command-line engine shared by switches and routers: exec, global-config and
 * interface-config modes, unique-prefix abbreviations (`sh ip int br`), `do`, `exit` and `end`.
 * The mode lives with the device, like a real console session.
 */
export type IosMode = 'exec' | 'config' | 'config-if' | 'dhcp-config';

export interface IosState {
  mode: IosMode;
  iface: string | null;
  /** The DHCP pool being configured in dhcp-config mode. */
  pool: string | null;
}

export interface IosContext<D extends NetworkDevice> {
  readonly device: D;
  readonly sim: Simulation;
  readonly state: IosState;
  /** Values matched by `<arg>` placeholders, then any `<...>` rest, in order. */
  readonly args: readonly string[];
}

export interface IosCommand<D extends NetworkDevice> {
  /** Keywords, `<arg>` for one free token, or a final `<...>` for one or more tokens. */
  readonly pattern: readonly string[];
  readonly modes: readonly IosMode[];
  /** Shown by `?`. Commands without help are hidden aliases. */
  readonly help?: string;
  run(ctx: IosContext<D>): CliResult;
}

export const IOS_INVALID = "% Invalid input detected. Type '?' to list commands.";

const states = new WeakMap<NetworkDevice, IosState>();

export function iosState(device: NetworkDevice): IosState {
  let state = states.get(device);
  if (!state) {
    state = { mode: 'exec', iface: null, pool: null };
    states.set(device, state);
  }
  return state;
}

export function iosPrompt(device: NetworkDevice): string {
  const { mode } = iosState(device);
  if (mode === 'config') return `${device.name}(config)#`;
  if (mode === 'config-if') return `${device.name}(config-if)#`;
  if (mode === 'dhcp-config') return `${device.name}(dhcp-config)#`;
  return `${device.name}#`;
}

export function runIos<D extends NetworkDevice>(
  device: D,
  sim: Simulation,
  tokens: readonly string[],
  deviceCommands: readonly IosCommand<D>[],
): CliResult {
  const state = iosState(device);
  const commands = [...commonCommands<D>(deviceCommands), ...deviceCommands];
  const last = tokens.at(-1) ?? '';
  if (last.endsWith('?') && !(tokens.length === 1 && last === '?')) {
    // Context help, like IOS: `show ?` lists what follows, `sh?` lists words starting with sh.
    const line = [...tokens.slice(0, -1), last.slice(0, -1)].join(' ');
    return ok(formatHelp(completeIos(device, line, deviceCommands)));
  }
  if (tokens.length === 1 && (tokens[0] === '?' || tokens[0] === 'help')) {
    const available = commands.filter((c) => c.modes.includes(state.mode) && c.help);
    return ok([
      state.mode === 'exec' ? 'Exec commands:' : 'Configure commands:',
      ...available.map((c) => `  ${c.help}`),
    ]);
  }

  const candidates = commands
    .filter((c) => c.modes.includes(state.mode))
    .flatMap((command) => {
      const match = matchPattern(command.pattern, tokens);
      return match ? [{ command, match }] : [];
    });
  if (candidates.length === 0) return fail([IOS_INVALID]);
  const exact = candidates.filter((c) => c.match.exact);
  const chosen = exact.length === 1 ? exact[0] : candidates.length === 1 ? candidates[0] : null;
  if (!chosen) return fail([`% Ambiguous command: "${tokens.join(' ')}"`]);
  return chosen.command.run({ device, sim, state, args: chosen.match.args });
}

/** Completion for a partly typed IOS line in the device's current mode (Tab, suggestions, `?`). */
export function completeIos<D extends NetworkDevice>(
  device: D,
  line: string,
  deviceCommands: readonly IosCommand<D>[],
): CompletionResult {
  const { tokens, partial } = splitLine(line);
  const mode = iosState(device).mode;
  const first = tokens[0]?.toLowerCase() ?? '';
  if (mode !== 'exec' && first !== '' && 'do'.startsWith(first) && first.length >= 2) {
    // `do` runs exec commands from any configuration mode.
    return complete(iosEntries(device, 'exec', deviceCommands), tokens.slice(1), partial);
  }
  return complete(iosEntries(device, mode, deviceCommands), tokens, partial);
}

/** Every command available in a mode, as completion entries (hidden aliases included). */
export function iosEntries<D extends NetworkDevice>(
  device: D,
  mode: IosMode,
  deviceCommands: readonly IosCommand<D>[],
): CompletionEntry[] {
  return [...commonCommands<D>(deviceCommands), ...deviceCommands]
    .filter((command) => command.modes.includes(mode))
    .map((command) => {
      const { usage, summary } = command.help
        ? splitHelp(command.help)
        : { usage: command.pattern.join(' '), summary: '' };
      const values: Record<number, readonly string[]> = {};
      command.pattern.forEach((word, i) => {
        const previous = command.pattern[i - 1];
        if (word.startsWith('<') && (previous === 'interface' || word === '<if>')) {
          values[i] = device.ports;
        }
      });
      return { pattern: command.pattern, usage, summary, values };
    });
}

interface Match {
  readonly args: string[];
  /** Every keyword was typed in full. */
  readonly exact: boolean;
}

function matchPattern(pattern: readonly string[], tokens: readonly string[]): Match | null {
  const args: string[] = [];
  let exact = true;
  for (let i = 0; i < pattern.length; i++) {
    const word = pattern[i] as string;
    if (word === '<...>') {
      if (i >= tokens.length) return null;
      args.push(tokens.slice(i).join(' '));
      return { args, exact };
    }
    const token = tokens[i];
    if (token === undefined) return null;
    if (word.startsWith('<')) {
      args.push(token);
      continue;
    }
    const lower = token.toLowerCase();
    if (!word.startsWith(lower)) return null;
    if (lower !== word) exact = false;
  }
  return tokens.length === pattern.length ? { args, exact } : null;
}

function commonCommands<D extends NetworkDevice>(
  deviceCommands: readonly IosCommand<D>[],
): IosCommand<D>[] {
  return [
    {
      pattern: ['configure', 'terminal'],
      modes: ['exec'],
      help: 'configure terminal                 enter configuration mode',
      run: ({ state }) => {
        state.mode = 'config';
        state.iface = null;
        return ok(['Enter configuration commands, one per line.  End with END.']);
      },
    },
    {
      pattern: ['interface', '<...>'],
      modes: ['config', 'config-if', 'dhcp-config'],
      help: 'interface <name>                   configure one interface, e.g. interface Fa0/1',
      run: ({ device, state, args }) => {
        state.iface = resolveInterface(device.ports, args[0] ?? '');
        state.pool = null;
        state.mode = 'config-if';
        return ok();
      },
    },
    {
      pattern: ['exit'],
      modes: ['config', 'config-if', 'dhcp-config'],
      help: 'exit                               leave the current mode',
      run: ({ state }) => {
        state.mode = state.mode === 'config' ? 'exec' : 'config';
        state.iface = null;
        state.pool = null;
        return ok();
      },
    },
    {
      pattern: ['end'],
      modes: ['config', 'config-if', 'dhcp-config'],
      help: 'end                                return to exec mode',
      run: ({ state }) => {
        state.mode = 'exec';
        state.iface = null;
        state.pool = null;
        return ok();
      },
    },
    {
      pattern: ['do', '<...>'],
      modes: ['config', 'config-if', 'dhcp-config'],
      help: 'do <command>                       run an exec command, e.g. do show ip route',
      run: ({ device, sim, state, args }) => {
        const saved = { mode: state.mode, iface: state.iface, pool: state.pool };
        state.mode = 'exec';
        try {
          return runIos(device, sim, (args[0] ?? '').split(/\s+/), deviceCommands);
        } finally {
          state.mode = saved.mode;
          state.iface = saved.iface;
          state.pool = saved.pool;
        }
      },
    },
  ];
}

const TYPE_NAMES: Readonly<Record<string, string>> = {
  Fa: 'FastEthernet',
  Gi: 'GigabitEthernet',
};

/** Full IOS interface name, e.g. Gi0/1 → GigabitEthernet0/1. */
export function longInterfaceName(port: string): string {
  const match = /^([A-Za-z]+)(.*)$/.exec(port);
  if (!match) return port;
  return `${TYPE_NAMES[match[1] ?? ''] ?? match[1]}${match[2]}`;
}

/** Accepts any IOS spelling of an interface: fa0/1, Fast 0/1, FastEthernet0/1. */
export function resolveInterface(ports: readonly string[], text: string): string {
  const typed = /^([a-z]+)([\d/]+)$/.exec(text.replace(/\s+/g, '').toLowerCase());
  if (typed) {
    for (const port of ports) {
      const own = /^([A-Za-z]+)([\d/]+)$/.exec(port);
      if (!own) continue;
      const full = (TYPE_NAMES[own[1] ?? ''] ?? own[1] ?? '').toLowerCase();
      if (full.startsWith(typed[1] ?? '') && own[2] === typed[2]) return port;
    }
  }
  throw new SimError('invalid-argument', `% Invalid interface "${text}"`);
}

/** Shared `shutdown` / `no shutdown` for interface mode, with IOS-style log messages. */
export function shutdownCommands<D extends NetworkDevice>(
  /** Called on every shutdown / no shutdown, e.g. to recover an err-disabled port. */
  onChange?: (device: D, port: string) => void,
): IosCommand<D>[] {
  const set =
    (enabled: boolean) =>
    (ctx: IosContext<D>): CliResult => {
      const port = ctx.state.iface;
      if (!port) return fail([IOS_INVALID]);
      onChange?.(ctx.device, port);
      const ref = { deviceId: ctx.device.id, port };
      const wasEnabled = ctx.sim.network.isPortEnabled(ref);
      ctx.sim.network.setPortEnabled(ref, enabled);
      if (wasEnabled === enabled) return ok();
      const name = longInterfaceName(port);
      if (!enabled) {
        return ok([`%LINK-5-CHANGED: Interface ${name}, changed state to administratively down`]);
      }
      return ok(
        ctx.sim.network.portStatus(ref) === 'connected'
          ? [`%LINK-3-UPDOWN: Interface ${name}, changed state to up`]
          : [],
      );
    };
  return [
    {
      pattern: ['shutdown'],
      modes: ['config-if'],
      help: 'shutdown                           disable this interface',
      run: set(false),
    },
    {
      pattern: ['no', 'shutdown'],
      modes: ['config-if'],
      help: 'no shutdown                        enable this interface',
      run: set(true),
    },
  ];
}
