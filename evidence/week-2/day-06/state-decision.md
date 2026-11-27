# Day 6: State decision for the employee feature

## Where each piece of state lives

| State | Location | Why |
|---|---|---|
| Search text, status filter | Feature store (signals) | Must survive list, edit, back. Both screens may need it |
| List data, loading, error | Feature store (`state` signal) | Derived from the filters; one source of truth; reloaded after create, edit and delete |
| Debounced search | Inside the store | Implementation detail, nothing else needs it |
| Delete in progress, delete error | Component signals | Only the list row UI cares; should die with the component |
| Form values and validation | Component reactive form (Day 4) | Short-lived, owned by one screen |
| Saving, loading and error flags on the form | Component signals | Same reason |
| Departments list | Component `toSignal` (form only) | Only the form uses it; could move to a store if another screen needs it |
| Logged-in user (Day 16) | Global (core) | Needed by every feature |

## Options I considered
1. Everything in the component: simplest, but filters reset on navigation and the form cannot trigger a list reload.
2. Feature store with signals (chosen): small, synchronous reads, no async pipe.
3. NgRx or another global store: rejected, too much boilerplate for one feature with a small amount of state.
4. Old BehaviorSubject service: rejected, signals do the same with less code and no subscriptions to manage.

## What stays RxJS and what became signals
- RxJS: debounce, cancelling in-flight requests (switchMap), HTTP, error handling inside the inner stream.
- Signals: the current values (search, status, state) and anything derived (count).
- Rule of thumb I use: events over time are streams; the current value is a signal.

## Trade-offs I accepted
- The store lives for the whole app session, so the list can show old data after coming back. Mitigation: Reload button, and create, edit and delete all call reload().
- toObservable runs its work when Angular next checks for changes, not instantly, so tests need TestBed.tick().
- Debouncing means the list lags the typing by 300 ms (by design).

## What I would change if the app grew
[FILL IN: 2 or 3 lines in your own words]