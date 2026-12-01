import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-status-page',
  imports: [RouterLink],
  template: `
    <h1>{{ heading }}</h1>
    <p>{{ message }}</p>
    <a routerLink="/employees">Back to employees</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusPage {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  protected readonly heading = String(this.data['heading'] ?? 'Something went wrong');
  protected readonly message = String(this.data['message'] ?? '');
}
