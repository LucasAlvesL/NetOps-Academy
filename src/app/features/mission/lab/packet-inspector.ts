import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { InspectedField, InspectedFrame, LinkSnapshot } from '@netops/sim-engine';
import type { CaptureEntry } from '../../../lab/lab-protocol';

export const MAX_ROWS = 300;

interface HexRow {
  readonly offset: string;
  readonly cells: readonly { readonly index: number; readonly hex: string }[];
  readonly ascii: string;
}

/**
 * Wireshark-style packet inspector: a frame list with a display filter and capture point, a
 * layer-by-layer decode, and a hex dump where hovering a field highlights its bytes.
 */
@Component({
  selector: 'app-packet-inspector',
  templateUrl: './packet-inspector.html',
  styleUrl: './packet-inspector.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PacketInspector {
  readonly frames = input.required<readonly CaptureEntry[]>();
  readonly links = input.required<readonly LinkSnapshot[]>();
  readonly inspect = input.required<(seq: number) => Promise<InspectedFrame | null>>();

  protected readonly filter = signal('');
  protected readonly capturePoint = signal('all');
  protected readonly selectedSeq = signal<number | null>(null);
  protected readonly decoded = signal<{ seq: number; frame: InspectedFrame } | null>(null);
  protected readonly highlight = signal<InspectedField | null>(null);
  protected readonly maxRows = MAX_ROWS;

  protected readonly matching = computed(() => {
    const point = this.capturePoint();
    const terms = this.filter().trim().toLowerCase().split(/\s+/).filter(Boolean);
    return this.frames().filter(
      (f) => (point === 'all' || f.linkId === point) && terms.every((t) => matches(f, t)),
    );
  });
  protected readonly rows = computed(() => this.matching().slice(-MAX_ROWS));

  protected readonly selected = computed(() => {
    const seq = this.selectedSeq();
    const decoded = this.decoded();
    return decoded && decoded.seq === seq ? decoded.frame : null;
  });

  protected readonly hexRows = computed<HexRow[]>(() => {
    const bytes = this.selected()?.bytes ?? [];
    const rows: HexRow[] = [];
    for (let offset = 0; offset < bytes.length; offset += 16) {
      const chunk = bytes.slice(offset, offset + 16);
      rows.push({
        offset: offset.toString(16).padStart(4, '0'),
        cells: chunk.map((b, i) => ({ index: offset + i, hex: b.toString(16).padStart(2, '0') })),
        ascii: chunk.map((b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.')).join(''),
      });
    }
    return rows;
  });

  protected linkLabel(link: LinkSnapshot): string {
    return `${link.a} ↔ ${link.b}`;
  }

  protected onFilter(event: Event): void {
    this.filter.set((event.target as HTMLInputElement).value);
  }

  protected onCapturePoint(event: Event): void {
    this.capturePoint.set((event.target as HTMLSelectElement).value);
  }

  protected async select(entry: CaptureEntry): Promise<void> {
    this.selectedSeq.set(entry.seq);
    this.highlight.set(null);
    try {
      const frame = await this.inspect()(entry.seq);
      if (frame && this.selectedSeq() === entry.seq) this.decoded.set({ seq: entry.seq, frame });
    } catch (error) {
      console.error('[PacketInspector] Could not decode the frame', error);
    }
  }

  protected isHighlighted(index: number): boolean {
    const field = this.highlight();
    return field !== null && index >= field.start && index < field.end;
  }

  protected formatTime(ms: number): string {
    return (ms / 1000).toFixed(3);
  }
}

/** Display filter: protocol names, or any text found in the addresses or the summary. */
function matches(entry: CaptureEntry, term: string): boolean {
  if (term === 'arp' || term === 'icmp') return entry.protocol.toLowerCase() === term;
  return [entry.source, entry.destination, entry.info, entry.from, entry.to].some((value) =>
    value.toLowerCase().includes(term),
  );
}
