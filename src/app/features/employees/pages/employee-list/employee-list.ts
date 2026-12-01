import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { toApiError } from '../../../../core/errors/to-api-error';
import { Employee } from '../../models/employee';
import { EmployeeService } from '../../services/employee.service';
import { EmployeeStore } from '../../store/employee.store';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-employee-list',
  imports: [RouterLink],
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeList {
  protected readonly store = inject(EmployeeStore);
  protected readonly auth = inject(AuthService);
  private readonly service = inject(EmployeeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly deletingId = signal<number | null>(null);
  protected readonly deleteError = signal<string | null>(null);

  protected refresh(): void {
    this.deleteError.set(null);
    this.store.reload();
  }

  protected remove(employee: Employee): void {
    if (!this.auth.isAdmin()) return;
    if (this.deletingId() !== null) return;
    if (!window.confirm(`Delete ${employee.name}?`)) return;

    this.deleteError.set(null);
    this.deletingId.set(employee.id);
    this.service
      .delete(employee.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deletingId.set(null);
          this.refresh();
        },
        error: (error: unknown) => {
          const apiError = toApiError(error);
          this.deletingId.set(null);
          if (apiError.status === 404) {
            // Already deleted elsewhere: reload so the stale row disappears,
            // and show a message that fits what the user will then see.
            this.refresh();
            this.deleteError.set('That employee was already deleted. The list has been refreshed.');
          } else {
            this.deleteError.set(apiError.message);
          }
        },
      });
  }
}
