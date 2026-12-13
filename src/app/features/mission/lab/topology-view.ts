import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { DeviceSnapshot, NetworkSnapshot } from '@netops/sim-engine';
import {
  Point,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  deviceOf,
  layoutTopology,
  portOf,
} from '../../../lab/topology-layout';

interface DrawnLink {
  readonly id: string;
  readonly up: boolean;
  readonly from: Point;
  readonly to: Point;
  readonly labelA: { readonly text: string } & Point;
  readonly labelB: { readonly text: string } & Point;
  readonly description: string;
}

interface DrawnNode {
  readonly device: DeviceSnapshot;
  readonly at: Point;
  readonly label: string;
}

/**
 * Live network diagram. Devices are buttons (click or Enter opens their console); links that just
 * carried traffic pulse, so students see where frames went.
 */
@Component({
  selector: 'app-topology-view',
  templateUrl: './topology-view.html',
  styleUrl: './topology-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopologyView {
  readonly snapshot = input.required<NetworkSnapshot>();
  readonly selected = input<string | null>(null);
  readonly activeLinks = input<readonly string[]>([]);
  /** Changes on every update, so the traffic pulse replays even on the same links. */
  readonly pulse = input(0);
  readonly selectDevice = output<string>();

  protected readonly width = VIEW_WIDTH;
  protected readonly height = VIEW_HEIGHT;
  private readonly positions = computed(() => layoutTopology(this.snapshot()));

  protected readonly nodes = computed<DrawnNode[]>(() =>
    this.snapshot().devices.map((device) => ({
      device,
      at: this.positions().get(device.id) ?? { x: 0, y: 0 },
      label: describeDevice(device),
    })),
  );

  protected readonly links = computed<DrawnLink[]>(() =>
    this.snapshot().links.flatMap((link): DrawnLink[] => {
      const from = this.positions().get(deviceOf(link.a));
      const to = this.positions().get(deviceOf(link.b));
      if (!from || !to) return [];
      return [
        {
          id: link.id,
          up: link.up,
          from,
          to,
          labelA: { text: portOf(link.a), ...along(from, to, 0.22) },
          labelB: { text: portOf(link.b), ...along(from, to, 0.78) },
          description: `${link.a} to ${link.b}, ${
            link.errDisabled ? 'down (port shut down by port security)' : link.up ? 'up' : 'down'
          }`,
        },
      ];
    }),
  );

  protected readonly pulses = computed(() => {
    const active = new Set(this.activeLinks());
    const key = this.pulse();
    return this.links()
      .filter((link) => active.has(link.id))
      .map((link) => ({ key: `${key}:${link.id}`, link }));
  });

  protected onKey(event: KeyboardEvent, id: string): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.selectDevice.emit(id);
    }
  }
}

function along(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function describeDevice(device: DeviceSnapshot): string {
  if (device.kind === 'switch') return `${device.name}, switch`;
  if (device.kind === 'router') {
    const addresses = device.interfaces
      .filter((i) => i.address)
      .map((i) => `${i.port} ${i.address}`);
    return `${device.name}, router, ${addresses.length > 0 ? addresses.join(', ') : 'no addresses'}`;
  }
  return `${device.name}, host, ${device.address ?? 'no IP address'}`;
}
