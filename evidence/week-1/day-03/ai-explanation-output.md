# AI Explanation (Day 3)

## (1) What happens from keystroke to rendered list

The reactive flow in `src/app/features/employees/pages/employee-list/employee-list.ts` coordinates user input, filtering, network fetching, error handling, and template rendering through a single view-model stream `vm$`:

```typescript
38:   readonly search = new FormControl('', { nonNullable: true });
39:   private readonly statusFilter$ = new BehaviorSubject<EmployeeStatusFilter>('all');
40:   private readonly refresh$ = new Subject<void>();
41: 
42:   readonly vm$: Observable<LoadState<Employee[]>> = combineLatest([
43:     this.search.valueChanges.pipe(
44:       debounceTime(300),
45:       startWith(this.search.value),
46:       map((value) => value.trim()),
47:       distinctUntilChanged(),
48:     ),
49:     this.statusFilter$,
50:     this.refresh$.pipe(startWith(undefined)),
51:   ]).pipe(
52:     switchMap(([query, status]) =>
53:       this.service.getAll(query, status).pipe(
54:         map((data): LoadState<Employee[]> => ({ status: 'success', data })),
55:         startWith(loading),
56:         catchError(() => of(failed)),
57:       ),
58:     ),
59:   );
```

Here is the exact step-by-step breakdown:

1. **User Keystroke in Search Input:**
   The user types into the input bound via `[formControl]="search"` in `employee-list.html` (line 5):
   ```html
   <input id="search" type="search" [formControl]="search" placeholder="Name or email" />
   ```
   Each keystroke updates `this.search` (`FormControl`, line 38) and emits the updated string to `this.search.valueChanges` (line 43).

2. **`debounceTime(300)` (line 44):**
   RxJS pauses emission until 300 milliseconds have elapsed without any new keystrokes. Rapid typing pauses emissions until the user stops typing, avoiding an HTTP request on every keypress.

3. **`startWith(this.search.value)` (line 45):**
   Emits the initial value (`''`) immediately upon subscription so that the search stream has a value on component load without requiring user interaction.

4. **`map((value) => value.trim())` (line 46):**
   Strips leading and trailing whitespace from the search term.

5. **`distinctUntilChanged()` (line 47):**
   Compares the current trimmed query with the previously emitted query. If the string has not changed (e.g., the user pressed Space or typed and immediately backspaced), it suppresses the emission to prevent redundant network calls.

6. **`combineLatest([ ... ])` (lines 42–51):**
   Combines the three source streams:
   - Debounced search query stream (`search.valueChanges.pipe(...)`)
   - `this.statusFilter$` (`BehaviorSubject<EmployeeStatusFilter>('all')`, line 49)
   - `this.refresh$.pipe(startWith(undefined))` (line 50)
   Because all three streams emit an initial value at startup (`''`, `'all'`, and `undefined`), `combineLatest` emits an initial tuple `['', 'all', undefined]`. Whenever any of the three emits a new value later, `combineLatest` emits the latest combined tuple `[query, status, refresh]`.

7. **`switchMap(([query, status]) => ...)` (lines 52–58):**
   Takes the latest `query` and `status` values and calls `this.service.getAll(query, status)`. Crucially, `switchMap` unsubscribes from (and cancels) any active in-flight HTTP request if a new emission arrives from `combineLatest` before the previous request finishes.

8. **`startWith(loading)` (line 55):**
   Before the HTTP response returns, the inner pipe synchronously emits `{ status: 'loading' }` (`loading` defined on line 22). This informs the UI that data retrieval is in progress.

9. **`map((data): LoadState<Employee[]> => ({ status: 'success', data }))` (line 54):**
   When the HTTP response arrives successfully with `Employee[]`, it transforms the array into `{ status: 'success', data }`.

10. **`catchError(() => of(failed))` (line 56):**
    If the HTTP call fails (e.g. API is down), `catchError` catches the error locally on the inner stream and emits `{ status: 'error', message: 'Could not load employees. Is the API running?' }` (`failed` defined on lines 23–26).

11. **`async` Pipe in Template (`employee-list.html`, lines 18–34):**
    ```html
    @if (vm$ | async; as vm) {
    @if (vm.status === 'loading') {
    <p>Loading…</p>
    } @else if (vm.status === 'error') {
    <p role="alert">{{ vm.message }}</p>
    } @else {
    @if (vm.data.length === 0) {
    <p>No employees found.</p>
    } @else {
    <ul>
        @for (e of vm.data; track e.id) {
        <li>{{ e.name }} — {{ e.email }} ({{ e.status }})</li>
        }
    </ul>
    }
    }
    }
    ```
    The `async` pipe receives the emitted `LoadState` and triggers Angular Change Detection (`OnPush`). The `@if` block renders `<p>Loading…</p>` while loading, `<p role="alert">...</p>` on failure, `<p>No employees found.</p>` when empty, or the `<ul>` employee list when data is available.

---

## (2) What would break if `switchMap` were replaced by `mergeMap`

If line 52 used `mergeMap` instead of `switchMap`:

1. **Race Conditions & Stale Data Overwrites:**
   `mergeMap` maintains all inner observables concurrently without cancelling previous ones. If a user quickly types "A" then "Asha", two requests are initiated. If the first request (`q=A`) takes 600ms due to network latency, but the second request (`q=Asha`) finishes in 150ms:
   - Request 2 returns first, rendering employees matching "Asha".
   - Request 1 finishes later and emits, overwriting the UI with employees matching "A".
   - The user sees input box text "Asha", but the rendered list shows results for "A".

2. **Unnecessary Network Bandwidth & Server Load:**
   Old in-flight HTTP calls would not be aborted by the browser. Every single keystroke that passes debounce would continue consuming server resources and client bandwidth to completion.

3. **Erratic Loading State Emits:**
   Each inner stream starts with `startWith(loading)`. With concurrent streams finishing out of sequence, loading indicators could flash and disappear in an unpredictable order.

---

## (3) What would break if `catchError` were moved outside `switchMap`

If `catchError` were placed on the outer stream instead of inside the `switchMap` callback:

```typescript
// BROKEN PATTERN:
combineLatest([...]).pipe(
  switchMap(([query, status]) =>
    this.service.getAll(query, status).pipe(
      map((data): LoadState<Employee[]> => ({ status: 'success', data })),
      startWith(loading),
    ),
  ),
  catchError(() => of(failed)), // <--- OUTSIDE switchMap
);
```

1. **Permanent Death of the Outer Stream:**
   In RxJS, when an error notification reaches an observable pipeline, the stream terminates permanently and tears down all upstream subscriptions.
2. **Loss of Interactivity:**
   If the API is down or returns an HTTP error, the outer `catchError` will catch it and emit `failed` once. However, because the outer `vm$` stream has completed, the subscription to `combineLatest` is dead.
3. **No Recovery:**
   Any subsequent user keystrokes in the search input, selections in the status dropdown, or clicks on the "Reload" button (`this.refresh$.next()`) will be completely ignored. The application remains permanently frozen on the error message until the user manually reloads the browser window.
4. **Why Inner Placement Works:**
   Placing `catchError` on `this.service.getAll(...).pipe(...)` inside `switchMap` ensures that only that single inner observable completes with `of(failed)`. The outer `combineLatest` stream stays alive and ready to handle future user events.

---

## (4) Who unsubscribes from `vm$` and when

- **Who Subscribes:**
  Angular's `AsyncPipe` in `employee-list.html` (line 18: `@if (vm$ | async; as vm)`).
- **Who Unsubscribes:**
  The `AsyncPipe` instance managing the subscription.
- **When Unsubscription Happens:**
  1. When the `EmployeeList` component is destroyed (e.g., when the user navigates to another page / route), the template's view hierarchy is destroyed, triggering the `AsyncPipe`'s `ngOnDestroy` lifecycle method. Internally, `AsyncPipe` calls `this._subscription.unsubscribe()`.
  2. If the bound Observable reference were to change (not occurring here, as `vm$` is a `readonly` property).
- **Cleanup Guarantee:**
  Because `AsyncPipe` handles unsubscription automatically, there are no dangling subscriptions and no memory leaks, eliminating the need to manually implement `OnDestroy` or `takeUntilDestroyed()` in `employee-list.ts`.

---

## Things I am unsure about

1. **`mergemap-test.png` Screenshot:**
   `mergemap-test.png` is not currently present in `evidence/week-1/day-03/`. It needs to be captured manually in the browser while temporarily switching to `mergeMap`.
2. **Behavior of `q=` query param with empty string on json-server:**
   In `employee.service.ts` line 16, `if (search) params = params.set('q', search)` omits the `q` query parameter when `search` is an empty string, which returns all records. If the server expected an explicit `q=''`, the behavior would differ, though with json-server omitting `q` is standard.
