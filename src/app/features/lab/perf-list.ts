import { ChangeDetectionStrategy, Component, input } from '@angular/core';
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
  changeDetection: ChangeDetectionStrategy.Default,
})
export class PerfList {
  readonly employees = input.required<Employee[]>();
  readonly selectedId = input<number | null>(null);

  protected band(employee: Employee): string {
    return salaryBand(employee.salary);
  }
}