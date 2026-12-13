import { formatMacCisco } from '../addressing/mac';
import { Switch } from '../devices/switch';
import { Simulation } from '../simulation';
import { IosCommand, runIos, shutdownCommands } from './ios';
import { PORT_SECURITY_COMMANDS } from './port-security-commands';
import { CliResult, ok } from './result';

const COMMANDS: readonly IosCommand<Switch>[] = [
  {
    pattern: ['show', 'mac', 'address-table'],
    modes: ['exec'],
    help: 'show mac address-table             MAC addresses learned on each port',
    run: ({ device }) => showMacTable(device),
  },
  {
    pattern: ['show', 'interfaces', 'status'],
    modes: ['exec'],
    help: 'show interfaces status             link state of every port',
    run: ({ device, sim }) => showInterfacesStatus(device, sim),
  },
  {
    pattern: ['clear', 'mac', 'address-table', 'dynamic'],
    modes: ['exec'],
    help: 'clear mac address-table dynamic    forget all learned MAC addresses',
    run: ({ device }) => clearMacTable(device),
  },
  {
    pattern: ['clear', 'mac', 'address-table'],
    modes: ['exec'],
    run: ({ device }) => clearMacTable(device),
  },
  ...shutdownCommands<Switch>((sw, port) => sw.recoverPort(port)),
  ...PORT_SECURITY_COMMANDS,
];

/**
 * Cisco IOS-style switch commands. Every word may be abbreviated to a unique prefix:
 * `sh mac add` is `show mac address-table`.
 */
export function runSwitchCommand(
  sw: Switch,
  sim: Simulation,
  tokens: readonly string[],
): CliResult {
  return runIos(sw, sim, tokens, COMMANDS);
}

function showMacTable(sw: Switch): CliResult {
  const entries = sw.macTable();
  return ok([
    '          Mac Address Table',
    '-------------------------------------------',
    '',
    'Vlan    Mac Address       Type        Ports',
    '----    -----------       --------    -----',
    ...entries.map((e) => `   1    ${formatMacCisco(e.mac)}    DYNAMIC     ${e.port}`),
    `Total Mac Addresses for this criterion: ${entries.length}`,
  ]);
}

function showInterfacesStatus(sw: Switch, sim: Simulation): CliResult {
  return ok([
    'Port      Status       Vlan',
    ...sw.ports.map(
      (port) =>
        `${port.padEnd(10)}${(sw.isErrDisabled(port) ? 'err-disabled' : sim.network.portStatus({ deviceId: sw.id, port })).padEnd(13)}1`,
    ),
  ]);
}

function clearMacTable(sw: Switch): CliResult {
  sw.clearMacTable();
  return ok();
}

/** Every switch command, for completion. */
export { COMMANDS as SWITCH_COMMANDS };
