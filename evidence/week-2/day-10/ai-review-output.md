Code review of src/app (excluding src/app/features/lab, with *.spec.ts inspected only to identify untested behavior). No files were modified.

Security

Client-side-only authentication and sessionStorage role check

Category: Security
File & line: auth.service.ts, login.ts, admin.guard.ts, employee-list.ts
Why it is a problem: AuthService stores the user's role ('admin' | 'viewer') in sessionStorage (mock-role) with no credentials, token, or server session (explicitly noted as a learning mock in auth.service.ts). Route guards (authMatchGuard, adminGuard), UI controls (auth.isAdmin()), and EmployeeList.remove() treat this browser-writable state as authorization, and EmployeeService/DepartmentService send no auth headers or tokens.
How to reproduce / verify: Open DevTools Console on /login, run sessionStorage.setItem('mock-role', 'admin'), reload, and navigate to /employees/new or delete an employee without signing in.
Severity: High (as an auth control; expected only while intentionally mocked)
Confidence: High

Unvalidated API response in DepartmentService.getAll()

Category: Security (Trust in API data)
File & line: department.service.ts
Why it is a problem: Unlike EmployeeService (which validates responses with toEmployee/toEmployees), DepartmentService.getAll() relies solely on the TypeScript generic http.get<Department[]> with no runtime type/shape validation. If the API returns null, an error object, or malformed items, DepartmentList (department-list.html) and EmployeeForm (employee-form.html) can throw runtime exceptions or bind invalid departmentId values instead of surfacing InvalidResponseError.
How to reproduce / verify: Stub GET /departments to return {} or [{"id":"bad"}] and open /departments or /employees/new.
Severity: Medium
Confidence: High

toApiError trusts any non-HttpErrorResponse object matching { status: number, message: string }

Category: Security (Error leakage) / Reliability
File & line: to-api-error.ts
Why it is a problem: If an unexpected error object (outside HttpErrorResponse, TimeoutError, and InvalidResponseError) happens to carry numeric status and string message properties, toApiError returns its raw message verbatim to UI alerts instead of a sanitized message. Additionally, to-api-error.ts, app.routes.ts, and employee-form.html expose infrastructure phrasing ("Check ... that the API is running" / "Is the API running?").
How to reproduce / verify: Reject an observable consumed by toApiError with { status: 500, message: 'SQLSTATE ...' } and observe the alert text.
Severity: Low
Confidence: High

Weak bounds in isEmployee runtime validator

Category: Security (Trust in API data)
File & line: employee.mapper.ts
Why it is a problem: isEmployee only checks isFiniteNumber for id, departmentId, and salary (allowing 0, negative numbers, or decimals like 1.5), even though employeeResolver (employee.resolver.ts) enforces /^[1-9]\d{0,8}$/ for id and EmployeeForm enforces min(1). An API response with id: 1.5 or id: -1 passes isEmployee and creates broken /employees/-1 links. Also parseEmployees (employee.mapper.ts) does not strip extra fields via toEmployee (though it is currently unused).
How to reproduce / verify: Return { id: -1, name: 'A', email: 'a@b.co', departmentId: 1, salary: -5, status: 'active' } from GET /employees and click the generated row link.
Severity: Low
Confidence: High

isSafeReturnUrl checks encoded input before decodeURIComponent

Category: Security (Redirects / returnUrl)
File & line: login.ts
Why it is a problem: isSafeReturnUrl runs its leading-slash, control-character, and /login checks on the raw url string and only verifies that decodeURIComponent(url) does not throw, discarding the decoded result. Percent-encoded variants like /%6cogin or /%2f pass the regexes. Because router.navigateByUrl (login.ts) routes internally via Angular UrlSerializer, this does not cause an external open redirect, but it weakens the /login and character-filtering invariants.
How to reproduce / verify: Call isSafeReturnUrl('/%6cogin') or visit /login?returnUrl=%2F%6cogin and sign in.
Severity: Low
Confidence: High

(Note: No XSS sinks such as innerHTML, outerHTML, or DomSanitizer.bypassSecurityTrust* exist in src/app.)

Accessibility (WCAG 2.2 AA)

Entire employee list and role="alert" wrapped inside aria-live="polite"

Category: Accessibility — WCAG 4.1.3 Status Messages (AA), WCAG 1.3.1 Info and Relationships (A)
File & line: employee-list.html
Why it is a problem: <div aria-live="polite"> wraps not only the status summary (Loading…, No employees found., Showing N employee(s)) but also the entire <ul> of employee rows (links, emails, Edit links, Delete buttons) and <p role="alert"> at line 42. Every debounced search keystroke or filter change can cause screen readers to announce the entire list, and nesting role="alert" (assertive) inside aria-live="polite" mixes politeness levels.
How to reproduce / verify: Open /employees with a screen reader (NVDA/VoiceOver), type in the Search input, and observe the live-region announcement verbosity.
Severity: Medium
Confidence: High

Identical accessible names on repeated row Edit links and Delete buttons

Category: Accessibility — WCAG 4.1.2 Name, Role, Value (A), WCAG 2.4.6 Headings and Labels (AA) (and WCAG 2.4.4 Link Purpose (In Context) (A) if read out of list context)
File & line: employee-list.html
Why it is a problem: Every row renders <a ...>Edit</a> and <button ...>Delete</button> with no employee identifier in aria-label or aria-describedby. Screen reader users navigating by buttons or links list hear repeated "Edit" and "Delete" controls with no indication of which employee is affected.
How to reproduce / verify: Sign in as admin, open /employees, and open a screen reader's Elements List (Buttons / Links).
Severity: Medium
Confidence: High

No skip link to bypass repeated header navigation

Category: Accessibility — WCAG 2.4.1 Bypass Blocks (A)
File & line: app.html
Why it is a problem: <app-header /> precedes <main> on every route with no "Skip to main content" link (<a href="#main">), forcing keyboard-only users to tab through header links and session controls on every page load/navigation.
How to reproduce / verify: Sign in, press Tab from the top of any page, and verify there is no skip link before Employees, Departments, and Sign out.
Severity: Medium
Confidence: High

No focus management on route changes or failed form submission

Category: Accessibility — WCAG 2.4.3 Focus Order (A), WCAG 3.3.1 Error Identification (A), WCAG 4.1.3 Status Messages (AA)
File & line: app.html, employee-form.ts, employee-form.html
Why it is a problem:
Navigating from a link inside a routed component (e.g., Add employee, Edit, Cancel, Back to list) destroys the focused element, dropping keyboard focus to <body>.
Submitting an invalid EmployeeForm displays inline errors above the Save button without moving focus to an error summary or the first invalid field, and the field error <p> elements lack a live summary announcement (role="alert" / aria-live), leaving screen reader users unaware that submission failed.
How to reproduce / verify: Navigate to /employees/new via keyboard, press Enter on Save with empty fields; observe focus remains on Save with no spoken announcement.
Severity: Medium
Confidence: High

Missing visual required-field indicators and pre-error instructions (including department salary minimums)

Category: Accessibility — WCAG 3.3.2 Labels or Instructions (A)
File & line: employee-form.html, employee-form.ts
Why it is a problem: Required fields set aria-required="true" for assistive tech, but <label> text has no visual indicator (* or (required)) for sighted users. Additionally, field constraints—especially department-specific minimum salaries (40000/30000/35000) and name/reason length bounds—are not shown until after a user triggers a validation error.
How to reproduce / verify: Open /employees/new and inspect the labels for Name, Email, Department, Salary, Status; none indicate which fields are required or what minimum salary applies.
Severity: Medium
Confidence: High

Department load error is not programmatically associated with the Department <select>

Category: Accessibility — WCAG 1.3.1 Info and Relationships (A), WCAG 4.1.2 Name, Role, Value (A)
File & line: employee-form.html
Why it is a problem: <p class="error" role="alert"> for departmentsError() has no id and is not referenced by aria-describedby on <select id="departmentId">. When tabbing to the empty Department dropdown, a screen reader user does not hear why no departments are available.
How to reproduce / verify: Fail GET /departments, open /employees/new, and focus the Department <select> with a screen reader.
Severity: Low
Confidence: High

Ephemeral role="status" elements mounted/unmounted via @if

Category: Accessibility — WCAG 4.1.3 Status Messages (AA)
File & line: header.html, department-list.html
Why it is a problem: <span role="status">Loading…</span> and <p role="status">Loading…</p> are inserted into and removed from the DOM dynamically with @if instead of updating text inside a persistent live-region container. Screen readers frequently miss announcements when a role="status" node is newly mounted.
How to reproduce / verify: Trigger a slow resolver navigation or /departments load with NVDA/JAWS and verify whether "Loading…" is announced.
Severity: Low
Confidence: Medium

Submit button disabled during save drops keyboard focus

Category: Accessibility — WCAG 2.4.3 Focus Order (A), WCAG 2.4.7 Focus Visible (AA)
File & line: employee-form.html
Why it is a problem: [disabled]="saving()" disables the focused Save button as soon as save() begins, causing browsers to drop focus from the button (and if afterSaveWithoutNavigation() runs on create, it stays permanently disabled).
How to reproduce / verify: Focus Save, press Enter with a slow POST /employees, and check document.activeElement.
Severity: Low
Confidence: High

Fallback null employee in EmployeeDetail renders a page with no <h1>

Category: Accessibility — WCAG 1.3.1 Info and Relationships (A), WCAG 2.4.6 Headings and Labels (AA)
File & line: employee-detail.html
Why it is a problem: If employee is null (handled in employee-detail.ts), the template renders only <a routerLink="/employees">Back to list</a> with no <h1> and no explanatory message.
How to reproduce / verify: Instantiate EmployeeDetail without resolved employee route data (as in its spec) and inspect the rendered DOM.
Severity: Low
Confidence: High
Performance

Injecting singleton EmployeeStore on EmployeeForm triggers an unwanted GET /employees request

Category: Performance (Unnecessary network & RxJS work)
File & line: employee-form.ts, employee.store.ts
Why it is a problem: EmployeeStore is providedIn: 'root' and starts toObservable(this.query).pipe(switchMap(() => this.service.getAll(...))) immediately on instantiation. Opening /employees/new or /employees/:id/edit directly injects EmployeeStore only to call this.store.reload() on save (employee-form.ts), which triggers an unnecessary GET /employees request before the form is even submitted.
How to reproduce / verify: Sign in, navigate directly to /employees/new in the Network tab, and observe an immediate GET /employees request alongside GET /departments.
Severity: Medium
Confidence: High

Root EmployeeStore retains data and subscriptions across sign-out

Category: Performance (Subscriptions / state lifecycle) & Privacy
File & line: employee.store.ts, header.ts
Why it is a problem: Because EmployeeStore is a root singleton and signOut() never resets it, the loaded Employee[] list, search query, and status filter remain in memory after signing out and persist across user role switches.
How to reproduce / verify: Visit /employees, type a search filter, click Sign out, sign back in, and observe the cached list and prior search/filter state remain active.
Severity: Low
Confidence: High

Uncached DepartmentService.getAll() re-fetches on every form/page open

Category: Performance (Unnecessary network work)
File & line: department.service.ts, employee-form.ts, department-list.ts
Why it is a problem: Both DepartmentList and EmployeeForm subscribe to departmentService.getAll() on component creation with no caching (shareReplay), causing repeated GET /departments requests on every navigation between /departments, /employees/new, and /employees/:id/edit.
How to reproduce / verify: Navigate between /departments and /employees/new with DevTools Network open and observe repeated GET /departments calls.
Severity: Low
Confidence: High

Repeated validation method invocations in employee-form.html

Category: Performance (Unnecessary template work)
File & line: employee-form.html, employee-form.html
Why it is a problem: error(...) is called 3 times per field (for aria-invalid, aria-describedby, and @if), and salaryRuleMessage() is also called 3 times per change detection pass (18 calls per CD pass). While OnPush limits CD frequency and the lookups are cheap, computing a per-field signal or binding @let once per field avoids redundant calls.
How to reproduce / verify: Inspect employee-form.html.
Severity: Low
Confidence: High

App component lacks ChangeDetectionStrategy.OnPush

Category: Performance (Change detection consistency)
File & line: app.ts
Why it is a problem: Every active page/layout component uses ChangeDetectionStrategy.OnPush, while the root App component uses default (CheckAlways) change detection.
How to reproduce / verify: Inspect @Component metadata in app.ts.
Severity: Low
Confidence: High
Maintainability

Edit form breaks visually if GET /departments fails

Category: Maintainability (Bug / State inconsistency)
File & line: employee-form.ts, employee-form.ts, employee-form.html
Why it is a problem: In edit mode, form.patchValue(this.employee) sets departmentId to an existing numeric id. If departmentService.getAll() errors and returns [], <select> only contains the "Select department" (null) option while the form control still holds the patched numeric id, letting the user submit without being able to view or select departments (and with no retry button).
How to reproduce / verify: Stub GET /departments to return HTTP 500, open /employees/1/edit, and inspect the Department dropdown vs form.controls.departmentId.value.
Severity: Medium
Confidence: High

Hardcoded department salary minimums decoupled from /departments API

Category: Maintainability (Fragile coupling)
File & line: department-rules.ts, salary-meets-minimum.validator.ts
Why it is a problem: DEPARTMENT_MIN_SALARY hardcodes { 1: 40000, 2: 30000, 3: 35000 } tied to db.json. Any new or re-indexed department silently skips the minimum-salary rule because min === undefined returns null.
How to reproduce / verify: Add a department with id: 4 in the API and submit salary: 1 for it in /employees/new.
Severity: Medium
Confidence: High

employeeResolver treats HTTP 401/403 as /unavailable

Category: Maintainability (Inconsistent error handling)
File & line: employee.resolver.ts, to-api-error.ts
Why it is a problem: employeeResolver maps status === 404 to /not-found and all other errors (including 401/403) to /unavailable ("Service unavailable... Check that the API is running"). Similarly, messageForStatus in toApiError has no specific messages for 401 or 403.
How to reproduce / verify: Return 403 from GET /employees/1 and navigate to /employees/1; the router redirects to /unavailable.
Severity: Low
Confidence: High

authMatchGuard drops query parameters and fragments from returnUrl

Category: Maintainability (Inconsistent guard behavior)
File & line: auth.guard.ts, admin.guard.ts
Why it is a problem: authMatchGuard builds returnUrl solely from UrlSegment.path, discarding query params/fragments, whereas adminGuard uses state.url (which preserves them).
How to reproduce / verify: While signed out, navigate to /employees?foo=bar; returnUrl becomes /employees without ?foo=bar.
Severity: Low
Confidence: High

Duplicated LoadState RxJS-to-Signal boilerplate and missing retry on DepartmentList

Category: Maintainability (Duplication / Inconsistent UX)
File & line: department-list.ts, employee.store.ts, department-list.html
Why it is a problem: Both DepartmentList and EmployeeStore repeat the map -> startWith(loading) -> catchError(toApiError) LoadState wrapper, and DepartmentList lacks the Reload button present in EmployeeList (employee-list.html).
How to reproduce / verify: Compare department-list.ts with employee.store.ts.
Severity: Low
Confidence: High

Snapshot-only route reads and inconsistent StatusPage template pattern

Category: Maintainability (Inconsistent patterns)
File & line: employee-form.ts, employee-detail.ts, status-page.ts
Why it is a problem: EmployeeDetail and EmployeeForm duplicate the snapshot.data['employee'] + isEmployee check and would not react if the same component instance were ever reused across :id changes. StatusPage also uses an inline template unlike all other page components, and reads snapshot.data once at construction.
How to reproduce / verify: Inspect employee-detail.ts, employee-form.ts, and status-page.ts.
Severity: Low
Confidence: High

Dead code and unused exports

Category: Maintainability (Dead code)
File & line:
Unused scaffold component: employee-card.ts (plus its HTML, SCSS, and spec)
Unused mapper functions: filterByStatus and parseEmployees in employee.mapper.ts
Unused types: UpdateEmployeeDto and EmployeeSummary in employee.ts (EmployeeService.update takes CreateEmployeeDto)
Unused signal: title in app.ts
Why it is a problem: Dead code increases maintenance surface and misleads readers about what is actually used in production.
How to reproduce / verify: Search src/app for references to those symbols; none exist outside their definitions and unit specs.
Severity: Low
Confidence: High
Missing or Broken Tests (*.spec.ts gaps)
Misnamed spec file (effectively untested resolver): employee.resolver.spec.t ends in .spec.t instead of .spec.ts, so test runners looking for *.spec.ts skip employeeResolver completely. (Medium, High confidence)
Broken/stub-only specs:
department-list.spec.ts has a stray labeled statement providers: [...] outside TestBed.configureTestingModule, omits HttpClient providers, and only has should create (loading, error, empty, and list rendering are untested).
department.service.spec.ts omits HttpClient providers and never tests getAll().
employee-list.spec.ts has top-level await TestBed.configureTestingModule(...) calls outside beforeEach while beforeEach lacks HttpClient/Router providers, and leaves search, status filtering, refresh(), remove() (admin check, confirm, 404 refresh, errors, double-click lock), and role-gated template branches untested.
employee-detail.spec.ts only tests should create with employee === null; rendering employee fields, inactiveReason, and admin Edit link gating are untested.
Missing spec file: status-page.ts has no .spec.ts file.
Untested branches in existing specs:
employee-form.spec.ts: Edit flow (/employees/:id/edit, service.update, afterSaveWithoutNavigation), departmentsError(), salaryRuleMessage() UI rendering, and syncInactiveReason reset when switching back to 'active' are untested.
login.spec.ts: Login.signIn() navigation and returnUrl handling are untested.
header.spec.ts: signOut() (including cancelled unsavedChangesGuard), navigating() indicator, and signed-out Sign in link are untested.
text.validators.spec.ts: errorMessage() branches for blank, strictEmail, maxlength, min, null control, and unknown errors are untested.
to-api-error.spec.ts: 400, 422, 408 HttpErrorResponse, and fallback status codes (401, 403) are untested.
employee.store.spec.ts: search trimming deduplication and switchMap cancellation of overlapping requests are untested.
app.config.ts and app.routes.ts: route guard/resolver wiring and interceptor ordering have no integration tests.
Unsure
WCAG 2.2 SC 2.5.8 Target Size (Minimum) (AA), SC 2.4.7 Focus Visible (AA), and SC 1.4.3 Contrast (Minimum) (AA) across unstyled controls: None of the component SCSS files in src/app (app.scss, header.scss, employee-list.scss, employee-form.scss, employee-detail.scss, department-list.scss, login.scss) set padding/min-size on adjacent buttons/links (e.g., Edit and Delete in employee-list.html:55-58 or Save and Cancel in employee-form.html:102-103), nor do they define global focus/color styles. Whether these pass or fail depends on global styles outside src/app (e.g., src/styles.scss), which were not read.
Document language and viewport/zoom settings (WCAG 3.1.1, 1.4.4, 1.4.10): Depends on src/index.html, which is outside src/app.
Server-side API URL scheme (HTTP vs HTTPS), CORS, and backend enforcement: API_BASE_URL reads environments/environment, which is outside src/app.
What I Did NOT Check
src/app/features/lab/** (explicitly skipped per instructions)
Files outside src/app (src/index.html, src/styles.scss, src/main.ts, src/environments/*, angular.json, package.json, tsconfig*.json, eslint.config.js, backend / db.json)
Executing the test suite, linter, typechecker, production build, or bundle-size analyzer (ng test, ng lint, ng build)
Live runtime verification in a browser, DevTools network/performance profiling, or testing with an actual screen reader (NVDA/JAWS/VoiceOver)