import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { errorMessage } from '../../../../shared/validators/validation-messages';
import {
  notBlank,
  strictEmail,
  trimmedMinLength,
} from '../../../../shared/validators/text.validators';
import { Department } from '../../../departments/models/department';
import { DepartmentService } from '../../../departments/services/department.service';
import { DEPARTMENT_MIN_SALARY } from '../../models/department-rules';
import { CreateEmployeeDto, EmployeeStatus } from '../../models/employee';
import { EmployeeService } from '../../services/employee.service';
import { salaryMeetsMinimum } from '../../validators/salary-meets-minimum.validator';
import { toApiError } from '../../../../core/errors/to-api-error';
import { EmployeeStore } from '../../store/employee.store';

type FieldName = 'name' | 'email' | 'departmentId' | 'salary' | 'status' | 'inactiveReason';

@Component({
  selector: 'app-employee-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './employee-form.html',
  styleUrl: './employee-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeForm {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly service = inject(EmployeeService);
  private readonly departmentService = inject(DepartmentService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly store = inject(EmployeeStore);

  private readonly idParam = this.route.snapshot.paramMap.get('id');
  protected readonly employeeId = this.idParam === null ? null : Number(this.idParam);
  protected readonly isEdit = this.employeeId !== null;

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null);

  protected readonly departmentsError = signal(false);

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
    this.form.controls.status.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((status) => this.syncInactiveReason(status));

    if (this.employeeId !== null) {
      this.loadEmployee(this.employeeId);
    }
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
      this.employeeId === null
        ? this.service.create(dto)
        : this.service.update(this.employeeId, dto);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.store.reload();
        void this.router.navigate(['/employees']);
      },
      error: (error: unknown) => {
        this.saveError.set(toApiError(error).message);
        this.saving.set(false);
      },
    });
  }

  private loadEmployee(id: number): void {
    if (Number.isNaN(id)) {
      this.loadError.set('Invalid employee id.');
      return;
    }
    this.loading.set(true);
    this.service
      .getById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (employee) => {
          this.form.patchValue(employee);
          this.syncInactiveReason(employee.status);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loadError.set(toApiError(error).message);
          this.loading.set(false);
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
}
