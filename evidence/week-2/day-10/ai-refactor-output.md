# Promt

Suggest refactors for src/app that reduce duplication or dead code WITHOUT
changing behaviour. Do NOT edit any files. For each refactor give: the files
affected, the change, the risk, and which existing tests would catch a
mistake. Rank them. Say which ones you would not do, and why.





# AI Ans



Running the existing test suite (ng test --watch=false) to verify which specs currently execute and cover the refactor targets.

Here are the suggested behaviour-preserving refactors for src/app, ranked from highest to lowest value, followed by refactors I would intentionally skip. No files were edited.

(Note: Running ng test --watch=false failed at Vitest runner initialization before executing any specs, so test coverage notes below come from reading the spec files directly.)

Ranked Refactors (Recommended)
1. Extract a shared toLoadState RxJS operator and LOADING_STATE sentinel (Duplication)
Files affected:
load-state.ts
employee.store.ts
department-list.ts
The change: Both EmployeeStore and DepartmentList define an identical const loading: LoadState<...> = { status: 'loading' } and duplicate the same map → startWith(loading) → catchError(... toApiError(error).message ...) pipeline inside toSignal(..., { initialValue: loading }). Export LOADING_STATE: LoadState<never> = { status: 'loading' } and a toLoadState<T>(): OperatorFunction<T, LoadState<T>> helper from load-state.ts, then replace both inline pipelines with .pipe(toLoadState()) and { initialValue: LOADING_STATE }.
Risk: Low. Must preserve synchronous startWith(LOADING_STATE) inside the operator so switchMap resets EmployeeStore.state to 'loading' on reload/filter changes, and preserve { initialValue: LOADING_STATE } on toSignal.
Existing tests that would catch a mistake:
employee.store.spec.ts (starts in the loading state, shows employees after the first response, shows a friendly message when the request fails, requests again with the new status filter, requests again on reload).
Gap: department-list.spec.ts only asserts should create (and does not supply HttpClient in TestBed), so DepartmentList state transitions are only covered indirectly via EmployeeStore's tests and TypeScript checking.
2. Remove the unused EmployeeCard scaffold component (Dead code)
Files affected:
employee-card.ts
employee-card.html
employee-card.scss
employee-card.spec.ts
The change: Delete all four files. EmployeeCard is an unmodified CLI stub (<p>employee-card works!</p>) with no imports or selector usages anywhere in src/app outside its own spec.
Risk: Very low (unless kept intentionally as a starter file for a future training exercise).
Existing tests that would catch a mistake: Removing employee-card.spec.ts removes its only reference; ng build and the remaining specs would fail compilation if any import remained.
3. Factor out the shared string-guard/trim wrapper in text.validators.ts (Duplication)
Files affected:
text.validators.ts
The change: notBlank, trimmedMinLength, and strictEmail each repeat const value: unknown = control.value; if (typeof value !== 'string' || value.length === 0) return null; and then call value.trim(). Extract a private nonEmptyStringValidator(validate: (trimmed: string) => ValidationErrors | null): ValidatorFn helper inside text.validators.ts and express all three validators with it.
Risk: Very low. Must continue checking raw value.length === 0 (not trimmed.length === 0) before invoking validate, otherwise whitespace-only inputs ('   ') would bypass notBlank and trimmedMinLength.
Existing tests that would catch a mistake:
text.validators.spec.ts (explicitly tests '   ', '', ' a', and ' asha@example.com ').
employee-form.spec.ts (does not save an invalid form and shows the problems).
4. Deduplicate repeated error(...) and salaryRuleMessage() calls in employee-form.html (Duplication)
Files affected:
employee-form.html
The change: Each field (name, email, departmentId, salary, inactiveReason) evaluates error(field, label) three times in the template (aria-invalid, aria-describedby, and @if), and salary repeats error('salary', 'Salary') || / ?? salaryRuleMessage() three times across lines 63–68. Use Angular @let declarations per field (e.g. @let nameError = error('name', 'Name'); and @let salaryError = error('salary', 'Salary') ?? salaryRuleMessage();) and reuse those locals for aria-invalid, aria-describedby, and @if. (error() in validation-messages.ts always returns null or a non-empty string, so ?? matches || on line 63.)
Risk: Very low. Must keep existing element IDs (department-error vs departmentId, reason-error vs inactiveReason) and aria-* bindings intact.
Existing tests that would catch a mistake:
employee-form.spec.ts (does not save an invalid form and shows the problems) and lines 201–208 (moves focus to the salary field when only the salary rule is broken). Gap: aria-invalid and aria-describedby are not asserted in the spec.
5. Remove dead model/mapper exports and unexport isApiError (Dead code)
Files affected:
employee.ts (UpdateEmployeeDto, EmployeeSummary)
employee.mapper.ts (filterByStatus, parseEmployees)
employee.mapper.spec.ts and lines 56–75
to-api-error.ts (isApiError)
The change: Delete UpdateEmployeeDto, EmployeeSummary, filterByStatus, and parseEmployees (plus the unit tests that exist solely for filterByStatus and parseEmployees), as none have callers in production src/app code. Drop export from isApiError since only toApiError uses it.
Risk: Low for app runtime; slightly higher as a maintenance judgment call because employee.ts (// Derived types (using utility types)) and employee.mapper.spec.ts look like intentional training artifacts.
Existing tests that would catch a mistake:
employee.mapper.spec.ts (would fail compilation if filterByStatus/parseEmployees were removed without updating the spec).
to-api-error.spec.ts (keeps an ApiError unchanged still exercises isApiError via toApiError).
6. Generate LabPage row-count <option> elements from ROW_COUNTS (Duplication)
Files affected:
lab-page.ts
lab-page.html
The change: Expose protected readonly rowCounts = ROW_COUNTS; on LabPage and replace the hardcoded <option value="500">500</option>…<option value="10000">10000</option> list with @for (count of rowCounts; track count) { <option [value]="count">{{ count }}</option> }.
Risk: Very low. Ensure value renders as stringified numbers matching ROW_COUNTS so setRowCount(rowsSelect.value) continues to pass ROW_COUNTS.includes(Number(value)) and the initial <select [value]="rowCount()"> selects 2000.
Existing tests that would catch a mistake: None — there is no lab-page.spec.ts in src/app/features/lab/. Only template type-checking (ng build) and manual UI checks cover this.
7. Remove dead/stray top-level statements in spec files (Dead code)
Files affected:
app.spec.ts (providers: [provideRouter([]), Router, Component]; — a no-op labeled array expression)
department-list.spec.ts (providers: [provideHttpClient(), provideHttpClientTesting()]; and unused imports)
employee-list.spec.ts (two top-level await TestBed.configureTestingModule(...).compileComponents() calls before describe)
The change: Remove the dead labeled statements in app.spec.ts and department-list.spec.ts and the orphaned top-level TestBed calls in employee-list.spec.ts.
Risk: Very low for app.spec.ts and department-list.spec.ts (the labeled expressions do nothing). Medium for employee-list.spec.ts, because top-level await TestBed.configureTestingModule(...) actually mutates global TestBed before beforeEach runs—removing it without verifying could change TestBed provider state for EmployeeList (which injects EmployeeStore → EmployeeService → HttpClient).
Existing tests that would catch a mistake:
app.spec.ts, department-list.spec.ts, and employee-list.spec.ts.
(Unrelated coverage note: employee.resolver.spec.t has a .t extension instead of .ts, so tsconfig.spec.json (src/**/*.spec.ts) excludes it from test runs.)
Refactors I would NOT do (and why)

Extracting a shared readResolvedEmployee() helper for employee-detail.ts and employee-form.ts

Why not: Both files only share two trivial lines (snapshot.data['employee'] + isEmployee(...) ? ... : null). Adding a helper function and extra imports just to save one line per component adds indirection without meaningful clarity.

Creating a reusable <app-form-field> wrapper component for employee-form.html

Why not: EmployeeForm is the only form in src/app, and its controls vary (input, select, textarea), error IDs (department-error, reason-error), inline API alerts (departmentsError()), and group-level rules (salaryRuleMessage()). Abstracting it behind ControlContainer + content projection + attribute forwarding would add substantial complexity for zero reuse; Rank 4 (@let) removes the template repetition cleanly without new abstractions.

Sharing a login-redirect UrlTree helper between auth.guard.ts and admin.guard.ts

Why not: Each guard derives returnUrl differently (segments vs state.url) and the shared logic is a single standard router.createUrlTree(['/login'], { queryParams: { returnUrl } }) call. Wrapping a one-line Angular API call obscures standard guard code for negligible gain.

Removing EmployeeStore.employees in employee.store.ts

Why not: Although employees() is currently only read internally by count(), it is a 4-line derived selector that naturally complements state() and count() on the store's public API. Removing it saves almost nothing and reduces API symmetry.

Deleting empty component stylesheets (login.scss, department-list.scss, employee-detail.scss, employee-list.scss)

Why not: Empty .scss files emit no CSS overhead, match Angular CLI component-folder conventions across the repo, and deleting them would require updating four @Component decorators for zero runtime or maintenance benefit.

Driving both the HTML results table and copyResults() Markdown export from a shared column config in lab-page.ts and lab-page.html

Why not: LabPage is explicitly a standalone Day 8 benchmarking tool with no unit tests (lab-page.spec.ts does not exist). Replacing a plain static 9-column table with a column-descriptor abstraction adds indirection for a non-product page that rarely changes.