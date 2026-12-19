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
  readonly labelA: { readonly text: string } & ReturnType<typeof portLabel>;
  readonly labelB: { readonly text: string } & ReturnType<typeof portLabel>;
  readonly description: string;
}

interface DrawnNode {
  readonly device: DeviceSnapshot;
  readonly at: Point;
  readonly label: string;
  /** Where the switch or router name goes, relative to the node: the corner no cable leaves through. */
  readonly name: { readonly anchor: 'start' | 'end' } & Point;
}

/** Half the width and height of each device's drawing in the template. */
const HALF: Record<DeviceSnapshot['kind'], Point> = {
  switch: { x: 48, y: 20 },
  router: { x: 34, y: 20 },
  host: { x: 28, y: 24 },
};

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

  private readonly positions = computed(() => layoutTopology(this.snapshot()));
  /** Cropped to the devices, so small networks are drawn large instead of floating in empty space. */
  protected readonly viewBox = computed(() => cropBox([...this.positions().values()]));

  protected readonly nodes = computed<DrawnNode[]>(() => {
    const { devices, links } = this.snapshot();
    return devices.map((device) => {
      const at = this.positions().get(device.id) ?? { x: 0, y: 0 };
      const cables = links
        .map((l) => (deviceOf(l.a) === device.id ? l.b : deviceOf(l.b) === device.id ? l.a : null))
        .flatMap((end) => {
          const other = end && this.positions().get(deviceOf(end));
          return other ? [unit(at, other)] : [];
        });
      return {
        device,
        at,
        label: describeDevice(device),
        name: nameSpot(HALF[device.kind], cables),
      };
    });
  });

  protected readonly links = computed<DrawnLink[]>(() => {
    const kinds = new Map(this.snapshot().devices.map((d) => [d.id, d.kind]));
    const half = (end: string) => HALF[kinds.get(deviceOf(end)) ?? 'host'];
    return this.snapshot().links.flatMap((link): DrawnLink[] => {
      const from = this.positions().get(deviceOf(link.a));
      const to = this.positions().get(deviceOf(link.b));
      if (!from || !to) return [];
      return [
        {
          id: link.id,
          up: link.up,
          from,
          to,
          labelA: { text: portOf(link.a), ...portLabel(from, to, half(link.a)) },
          labelB: { text: portOf(link.b), ...portLabel(to, from, half(link.b)) },
          description: `${link.a} to ${link.b}, ${
            link.errDisabled ? 'down (port shut down by port security)' : link.up ? 'up' : 'down'
          }`,
        },
      ];
    });
  });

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

/**
 * The viewBox around the device centres, with room for names (up to ~10 characters beside a
 * switch) and host addresses below, never smaller than 360x260 or larger than the full layout.
 */
export function cropBox(points: readonly Point[]): string {
  if (points.length === 0) return `0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const fit = (lo: number, hi: number, min: number, max: number) => {
    const size = Math.min(Math.max(hi - lo, min), max);
    const start = Math.min(Math.max((lo + hi) / 2 - size / 2, 0), max - size);
    return [start, size];
  };
  const [x, w] = fit(Math.min(...xs) - 130, Math.max(...xs) + 130, 360, VIEW_WIDTH);
  const [y, h] = fit(Math.min(...ys) - 56, Math.max(...ys) + 72, 260, VIEW_HEIGHT);
  return `${x} ${y} ${w} ${h}`;
}

function unit(a: Point, b: Point): Point {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
}

/**
 * Port label just past the edge of the device's drawing along the cable, anchored on the cable's
 * outer side, so it never sits on the box or runs into the label of a neighbouring cable.
 * Returns the text baseline (+4 centres 12px text).
 */
export function portLabel(
  at: Point,
  toward: Point,
  half: Point,
): Point & { readonly anchor: 'start' | 'middle' | 'end' } {
  const u = unit(at, toward);
  const exit = Math.min(half.x / Math.abs(u.x || 1e-9), half.y / Math.abs(u.y || 1e-9));
  const d = Math.min(exit + 14, Math.hypot(toward.x - at.x, toward.y - at.y) / 2);
  const side = Math.abs(u.x) < 0.15 ? 0 : Math.sign(u.x);
  return {
    x: at.x + u.x * d + side * 4,
    y: at.y + u.y * d + 4,
    anchor: side > 0 ? 'start' : side < 0 ? 'end' : 'middle',
  };
}

/** Puts the name at the corner farthest from every cable; top-right wins ties. */
export function nameSpot(half: Point, cables: readonly Point[]): DrawnNode['name'] {
  const corners = [
    { x: 1, y: -1 },
    { x: -1, y: -1 },
    { x: 1, y: 1 },
    { x: -1, y: 1 },
  ];
  const clearance = (c: Point) =>
    Math.min(...cables.map((u) => 1 - (u.x * c.x + u.y * c.y) / Math.SQRT2), 2);
  const best = corners.reduce((a, b) => (clearance(b) > clearance(a) ? b : a));
  return {
    x: best.x * (half.x - 8),
    y: best.y < 0 ? -half.y - 8 : half.y + 18,
    anchor: best.x > 0 ? 'start' : 'end',
  };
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
