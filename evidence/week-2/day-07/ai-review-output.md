# Promt


Review these files for correctness, security pitfalls, edge cases and
accessibility. Do NOT edit any files.
- src/app/app.routes.ts
- src/app/features/employees/employees.routes.ts
- src/app/features/departments/departments.routes.ts
- src/app/core/services/auth.service.ts
- src/app/core/guards/auth.guard.ts
- src/app/core/guards/admin.guard.ts
- src/app/core/guards/unsaved-changes.guard.ts
- src/app/features/employees/resolvers/employee.resolver.ts
- src/app/features/auth/pages/login/login.ts
- src/app/layouts/header/header.ts
- src/app/features/employees/pages/employee-form/employee-form.ts
Focus on: ways to bypass a guard, redirect loops, handling of returnUrl,
route ordering, resolver failures, double fetching, unsaved-changes edge
cases, and what these guards can and cannot protect. For each finding give:
file and line, why it is a problem, how to reproduce it, and your confidence.
List separately anything you are unsure about.



# AI Ans



Findings
1. signOut() clears auth state before unsavedChangesGuard confirms leaving
File & line: header.ts (with header.html and unsaved-changes.guard.ts)
Why it is a problem: signOut() calls this.auth.signOut() (clearing currentRole and removing 'mock-role' from sessionStorage) before this.router.navigateByUrl('/login'). When the user is on a dirty EmployeeForm, unsavedChangesGuard intercepts the navigation. If the user clicks Cancel, they stay on /employees/new or /employees/:id/edit while already signed out (auth.isLoggedIn() is false, header <nav> disappears and switches to "Sign in", yet the admin form remains active and can still submit mutations).
How to reproduce: Sign in as admin, open /employees/new, type into the Name field, click Sign out in the header, and click Cancel in the confirmation dialog.
Confidence: High.
2. Stale ActivatedRoute.snapshot when EmployeeForm is reused across :id/edit routes
File & line: employee-form.ts and employee-form.ts (route at employees.routes.ts)
Why it is a problem: EmployeeForm reads this.route.snapshot.data['employee'] and patches this.form only once during field initialization and constructor(). Under Angular's default RouteReuseStrategy, navigating directly between two URLs sharing the same :id/edit route config (e.g. /employees/1/edit → /employees/2/edit) reuses the component instance without re-running initializers or the constructor. employeeResolver fetches employee 2, but the form continues displaying and submitting update(1, dto) for employee 1 (and preserves any prior dirty/saved state).
How to reproduce: Sign in as admin, visit /employees/1/edit, trigger an in-app navigation to /employees/2/edit (e.g. via browser Back/Forward between two visited edit URLs or programmatic router navigation), and observe the form still shows employee 1's data and submits against ID 1.
Confidence: High.
3. authMatchGuard drops query parameters, fragments, and encoded slashes in returnUrl
File & line: auth.guard.ts
Why it is a problem: CanMatchFn only receives matched UrlSegment[], not RouterStateSnapshot.url (unlike adminGuard at admin.guard.ts). Building returnUrl via '/' + segments.map((segment) => segment.path).join('/') silently discards query parameters, fragments, and matrix parameters, and turns any decoded %2F in a segment into an extra path separator.
How to reproduce: While signed out, navigate to /employees/1?tab=info#notes. Observe the redirect URL has returnUrl=%2Femployees%2F1; after signing in, ?tab=info#notes is lost.
Confidence: High.
4. returnUrl validation gaps and unhandled URIError / router parse failures in Login.signIn()
File & line: login.ts and login.ts
Why it is a problem:
isSafeReturnUrl('/%') and invalid auxiliary-outlet syntax like '/a(b:c)' match /^\/(?![/\\])/. Calling this.router.navigateByUrl(returnUrl) without error handling throws/rejects (URIError: URI malformed in DefaultUrlSerializer), leaving the user signed in and stuck on /login.
!url.startsWith('/login') is case-sensitive ('/Login' passes and hits /not-found) and would falsely block hypothetical prefix-sharing routes like /login-help.
/^\/(?![/\\])/ allows ASCII whitespace/control characters after / (e.g. /\t/evil.example). Angular's navigateByUrl stays within the Angular router, so it is not currently an open redirect, but isSafeReturnUrl is exported as a reusable safety predicate and would not reject whitespace-bypass payloads if passed to browser URL APIs.
How to reproduce: Open /login?returnUrl=%2F%25 (decodes to /%) and click Continue as admin. isSafeReturnUrl('/%') returns true and navigateByUrl fails instead of redirecting to /employees.
Confidence: High.
5. Eager background GET /employees on form load, plus duplicate-create / stuck-button risk on save()
File & line: employee-form.ts, employee-form.ts, and employee.store.ts
Why it is a problem:
Double / unnecessary fetching: EmployeeForm injects the root singleton EmployeeStore. Instantiating EmployeeStore immediately triggers this.service.getAll() via toSignal(toObservable(this.query)...). Deep-linking to /employees/new or /employees/:id/edit fetches the full employee list in the background before it is needed, and this.store.reload() on save triggers a second GET /employees.
Duplicate creation on failed redirect: On next:, this.saved = true and this.store.reload() run before navigation completes. If navigate(['/employees']) returns false, this.saved resets to false even though the backend already created the employee—so clicking Save again on /employees/new (this.employee === null) submits a second POST /employees.
Unhandled navigation rejection: void this.router.navigate(...).then(...) has no .catch(); if navigation rejects, saving() remains true permanently (Save stays disabled) and this.saved remains true.
How to reproduce: Hard-refresh /employees/new with the Network tab open: GET /employees fires immediately alongside GET /departments, then fires again upon saving.
Confidence: High.
6. Unsaved-changes guard edge cases (in-flight save, reverted edits, tab close/reload)
File & line: unsaved-changes.guard.ts and employee-form.ts (with employee-form.html)
Why it is a problem:
Leaving while saving() is true: The Cancel link and header links remain active while POST/PUT is in flight (this.saved is still false). Confirming the guard prompt destroys EmployeeForm and unsubscribes (takeUntilDestroyed), aborting the client handler after the server may already have processed the request and skipping this.store.reload().
Reverted edits: hasUnsavedChanges() only checks this.form.dirty && !this.saved. Typing into a field and reverting it to its original value leaves form.dirty === true and still prompts.
No beforeunload listener: As noted in the comment, tab close, reload, and external URLs bypass CanDeactivateFn without warning.
How to reproduce: On /employees/new, type a name, throttle the network, click Save, then immediately click Cancel and confirm; or edit Name, clear it back to empty, and click Cancel.
Confidence: High.
7. Failed GET /departments leaves form with invisible selection or unrecoverable required field
File & line: employee-form.ts (with employee-form.html)
Why it is a problem: If departmentService.getAll() fails, catchError sets departmentsError.set(true) and falls back to []. On /employees/:id/edit, patchValue(this.employee) still sets form.controls.departmentId to the existing numeric ID, which has no matching <option> in the empty <select>—so the UI appears unselected ("Select department") while the control silently holds the old ID and remains submittable.
How to reproduce: Allow GET /employees/1 to succeed on /employees/1/edit while failing GET /departments: the error banner shows and the Department dropdown displays "Select department" despite departmentId having a valid numeric value.
Confidence: High.
8. Security model: what these guards can and cannot protect
File & line: auth.service.ts, auth.guard.ts, admin.guard.ts, app.routes.ts, employees.routes.ts
What they CAN protect:
authMatchGuard (canMatch) blocks unauthenticated users from matching /employees or /departments and prevents downloading those lazy loadChildren bundles prior to login.
adminGuard (canActivate) blocks an unprivileged viewer UI session from activating /employees/new or /employees/:id/edit or triggering employeeResolver on :id/edit.
What they CANNOT protect:
Client-side bypass & API access: AuthService stores 'admin' | 'viewer' in plain sessionStorage (mock-role) with no password or server token, and app.config.ts sends no auth credentials with HTTP requests. Anyone can bypass all guards via DevTools (sessionStorage.setItem('mock-role', 'admin') + reload) or hit the backend endpoints directly with curl/fetch.
Already-loaded bundles & in-memory state after signOut(): Signing out does not unload cached lazy JS chunks from memory, nor does it clear EmployeeStore's cached employees signal (providedIn: 'root').
Cross-tab sessions: sessionStorage is per-tab, so opening any route in a new tab (Ctrl+click / "Open link in new tab") loses the session and redirects to /login.
How to reproduce: On /login, run sessionStorage.setItem('mock-role', 'admin') in DevTools Console and navigate to /employees/new; both authMatchGuard and adminGuard pass.
Confidence: High.
9. employeeResolver id parsing edge cases and non-404 status handling
File & line: employee.resolver.ts
Why it is a problem:
Number(route.paramMap.get('id')) + !Number.isInteger(id) accepts non-canonical inputs such as '0x1', '1e2', '+1', or integers exceeding Number.MAX_SAFE_INTEGER, forwarding them to GET /employees/:id instead of rejecting them as invalid IDs.
catchError maps every non-404 status (including 401 or 403 once real backend auth exists) to /unavailable ("Check that the API is running and try again") instead of /login or /forbidden.
How to reproduce: Navigate to /employees/0x1 or /employees/1e2 while signed in; Number('0x1') resolves to 1 and fetches /employees/1. Return HTTP 401/403 from GET /employees/1; the resolver redirects to /unavailable.
Confidence: High.
10. Accessibility: conditionally mounted role="status" live region
File & line: header.ts (and header.html)
Why it is a problem: <span role="status">Loading…</span> is added and removed dynamically via @if (navigating()). Screen readers frequently miss announcements when a live-region element itself is mounted/unmounted rather than already present in the DOM with changing text content. On guard/resolver redirects (NavigationCancel followed by a new NavigationStart), navigating() also toggles true → false → true → false.
How to reproduce: With a screen reader active and network throttled, trigger a resolver navigation such as /employees/1; the transiently mounted role="status" node may not be announced.
Confidence: High.
11. Accessibility: no focus management on route transitions or invalid form submission
File & line: app.routes.ts, login.ts, header.ts, employee-form.ts
Why it is a problem:
Routes configure title, but no focus management or persistent route-change announcement moves focus to the destination <main>/<h1> after navigation (including redirects and Login.signIn()/Header.signOut(), where the triggering button is destroyed and focus falls back to <body>).
In EmployeeForm.save(), an invalid submission calls this.form.markAllAsTouched() and returns without moving focus to the first invalid control or an error summary, leaving keyboard/screen-reader users on the Save button with no announcement of validation failure.
How to reproduce: Tab to Continue as admin on /login and press Enter (focus drops to <body>), or tab to Save on an empty /employees/new form and press Enter (focus stays on Save).
Confidence: High.
12. Accessibility / UX: blocking native window.confirm in unsavedChangesGuard
File & line: unsaved-changes.guard.ts
Why it is a problem: window.confirm(...) blocks the main thread and cannot provide styled, application-consistent modal semantics or controlled focus restoration back to the triggering link/button if cancelled.
How to reproduce: Modify any field on /employees/new and click Cancel or a header navigation link.
Confidence: Medium-High (native confirm is usable by assistive tech, so this is a lower-severity trade-off).
Verified Clean Checks
Route ordering: Clean in both app.routes.ts ('' with pathMatch: 'full' first; static routes before '**') and employees.routes.ts ('new' is placed before ':id', and ':id' only matches single segments so ':id/edit' is reachable).
Redirect loops: None found. All redirect targets (/login, /forbidden, /not-found, /unavailable) are unguarded, authMatchGuard returns a UrlTree rather than false, and isSafeReturnUrl blocks /login*.
Unsure / Not Verified
Uninspected feature templates and styles: I did not read employee-list.html, employee-detail.html, department-list.ts/department-list.html, or component .scss files, so I cannot confirm whether in-app links navigate directly between :id/edit routes, how focus indicators/contrast are styled, or whether departments has additional accessibility issues.
canActivate vs. loadComponent download timing: I verified that canActivate runs before component activation in @angular/router v21.2.0 and noted the comment in auth.guard.ts, but did not trace the exact loadComponent fetch call site in the compiled router bundle to confirm whether EmployeeForm's chunk is downloaded before adminGuard rejects a viewer.
Screen-reader behavior across specific AT/browser pairs: The @if (navigating()) live-region issue in header.html was identified by inspection, not tested live with NVDA, JAWS, or VoiceOver.
Sibling component outside the requested list: By brief inspection while checking double-fetching, employee-detail.ts also reads ActivatedRoute.snapshot.data['employee'] once at construction and may share the same route-reuse staleness as Finding 2 if navigating directly from /employees/1 to /employees/2.