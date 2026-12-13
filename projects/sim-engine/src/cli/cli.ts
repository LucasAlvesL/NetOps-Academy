import { Host } from '../devices/host';
import { Router } from '../devices/router';
import { Switch } from '../devices/switch';
import { SimError } from '../errors';
import { Simulation } from '../simulation';
import { idsSensor } from '../defense/ids';
import { CompletionResult, EMPTY_COMPLETION, complete, splitLine } from './complete';
import { runHostCommand } from './host-commands';
import { HOST_ENTRIES, IDS_ENTRIES } from './host-completion';
import { completeIos, iosPrompt } from './ios';
import { CliResult, fail, ok } from './result';
import { ROUTER_COMMANDS, runRouterCommand } from './router-commands';
import { SWITCH_COMMANDS, runSwitchCommand } from './switch-commands';

import { MAX_COMMAND_LENGTH } from './limits';

export { MAX_COMMAND_LENGTH };

/**
 * Runs one command line on a device, as if typed into its console.
 * Hosts speak a Linux-like dialect (ip, arp, ping); switches and routers speak Cisco IOS,
 * including configuration modes. Commands that wait on the network (ping) advance simulated time.
 */
export function runCommand(sim: Simulation, deviceId: string, line: string): CliResult {
  const trimmed = line.trim();
  if (trimmed === '') return ok();
  if (trimmed.length > MAX_COMMAND_LENGTH) return fail(['Command too long.']);

  const device = sim.device(deviceId);
  const tokens = trimmed.split(/\s+/);
  try {
    if (device instanceof Host) return runHostCommand(sim, device, tokens);
    if (device instanceof Switch) return runSwitchCommand(device, sim, tokens);
    if (device instanceof Router) return runRouterCommand(device, sim, tokens);
    return fail([`${device.name} has no command line.`]);
  } catch (error) {
    if (error instanceof SimError) {
      return fail([error.message.startsWith('%') ? error.message : `Error: ${error.message}`]);
    }
    throw error;
  }
}

/** The console prompt for a device, reflecting IOS configuration modes. */
export function promptFor(sim: Simulation, deviceId: string): string {
  const device = sim.device(deviceId);
  return device instanceof Host ? `${device.name}:~$` : iosPrompt(device);
}

/**
 * Completion for a partly typed line on a device: candidates for the next word (with full syntax
 * and a summary) and the text Tab would insert. Respects the device's current IOS mode.
 */
export function completeCommand(sim: Simulation, deviceId: string, line: string): CompletionResult {
  if (line.length > MAX_COMMAND_LENGTH) return EMPTY_COMPLETION;
  const device = sim.device(deviceId);
  if (device instanceof Host) {
    const { tokens, partial } = splitLine(line);
    const entries = idsSensor(sim, device.id) ? [...HOST_ENTRIES, ...IDS_ENTRIES] : HOST_ENTRIES;
    return complete(entries, tokens, partial);
  }
  if (device instanceof Switch) return completeIos(device, line, SWITCH_COMMANDS);
  if (device instanceof Router) return completeIos(device, line, ROUTER_COMMANDS);
  return EMPTY_COMPLETION;
}
