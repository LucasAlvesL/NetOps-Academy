import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <p class="eyebrow">ICMP type 3 · destination unreachable</p>
    <h1>404: host unreachable</h1>
    <p class="muted">No route to this page. Check the address, or head back to base.</p>
    <a class="btn btn-primary" routerLink="/">Return to campaign</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound {}
