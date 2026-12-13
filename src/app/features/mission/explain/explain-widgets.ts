import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { BIT_VALUES, bitsOf, subnetFacts, valueOf } from '../../../learning/explain';
import {
  BitsWidget,
  HeaderWidget,
  PacketWalkWidget,
  SubnetWidget,
  TableWidget,
} from '../../../learning/mission.model';
import { RichText } from '../../../shared/ui/rich-text';

/** Eight bits you can flip; the decimal value updates live. */
@Component({
  selector: 'app-bits-widget',
  template: `
    <div class="widget">
      @if (widget().target !== undefined) {
        <p class="goal">
          Make <strong class="mono">{{ widget().target }}</strong>
          @if (reached()) {
            <span class="badge badge-success">done</span>
          }
        </p>
      }
      <div class="bits" role="group" aria-label="Bits of one octet">
        @for (on of bits(); track $index) {
          <button
            type="button"
            class="bit"
            [class.on]="on"
            [attr.aria-pressed]="on"
            [attr.aria-label]="'Bit worth ' + values[$index]"
            (click)="toggle($index)"
          >
            <span class="digit mono">{{ on ? 1 : 0 }}</span>
            <span class="place mono">{{ values[$index] }}</span>
          </button>
        }
      </div>
      <p class="total" aria-live="polite">
        <span class="mono">{{ binary() }}</span> = <strong class="mono">{{ value() }}</strong>
      </p>
    </div>
  `,
  styleUrl: './explain-widgets.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BitsWidgetView {
  readonly widget = input.required<BitsWidget>();
  readonly ready = output<void>();

  protected readonly values = BIT_VALUES;
  protected readonly bits = signal<readonly boolean[]>(bitsOf(0));
  protected readonly value = computed(() => valueOf(this.bits()));
  protected readonly binary = computed(() =>
    this.bits()
      .map((b) => (b ? 1 : 0))
      .join(''),
  );
  protected readonly reached = computed(() => this.value() === this.widget().target);

  constructor() {
    effect(() => this.bits.set(bitsOf(this.widget().start ?? 0)));
  }

  protected toggle(index: number): void {
    this.bits.update((bits) => bits.map((b, i) => (i === index ? !b : b)));
    if (this.reached()) this.ready.emit();
  }
}

/** Address plus prefix slider: network bits, mask, network, broadcast and hosts, live. */
@Component({
  selector: 'app-subnet-widget',
  template: `
    <div class="widget">
      @if (widget().target !== undefined) {
        <p class="goal">
          Set the prefix to <strong class="mono">/{{ widget().target }}</strong>
          @if (prefix() === widget().target) {
            <span class="badge badge-success">done</span>
          }
        </p>
      }
      <label class="slider">
        <span
          >Prefix <strong class="mono">/{{ prefix() }}</strong></span
        >
        <input type="range" [min]="min()" max="30" [value]="prefix()" (input)="onSlide($event)" />
      </label>
      <div class="cells" aria-hidden="true">
        @for (bit of cells(); track $index) {
          <span class="cell mono" [class.net]="$index < prefix()" [class.gap]="$index % 8 === 7">{{
            bit
          }}</span>
        }
      </div>
      <p class="legend muted">
        <span class="swatch net"></span> network bits · <span class="swatch"></span> host bits
      </p>
      <dl class="facts" aria-live="polite">
        <div>
          <dt>Address</dt>
          <dd class="mono">{{ facts().address }}/{{ prefix() }}</dd>
        </div>
        <div>
          <dt>Mask</dt>
          <dd class="mono">{{ facts().mask }}</dd>
        </div>
        <div>
          <dt>Network</dt>
          <dd class="mono">{{ facts().network }}</dd>
        </div>
        <div>
          <dt>Broadcast</dt>
          <dd class="mono">{{ facts().broadcast }}</dd>
        </div>
        <div>
          <dt>Usable hosts</dt>
          <dd class="mono">{{ facts().hosts }}</dd>
        </div>
      </dl>
    </div>
  `,
  styleUrl: './explain-widgets.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubnetWidgetView {
  readonly widget = input.required<SubnetWidget>();
  readonly ready = output<void>();

  protected readonly prefix = signal(24);
  protected readonly min = computed(() =>
    Math.min(8, this.widget().prefix, this.widget().target ?? 8),
  );
  protected readonly facts = computed(() => subnetFacts(this.widget().address, this.prefix()));
  protected readonly cells = computed(() =>
    this.facts().addressBinary.replaceAll('.', '').split(''),
  );

  constructor() {
    effect(() => this.prefix.set(this.widget().prefix));
  }

  protected onSlide(event: Event): void {
    this.prefix.set(Number((event.target as HTMLInputElement).value));
    if (this.prefix() === this.widget().target) this.ready.emit();
  }
}

/** A packet stepping across a path, hop by hop. */
@Component({
  selector: 'app-packet-walk-widget',
  imports: [RichText],
  template: `
    <div class="widget">
      <ol class="path" aria-label="Path">
        @for (node of widget().nodes; track $index) {
          <li class="node" [class.here]="hop()?.at === $index">
            <span class="mono">{{ node }}</span>
            @if (hop()?.at === $index) {
              <span class="packet" aria-hidden="true">✉</span>
              <span class="visually-hidden">(the packet is here)</span>
            }
          </li>
        }
      </ol>
      @if (hop(); as h) {
        <div class="hop" aria-live="polite">
          <p class="eyebrow">Hop {{ index() + 1 }} of {{ widget().hops.length }} · {{ h.label }}</p>
          <p><app-rich-text [text]="h.text" /></p>
        </div>
      }
      <div class="controls">
        <button type="button" class="btn" [disabled]="index() === 0" (click)="go(-1)">
          ← Back
        </button>
        <button
          type="button"
          class="btn"
          [disabled]="index() >= widget().hops.length - 1"
          (click)="go(1)"
        >
          Next hop →
        </button>
      </div>
    </div>
  `,
  styleUrl: './explain-widgets.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PacketWalkWidgetView {
  readonly widget = input.required<PacketWalkWidget>();
  readonly ready = output<void>();

  protected readonly index = signal(0);
  protected readonly hop = computed(() => this.widget().hops[this.index()]);

  protected go(delta: number): void {
    this.index.update((i) => Math.max(0, Math.min(this.widget().hops.length - 1, i + delta)));
    if (this.index() === this.widget().hops.length - 1) this.ready.emit();
  }
}

/** A protocol header: open each field to learn what it does. */
@Component({
  selector: 'app-header-widget',
  imports: [RichText],
  template: `
    <div class="widget">
      <p class="goal">
        {{ widget().title }}: open every field
        <span class="muted">({{ visited().size }}/{{ widget().fields.length }})</span>
      </p>
      <div class="fields" role="group" [attr.aria-label]="widget().title">
        @for (field of widget().fields; track field.name) {
          <button
            type="button"
            class="field"
            [style.flex-grow]="field.size ?? 1"
            [class.active]="selected() === $index"
            [class.seen]="visited().has($index)"
            [attr.aria-pressed]="selected() === $index"
            (click)="open($index)"
          >
            <span class="name">{{ field.name }}</span>
            <span class="mono value">{{ field.value }}</span>
          </button>
        }
      </div>
      @if (field(); as f) {
        <div class="explain" aria-live="polite">
          <strong>{{ f.name }}</strong>: <app-rich-text [text]="f.text" />
        </div>
      }
    </div>
  `,
  styleUrl: './explain-widgets.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderWidgetView {
  readonly widget = input.required<HeaderWidget>();
  readonly ready = output<void>();

  protected readonly selected = signal<number | null>(null);
  protected readonly visited = signal<ReadonlySet<number>>(new Set());
  protected readonly field = computed(() => {
    const i = this.selected();
    return i === null ? undefined : this.widget().fields[i];
  });

  protected open(index: number): void {
    this.selected.set(index);
    this.visited.update((set) => new Set(set).add(index));
    if (this.visited().size === this.widget().fields.length) this.ready.emit();
  }
}

/** A table that fills in one row at a time. */
@Component({
  selector: 'app-table-widget',
  imports: [RichText],
  template: `
    <div class="widget">
      <table class="build">
        <caption>
          {{
            widget().title
          }}
        </caption>
        <thead>
          <tr>
            @for (c of widget().columns; track c) {
              <th scope="col">{{ c }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of shown(); track $index) {
            <tr [class.latest]="$index === shown().length - 1">
              @for (cell of row.cells; track $index) {
                <td class="mono">{{ cell }}</td>
              }
            </tr>
          }
        </tbody>
      </table>
      @if (latest(); as row) {
        <p class="explain" aria-live="polite"><app-rich-text [text]="row.text" /></p>
      }
      @if (count() < widget().rows.length) {
        <div class="controls">
          <button type="button" class="btn" (click)="add()">
            {{ count() === 0 ? 'Add the first row' : 'Add the next row' }}
          </button>
        </div>
      }
    </div>
  `,
  styleUrl: './explain-widgets.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableWidgetView {
  readonly widget = input.required<TableWidget>();
  readonly ready = output<void>();

  protected readonly count = signal(0);
  protected readonly shown = computed(() => this.widget().rows.slice(0, this.count()));
  protected readonly latest = computed(() => this.shown()[this.shown().length - 1]);

  protected add(): void {
    this.count.update((n) => Math.min(n + 1, this.widget().rows.length));
    if (this.count() === this.widget().rows.length) this.ready.emit();
  }
}
