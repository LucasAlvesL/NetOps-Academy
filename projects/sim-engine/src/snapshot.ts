import { formatCidr, formatIpv4 } from './addressing/ipv4';
import { promptFor } from './cli/cli';
import { Host } from './devices/host';
import { Router } from './devices/router';
import { Switch } from './devices/switch';
import { DeviceKind, PortStatus, formatPortRef } from './network';
import { Simulation } from './simulation';

/**
 * Plain-data view of a simulation for user interfaces. Contains only JSON-safe values, so it can
 * cross a Web Worker boundary.
 */
export interface PortSnapshot {
  readonly name: string;
  /** `err-disabled`: a switch port shut down by port security. */
  readonly status: PortStatus | 'err-disabled';
}

export interface DeviceSnapshot {
  readonly id: string;
  readonly name: string;
  readonly kind: DeviceKind;
  readonly mac: string | null;
  readonly address: string | null;
  readonly gateway: string | null;
  readonly ports: readonly PortSnapshot[];
  /** Router interface addresses, e.g. { port: 'Gi0/0', address: '10.0.1.1/24' }. */
  readonly interfaces: readonly { readonly port: string; readonly address: string | null }[];
  /** The console prompt, which changes with IOS configuration modes. */
  readonly prompt: string;
}

export interface LinkSnapshot {
  readonly id: string;
  /** Port references such as "pc1:eth0". */
  readonly a: string;
  readonly b: string;
  readonly up: boolean;
  /** One end is a switch port shut down by port security (the link then counts as down). */
  readonly errDisabled: boolean;
}

export interface NetworkSnapshot {
  readonly now: number;
  readonly framesTransmitted: number;
  readonly devices: readonly DeviceSnapshot[];
  readonly links: readonly LinkSnapshot[];
}

export function networkSnapshot(sim: Simulation): NetworkSnapshot {
  return {
    now: sim.now,
    framesTransmitted: sim.network.framesTransmitted,
    devices: sim.devices().map((device): DeviceSnapshot => {
      const host = device instanceof Host ? device : null;
      const address = host?.address ?? null;
      const gateway = host?.gateway ?? null;
      return {
        id: device.id,
        name: device.name,
        kind: device.kind,
        mac: host?.mac ?? null,
        address: address ? formatCidr(address) : null,
        gateway: gateway === null ? null : formatIpv4(gateway),
        interfaces:
          device instanceof Router
            ? device.interfaceList().map((i) => ({
                port: i.port,
                address: i.address ? formatCidr(i.address) : null,
              }))
            : [],
        prompt: promptFor(sim, device.id),
        ports: device.ports.map((name) => ({
          name,
          status:
            device instanceof Switch && device.isErrDisabled(name)
              ? ('err-disabled' as const)
              : sim.network.portStatus({ deviceId: device.id, port: name }),
        })),
      };
    }),
    links: sim.network.allLinks().map((link) => {
      const errDisabled = [link.a, link.b].some((end) => {
        const device = sim.device(end.deviceId);
        return device instanceof Switch && device.isErrDisabled(end.port);
      });
      return {
        id: link.id,
        a: formatPortRef(link.a),
        b: formatPortRef(link.b),
        up: !errDisabled && sim.network.isLinkActive(link.id),
        errDisabled,
      };
    }),
  };
}
