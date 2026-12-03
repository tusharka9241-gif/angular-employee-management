import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Subject, of, throwError } from 'rxjs';
import { Department } from '../../../departments/models/department';
import { DepartmentService } from '../../../departments/services/department.service';
import { CreateEmployeeDto, Employee } from '../../models/employee';
import { EmployeeService } from '../../services/employee.service';
import { EmployeeStore } from '../../store/employee.store';
import { EmployeeForm } from './employee-form';

@Component({ template: '' })
class ListStub {}

const departments: Department[] = [
  { id: 1, name: 'Engineering' },
  { id: 2, name: 'HR' },
];

// An employee as the resolver would hand it to the edit page.
const existing: Employee = {
  id: 7,
  name: 'Neha Kulkarni',
  email: 'neha@example.com',
  departmentId: 2,
  salary: 58000,
  status: 'inactive',
  inactiveReason: 'On leave',
};

const saved: Employee = { ...existing, id: 99 };

// Test doubles. These return canned data (stubs) and record their calls (spies),
// so the test never touches the network or the real store.
function createDoubles() {
  return {
    employees: {
      create: vi.fn((_dto: CreateEmployeeDto) => of(saved)),
      update: vi.fn((_id: number, _dto: CreateEmployeeDto) => of(saved)),
    },
    departments: { getAll: vi.fn(() => of(departments)) },
    store: { reload: vi.fn() },
  };
}
type Doubles = ReturnType<typeof createDoubles>;

// Opens the form through the real router, so the resolved employee arrives like it does in the app.
async function setup(options: { url?: string; doubles?: Doubles } = {}) {
  const doubles = options.doubles ?? createDoubles();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'employees/new', component: EmployeeForm },
        {
          path: 'employees/:id/edit',
          component: EmployeeForm,
          resolve: { employee: () => existing },
        },
        { path: 'employees', component: ListStub },
      ]),
      { provide: EmployeeService, useValue: doubles.employees },
      { provide: DepartmentService, useValue: doubles.departments },
      { provide: EmployeeStore, useValue: doubles.store },
    ],
  });

  const harness = await RouterTestingHarness.create();
  const component = await harness.navigateByUrl(options.url ?? '/employees/new', EmployeeForm);
  const element = harness.fixture.nativeElement as HTMLElement;
  return { ...doubles, harness, component, element, router: TestBed.inject(Router) };
}

// Fills the form through its API: untrimmed on purpose, to prove the form trims.
function fillValid(component: EmployeeForm, overrides: Partial<CreateEmployeeDto> = {}): void {
  component['form'].patchValue({
    name: '  Asha Patil  ',
    email: ' asha@example.com ',
    departmentId: 1,
    salary: 60000,
    ...overrides,
  });
}

// Submits through the DOM, so the template wiring (ngSubmit) is tested too.
function submit(element: HTMLElement): void {
  element.querySelector('form')?.dispatchEvent(new Event('submit'));
}

describe('EmployeeForm: saving a new employee', () => {
  it('creates the employee with trimmed values, reloads the list and goes back to it', async () => {
    const { component, element, employees, store, router } = await setup();
    fillValid(component);

    submit(element);

    expect(employees.create).toHaveBeenCalledTimes(1);
    expect(employees.create).toHaveBeenCalledWith({
      name: 'Asha Patil',
      email: 'asha@example.com',
      departmentId: 1,
      salary: 60000,
      status: 'active',
    });
    expect(store.reload).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(router.url).toBe('/employees'));
  });

  it('sends the reason when the employee is inactive', async () => {
    const { component, element, employees } = await setup();
    fillValid(component, { status: 'inactive', inactiveReason: '  On leave  ' });

    submit(element);

    expect(employees.create).toHaveBeenCalledWith({
      name: 'Asha Patil',
      email: 'asha@example.com',
      departmentId: 1,
      salary: 60000,
      status: 'inactive',
      inactiveReason: 'On leave',
    });
  });

  it('does not save an invalid form and shows the problems', async () => {
    const { element, harness, employees, store } = await setup();

    submit(element);
    await harness.fixture.whenStable();

    expect(employees.create).not.toHaveBeenCalled();
    expect(store.reload).not.toHaveBeenCalled();
    expect(element.querySelectorAll('.error').length).toBeGreaterThan(0);
  });

  it('shows the error and lets the user try again when saving fails', async () => {
    const doubles = createDoubles();
    doubles.employees.create.mockReturnValue(
      throwError(() => ({
        status: 500,
        message: 'The server had a problem. Please try again later.',
      })),
    );
    const { component, element, harness, store, router } = await setup({ doubles });
    fillValid(component);

    submit(element);
    await harness.fixture.whenStable();

    expect(element.querySelector('p[role="alert"]')?.textContent).toContain(
      'The server had a problem',
    );
    expect(element.querySelector('button[type="submit"]')?.hasAttribute('disabled')).toBe(false);
    expect(store.reload).not.toHaveBeenCalled();
    expect(router.url).toBe('/employees/new');
  });

  it('ignores a second submit while the first save is still running', async () => {
    const doubles = createDoubles();
    const pending = new Subject<Employee>();
    doubles.employees.create.mockReturnValue(pending);
    const { component, element, store, router } = await setup({ doubles });
    fillValid(component);

    submit(element);
    submit(element);

    expect(doubles.employees.create).toHaveBeenCalledTimes(1);
    pending.next(saved);
    pending.complete();
    expect(store.reload).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(router.url).toBe('/employees'));
  });
});

describe('EmployeeForm: unsaved changes', () => {
  it('has none before the user touches anything', async () => {
    const { component } = await setup();
    expect(component.hasUnsavedChanges()).toBe(false);
  });

  it('has some after the user edits a field', async () => {
    const { component } = await setup();
    component['form'].controls.name.setValue('Asha');
    component['form'].controls.name.markAsDirty();
    expect(component.hasUnsavedChanges()).toBe(true);
  });

  it('has none after a successful save, so leaving does not ask again', async () => {
    const { component, element, router } = await setup();
    fillValid(component);
    component['form'].markAsDirty();

    submit(element);
    await vi.waitFor(() => expect(router.url).toBe('/employees'));

    expect(component.hasUnsavedChanges()).toBe(false);
  });
});

describe('EmployeeForm: accessibility and leaving the page', () => {
  it('moves focus to the first invalid field when the form is rejected', async () => {
    const { element } = await setup();

    submit(element);

    expect(document.activeElement?.id).toBe('name');
  });

  it('moves focus to the salary field when only the salary rule is broken', async () => {
    const { component, element } = await setup();
    fillValid(component, { departmentId: 1, salary: 10000 });

    submit(element);

    expect(document.activeElement?.id).toBe('salary');
  });

  it('counts a save that is still running as unsaved', async () => {
    const doubles = createDoubles();
    doubles.employees.create.mockReturnValue(new Subject<Employee>());
    const { component, element } = await setup({ doubles });
    fillValid(component);

    submit(element);

    expect(component.hasUnsavedChanges()).toBe(true);
  });

  it('asks the browser to warn before the tab is closed while there are unsaved changes', async () => {
    const { component } = await setup();
    component['form'].controls.name.setValue('Asha');
    component['form'].controls.name.markAsDirty();

    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it('does not warn when nothing changed', async () => {
    await setup();

    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
  });
});
