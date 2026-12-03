import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { toApiError } from '../../../../core/errors/to-api-error';
import { HasUnsavedChanges } from '../../../../core/guards/unsaved-changes.guard';
import {
  notBlank,
  strictEmail,
  trimmedMinLength,
} from '../../../../shared/validators/text.validators';
import { errorMessage } from '../../../../shared/validators/validation-messages';
import { Department } from '../../../departments/models/department';
import { DepartmentService } from '../../../departments/services/department.service';
import { DEPARTMENT_MIN_SALARY } from '../../models/department-rules';
import { CreateEmployeeDto, EmployeeStatus } from '../../models/employee';
import { isEmployee } from '../../models/employee.mapper';
import { EmployeeService } from '../../services/employee.service';
import { EmployeeStore } from '../../store/employee.store';
import { salaryMeetsMinimum } from '../../validators/salary-meets-minimum.validator';

type FieldName = 'name' | 'email' | 'departmentId' | 'salary' | 'status' | 'inactiveReason';

@Component({
  selector: 'app-employee-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './employee-form.html',
  styleUrl: './employee-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeForm implements HasUnsavedChanges {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly service = inject(EmployeeService);
  private readonly departmentService = inject(DepartmentService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly store = inject(EmployeeStore);

  // On the edit page the resolver has already loaded the employee before this component exists.
  private readonly resolved: unknown = this.route.snapshot.data['employee'];
  private readonly employee = isEmployee(this.resolved) ? this.resolved : null;
  protected readonly isEdit = this.employee !== null;

  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly departmentsError = signal(false);

  // True once a save has succeeded, so leaving the page does not ask about "unsaved" changes.
  private saved = false;

  protected readonly departments = toSignal(
    this.departmentService.getAll().pipe(
      catchError(() => {
        this.departmentsError.set(true);
        return of([] as Department[]);
      }),
    ),
    { initialValue: [] as Department[] },
  );

  protected readonly form = this.fb.group(
    {
      name: this.fb.control('', [
        Validators.required,
        notBlank,
        trimmedMinLength(2),
        Validators.maxLength(60),
      ]),
      email: this.fb.control('', [Validators.required, strictEmail]),
      departmentId: this.fb.control<number | null>(null, [Validators.required]),
      salary: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
      status: this.fb.control<EmployeeStatus>('active'),
      // Starts disabled: a disabled control is skipped by validation.
      inactiveReason: this.fb.control({ value: '', disabled: true }, [
        Validators.required,
        notBlank,
        Validators.maxLength(200),
      ]),
    },
    { validators: [salaryMeetsMinimum(DEPARTMENT_MIN_SALARY)] },
  );

  constructor() {
    // Also warn when the browser tab is closed or reloaded with unsaved changes.
    const warnBeforeUnload = (event: BeforeUnloadEvent): void => {
      if (this.hasUnsavedChanges()) event.preventDefault();
    };
    window.addEventListener('beforeunload', warnBeforeUnload);
    this.destroyRef.onDestroy(() => window.removeEventListener('beforeunload', warnBeforeUnload));

    this.form.controls.status.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((status) => this.syncInactiveReason(status));

    if (this.employee !== null) {
      this.form.patchValue(this.employee);
      this.syncInactiveReason(this.employee.status);
    }
  }

  hasUnsavedChanges(): boolean {
    // A save that is still running also counts: leaving now would drop its result.
    return !this.saved && (this.form.dirty || this.saving());
  }

  protected error(name: FieldName, label: string): string | null {
    const control = this.form.controls[name];
    if (!(control.touched || control.dirty || this.submitted())) return null;
    return errorMessage(control, label);
  }

  protected salaryRuleMessage(): string | null {
    const error: { min: number } | undefined = this.form.errors?.['salaryBelowMinimum'];
    if (!error) return null;
    const { salary, departmentId } = this.form.controls;
    const interacted = salary.touched || salary.dirty || departmentId.touched || departmentId.dirty;
    if (!(interacted || this.submitted())) return null;
    return `Salary must be at least ${error.min} for the selected department.`;
  }

  protected save(): void {
    if (this.saving()) return;
    this.submitted.set(true);
    this.saveError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstProblem();
      return;
    }

    const { name, email, departmentId, salary, status, inactiveReason } = this.form.getRawValue();
    if (departmentId === null || salary === null) return; // already guarded by the validators

    const dto: CreateEmployeeDto = {
      name: name.trim(),
      email: email.trim(),
      departmentId,
      salary,
      status,
      ...(status === 'inactive' ? { inactiveReason: inactiveReason.trim() } : {}),
    };

    this.saving.set(true);
    const request$ =
      this.employee === null
        ? this.service.create(dto)
        : this.service.update(this.employee.id, dto);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saved = true;
        this.store.reload();
        void this.router.navigate(['/employees']).then(
          (navigated) => {
            if (!navigated) this.afterSaveWithoutNavigation();
          },
          () => this.afterSaveWithoutNavigation(),
        );
      },
      error: (error: unknown) => {
        this.saveError.set(toApiError(error).message);
        this.saving.set(false);
      },
    });
  }

  private syncInactiveReason(status: EmployeeStatus): void {
    const reason = this.form.controls.inactiveReason;
    if (status === 'inactive') {
      reason.enable();
    } else {
      reason.reset('');
      reason.disable();
    }
  }

  // Moves focus to the first field that needs attention, so keyboard and screen-reader users
  // land on the problem instead of staying on the Save button.
  private focusFirstProblem(): void {
    const controls = this.form.controls;
    const order: FieldName[] = [
      'name',
      'email',
      'departmentId',
      'salary',
      'status',
      'inactiveReason',
    ];
    const target =
      order.find((name) => controls[name].invalid) ?? (this.form.errors ? 'salary' : null);
    if (target) this.host.nativeElement.querySelector<HTMLElement>(`#${target}`)?.focus();
  }

  // The employee IS saved, but the list did not open. A new employee exists already, so keep Save
  // disabled to avoid a duplicate. An edit can safely be saved again (PUT).
  private afterSaveWithoutNavigation(): void {
    this.saveError.set('Saved, but the list could not be opened. Use Cancel to go back.');
    if (this.employee !== null) {
      this.saved = false;
      this.saving.set(false);
    }
  }
}
