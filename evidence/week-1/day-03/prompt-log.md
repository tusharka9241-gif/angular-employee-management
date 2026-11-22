# Day 3 Prompt Log

## Prompt
Read src/app/features/employees/pages/employee-list/employee-list.ts and explain, step by step: (1) what happens from keystroke to rendered list, (2) what would break if switchMap were replaced by mergeMap, (3) what would break if catchError were moved outside switchMap, (4) who unsubscribes from vm$ and when. Do not edit any files. List anything you are unsure about.

## AI recommendation
The AI provided a comprehensive step-by-step breakdown of `employee-list.ts`:
- **Stream pipeline:** Traced the sequence from input keystroke (`search.valueChanges`), `debounceTime(300)`, `startWith('')`, `map(trim)`, and `distinctUntilChanged()`, into `combineLatest` alongside `statusFilter$` (`BehaviorSubject`) and `refresh$` (`Subject`).
- **Inner request handling:** Explained how `switchMap` delegates to `this.service.getAll(query, status)` while cancelling prior in-flight requests, emits `startWith(loading)`, and catches errors locally with `catchError(() => of(failed))` before passing to the `async` pipe in the template.
- **`switchMap` vs `mergeMap`:** Highlighted that `mergeMap` does not cancel pending requests, causing race conditions, out-of-order data display, and excess server load.
- **`catchError` placement:** Showed that placing `catchError` outside `switchMap` terminates the outer stream permanently on any HTTP failure, breaking search, filtering, and reload capabilities. Inner placement keeps the parent stream alive.
- **Unsubscription:** Identified Angular's `AsyncPipe` as both subscriber and unsubscriber (calling `unsubscribe()` on component destroy).

## My decision

Accepted the explanation of the stream, `switchMap` vs `mergeMap`, the
`catchError` placement and the `async` pipe cleanup, after checking them
against employee-list.ts and employee-list.html.

Corrected: the agent's report said `switchMap` cancels requests via
XMLHttpRequest.abort(). The project uses provideHttpClient(withFetch()), so
requests use the Fetch API and cancel through AbortController. I made sure
subscription-lifecycle.md says this.

Still to test myself: see the Verification checklist.

## Files changed
Files relevant to Day 3 functionality:
- `src/app/features/employees/services/employee.service.ts`: Implemented `getAll(search, status)` method using `HttpClient` with query parameters.
- `src/app/features/employees/pages/employee-list/employee-list.ts`: Component managing reactive state (`search`, `statusFilter$`, `refresh$`, and composite `vm$`).
- `src/app/features/employees/pages/employee-list/employee-list.html`: Reactive template consuming `vm$` via `async` pipe with loading, error, and list states.
- `src/app/features/employees/services/employee.service.spec.ts`: Unit test file verifying `EmployeeService` creation and HTTP testing setup.
- `src/app/features/employees/pages/employee-list/employee-list.spec.ts`: Unit test file testing `EmployeeList` component instantiation.
- `src/environments/environment.ts`: Environment configuration providing `apiUrl: 'http://localhost:3000'`.
- `src/environments/environment.development.ts`: Development environment configuration providing `apiUrl: 'http://localhost:3000'`.
- `db.json`: Mock database file containing employee records for json-server.
- `package.json`: Project manifest specifying Angular dependencies, json-server script, and test dependencies.
- `package-lock.json`: Lockfile updated with json-server and related dependencies.
- `src/app/features/employees/models/employee.ts`: Employee interfaces, utility DTO types, and filter type definitions.

Line numbers checked: matches exactly (lines 38–59 in employee-list.ts, line 18 in employee-list.html).

Commit hash: [FILL IN]

## Verification
Real verification command results:
- `npx tsc --noEmit -p tsconfig.app.json`: Passed (0 errors, exit code 0).
- `ng test --watch=false`: Passed (9 test files passed, 20 tests passed, 0 failures, exit code 0).
- `ng build`: Passed (Initial total: 239.20 kB, application bundle generated with exit code 0).

Checklist:
- [ ] mergeMap test done in the browser (mergemap-test.png), then reverted to switchMap
- [ ] one request for fast typing (debounce-network.png)
- [ ] cancelled request seen (switchmap-cancel.png)
- [ ] error state and recovery (error-state.png, recovered.png)

## Prompt 2
Create my complete Day 3 evidence files, with answers written out.
Create or edit files ONLY inside evidence/week-1/day-03/. Do NOT modify any
source code. Do NOT run git commands. Do NOT delete anything.
Base every statement on the actual code. Do NOT invent test results, commit
hashes, screenshots or things I did in the browser. Use [FILL IN] only for
the items listed under "LEAVE FOR ME" below.

STEP 1: Read (read-only)
Read these files and use them as the only source of truth:
- src/app/features/employees/pages/employee-list/employee-list.ts
- src/app/features/employees/pages/employee-list/employee-list.html
- src/app/features/employees/services/employee.service.ts
- src/app/features/employees/models/employee.ts
Check and report: does employee-list.ts use switchMap (not mergeMap), and is
catchError inside the switchMap callback?
List which screenshots exist in evidence/week-1/day-03/.

STEP 2: Run these three commands and record the real output. Change nothing.
  npx tsc --noEmit -p tsconfig.app.json
  ng test --watch=false
  ng build
Report pass or fail and the test counts. If any fails, write the exact error
in your report and do not hide it.

STEP 3: Create these files

1) ai-explanation-output.md
   Title "AI Explanation (Day 3)". Answer these four questions about
   employee-list.ts, step by step, quoting the real lines of code:
   (1) what happens from keystroke to rendered list
       (debounceTime, startWith, map/trim, distinctUntilChanged,
       combineLatest, switchMap, startWith(loading), catchError, async pipe)
   (2) what would break if switchMap were replaced by mergeMap
   (3) what would break if catchError were moved outside switchMap
   (4) who unsubscribes from vm$ and when
   End with a section "Things I am unsure about".

2) prompt-log.md
   - "## Prompt": the exact prompt text:
     Read src/app/features/employees/pages/employee-list/employee-list.ts and
     explain, step by step: (1) what happens from keystroke to rendered list,
     (2) what would break if switchMap were replaced by mergeMap, (3) what
     would break if catchError were moved outside switchMap, (4) who
     unsubscribes from vm$ and when. Do not edit any files. List anything you
     are unsure about.
   - "## AI recommendation": short summary of ai-explanation-output.md
   - "## My decision": accepted the explanation of the stream and the async
     pipe cleanup. Items I still must test myself are marked in
     "Verification". Do not claim I rejected or changed anything.
   - "## Files changed": from the real repo state. Open the files and list
     only what actually exists for Day 3 (service, list component, template,
     specs, environment files, db.json, package.json, employee.ts).
   - "## Verification": the real results from Step 2 (tsc, ng test, ng
     build), each with pass/fail and counts. Then add these unticked boxes
     for me:
       - [ ] mergeMap test done in the browser (mergemap-test.png), then
             reverted to switchMap
       - [ ] one request for fast typing (debounce-network.png)
       - [ ] cancelled request seen (switchmap-cancel.png)
       - [ ] error state and recovery (error-state.png, recovered.png)
   - "## Prompt 2": this prompt (the one you are reading now), exact text,
     with a note: "Documentation task; I reviewed the generated files."

3) notes.md titled "Day 3 Notes". Write 2-4 plain-English lines for each:
   - Observable vs Promise: what is different?
   - Subject vs BehaviorSubject?
   - Why switchMap for search, not mergeMap?
   - Why does catchError go inside the inner request?
   - Who unsubscribes when you use the async pipe?
   Use simple wording and one small example from my code in each answer.
   Start the file with: "Draft written with AI help. I have read each answer,
   understood it and can explain it without AI."

4) subscription-lifecycle.md
   Who subscribes to vm$ and when (async pipe in the template), who
   unsubscribes and when (async pipe, on component destroy), what switchMap
   does to a request still in flight, and one sentence: if I had to call
   subscribe() manually I would use takeUntilDestroyed().

LEAVE FOR ME (do not fill these in):
- All screenshots and the mergeMap browser test result
- The line "I have read each answer..." must stay as written, but do not
  claim that I did anything I have not told you
- Commit hash

STEP 4: Final report
List every file created, the Step 1 check results, the tsc/test/build
results, missing screenshots, and anything you were unsure about.

Documentation task; I reviewed the generated files.
