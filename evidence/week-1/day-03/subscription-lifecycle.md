# Subscription Lifecycle

## Who Subscribes to `vm$` and When
Angular's `AsyncPipe` subscribes to `vm$` when the template renders:
- In `src/app/features/employees/pages/employee-list/employee-list.html`, line 18 uses `@if (vm$ | async; as vm)`.
- When Angular instantiates and renders the component view, the `async` pipe executes `.subscribe()` on `vm$`. This activates the `combineLatest` observable and starts listening for emissions.

## Who Unsubscribes and When
Angular's `AsyncPipe` unsubscribes automatically when the component is destroyed:
- When the `EmployeeList` component is removed from the DOM (for example, navigating to /employees/new), Angular invokes `AsyncPipe.prototype.ngOnDestroy()`.
- The `async` pipe calls `.unsubscribe()` on the internal subscription.
- This tears down `combineLatest`, the `search.valueChanges` pipeline, and prevents memory leaks without any manual cleanup code in `employee-list.ts`.

## What `switchMap` Does to a Request Still in Flight
When a new search term, status filter change, or refresh event arrives from `combineLatest` while a previous HTTP request is still in flight:
- `switchMap` immediately unsubscribes from the previous inner Observable returned by `this.service.getAll(query, status)`.
- Because `app.config.ts` configures `provideHttpClient(withFetch())`, Angular uses the Fetch API rather than XMLHttpRequest. When `switchMap` unsubscribes from the inner observable, cancellation happens through an `AbortController`.
- The browser aborts the prior request (visible as `fetch` with status `(canceled)` in the DevTools Network tab, as verified in `switchmap-cancel.png`), discarding any late-arriving responses and preventing race conditions or UI state corruption.

## Manual Subscription Alternative
If I had to call `subscribe()` manually I would use `takeUntilDestroyed()`.
