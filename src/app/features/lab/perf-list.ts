import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Employee } from '../employees/models/employee';
import { salaryBand } from './lab-data';

// BASELINE for the Day 8 exercise: deliberately inefficient. The fixes are applied one at a time.
@Component({
  selector: 'app-perf-list',
  templateUrl: './perf-list.html',
  styles: `
    li {
      display: flex;
      gap: 1rem;
      padding: 0.125rem 0;
    }
    li.selected {
      background: #fff3cd;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PerfList {
  readonly employees = input.required<Employee[]>();
  readonly selectedId = input<number | null>(null);

  // Runs once per data change, not once per tick or per selection.
  protected readonly rows = computed(() =>
    this.employees().map((e) => ({
      id: e.id,
      name: e.name,
      email: e.email,
      status: e.status,
      band: salaryBand(e.salary),
    })),
  );
}
