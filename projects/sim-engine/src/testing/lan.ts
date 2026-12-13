import { Ipv4, parseIpv4 } from '../addressing/ipv4';
import { ScenarioSpec, buildSimulation } from '../scenario';
import { Simulation } from '../simulation';

/** Test fixture: one switch and three PCs on 10.0.0.0/24 (pc1 .10 Fa0/1, pc2 .20 Fa0/2, pc3 .30 Fa0/3). */
export const LAN_SPEC: ScenarioSpec = {
  seed: 42,
  devices: [
    { kind: 'switch', id: 'sw1' },
    { kind: 'host', id: 'pc1', ip: '10.0.0.10/24' },
    { kind: 'host', id: 'pc2', ip: '10.0.0.20/24' },
    { kind: 'host', id: 'pc3', ip: '10.0.0.30/24' },
  ],
  links: [
    { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
    { a: 'pc2:eth0', b: 'sw1:Fa0/2' },
    { a: 'pc3:eth0', b: 'sw1:Fa0/3' },
  ],
};

export function lan(): Simulation {
  return buildSimulation(LAN_SPEC);
}

export function ip(text: string): Ipv4 {
  return parseIpv4(text);
}
