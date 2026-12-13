import type { NetworkSnapshot } from '@netops/sim-engine';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export const VIEW_WIDTH = 800;
export const VIEW_HEIGHT = 420;
const ROUTER_ROW = 70;
const SWITCH_ROW = 130;
const SWITCH_ROW_UNDER_ROUTERS = 190;
const HOST_ROW = 320;
const HOST_ROW_UNDER_ROUTERS = 335;
const MARGIN = 80;

/**
 * Places devices for the topology diagram: routers on top, then switches, then each host below the
 * switch (or router) it is cabled to. Lessons may pin positions explicitly; pinned positions always win.
 */
export function layoutTopology(
  snapshot: NetworkSnapshot,
  pinned: Readonly<Record<string, Point>> = {},
): ReadonlyMap<string, Point> {
  const positions = new Map<string, Point>();
  const routers = snapshot.devices.filter((d) => d.kind === 'router');
  const switches = snapshot.devices.filter((d) => d.kind === 'switch');
  const hosts = snapshot.devices.filter((d) => d.kind === 'host');
  const hasRouters = routers.length > 0;
  const hostRow = hasRouters ? HOST_ROW_UNDER_ROUTERS : HOST_ROW;

  const routerSlot = (VIEW_WIDTH - 2 * MARGIN) / Math.max(routers.length, 1);
  routers.forEach((r, i) => {
    positions.set(r.id, { x: MARGIN + routerSlot * (i + 0.5), y: ROUTER_ROW });
  });
  const slotWidth = (VIEW_WIDTH - 2 * MARGIN) / Math.max(switches.length, 1);
  switches.forEach((sw, i) => {
    positions.set(sw.id, {
      x: MARGIN + slotWidth * (i + 0.5),
      y: hasRouters ? SWITCH_ROW_UNDER_ROUTERS : SWITCH_ROW,
    });
  });
  // Hosts hang under a switch when they have one, otherwise under the router they plug into.
  const parentIds = new Set([...switches, ...routers].map((d) => d.id));
  const switchIds = new Set(switches.map((s) => s.id));

  // Group hosts under the first switch they are cabled to; the rest share a final group.
  const groups = new Map<string, string[]>();
  for (const host of hosts) {
    const peers = snapshot.links.map((link) => peerOf(link, host.id));
    const uplink =
      peers.find((peer): peer is string => peer !== null && switchIds.has(peer)) ??
      peers.find((peer): peer is string => peer !== null && parentIds.has(peer));
    const key = uplink ?? '';
    groups.set(key, [...(groups.get(key) ?? []), host.id]);
  }

  for (const [switchId, members] of groups) {
    const center = positions.get(switchId)?.x ?? VIEW_WIDTH / 2;
    const width =
      switchId === '' ? VIEW_WIDTH - 2 * MARGIN : switchIds.has(switchId) ? slotWidth : routerSlot;
    const spacing = Math.min(150, width / Math.max(members.length, 1));
    members.forEach((id, i) => {
      const offset = (i - (members.length - 1) / 2) * spacing;
      positions.set(id, {
        x: clamp(center + offset, MARGIN / 2, VIEW_WIDTH - MARGIN / 2),
        y: switchId === '' && parentIds.size === 0 ? VIEW_HEIGHT / 2 : hostRow,
      });
    });
  }

  for (const [id, point] of Object.entries(pinned)) {
    if (positions.has(id)) positions.set(id, point);
  }
  return positions;
}

/** The device on the other end of a link from `deviceId`, or null if the link does not touch it. */
export function peerOf(link: { a: string; b: string }, deviceId: string): string | null {
  const a = deviceOf(link.a);
  const b = deviceOf(link.b);
  if (a === deviceId) return b;
  if (b === deviceId) return a;
  return null;
}

export function deviceOf(portRef: string): string {
  return portRef.slice(0, portRef.indexOf(':'));
}

export function portOf(portRef: string): string {
  return portRef.slice(portRef.indexOf(':') + 1);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
