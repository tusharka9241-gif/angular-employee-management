Draft written with AI help. I have read each answer, understood it and can explain it without AI.

# Day 3 Notes

## Observable vs Promise: what is different?
An Observable is lazy and only starts when subscribed to, while a Promise executes immediately upon creation. Observables can emit multiple values over time and are cancellable, whereas Promises resolve or reject a single value once and cannot be cancelled natively. In `employee-list.ts`, `search.valueChanges` is an Observable stream that emits continuously on every keystroke, unlike a Promise which could only deliver one value.

## Subject vs BehaviorSubject?
A `Subject` holds no current value and only delivers events to subscribers after they join, missing earlier events. A `BehaviorSubject` requires an initial value, holds the latest value in memory, and gives that current value immediately to any new subscriber. In `employee-list.ts`, `statusFilter$` is a `BehaviorSubject('all')` so the stream has `'all'` ready at startup, while `refresh$` is a `Subject<void>()` because it only represents click trigger events.

## Why switchMap for search, not mergeMap?
`switchMap` cancels the previous in-flight inner request whenever a new value arrives, whereas `mergeMap` keeps every request running concurrently. If an older request responds slower than a newer one, `mergeMap` causes a race condition where obsolete results overwrite current search results. In `employee-list.ts`, `switchMap(([query, status]) => this.service.getAll(query, status))` ensures that typing a new search term aborts the pending HTTP call for the older query.

## Why does catchError go inside the inner request?
In RxJS, an unhandled error terminates the entire stream permanently, closing all subscriptions. Placing `catchError` inside the inner request catches HTTP errors locally and returns a fallback state without killing the outer pipeline. In `employee-list.ts`, `this.service.getAll(...).pipe(catchError(() => of(failed)))` emits the `failed` state if the server is offline while keeping `combineLatest` alive so future typing or clicking "Reload" still works.

## Who unsubscribes when you use the async pipe?
Angular's built-in `AsyncPipe` manages subscription cleanup automatically. When the host component view is destroyed, the `async` pipe calls `.unsubscribe()` on the active subscription, preventing memory leaks without manual code. In `employee-list.html`, `@if (vm$ | async; as vm)` lets Angular handle `vm$` lifecycle automatically without requiring `ngOnDestroy` in the component class.
