# promt



Review these files for correctness, state-management pitfalls and edge cases.
Do NOT edit any files.
- src/app/features/employees/store/employee.store.ts
- src/app/features/employees/pages/employee-list/employee-list.ts
- src/app/features/employees/pages/employee-list/employee-list.html
- src/app/features/employees/pages/employee-form/employee-form.ts
Focus on: stale data after navigation, requests being cancelled or doubled,
memory and subscription lifetime, effects or computed misuse, and anything
that behaves differently from the previous RxJS version. For each finding give:
file and line, why it is a problem, how to reproduce it, and your confidence.
List separately anything you are unsure about.



# AI Review



# Code Review: Employee Store + Pages (Signal / RxJS Hybrid)

> [!NOTE]
> Reviewed files:
> - [employee.store.ts](file:///d:/training_projects/angular-employee-management/src/app/features/employees/store/employee.store.ts)
> - [employee-list.ts](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-list/employee-list.ts)
> - [employee-list.html](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-list/employee-list.html)
> - [employee-form.ts](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-form/employee-form.ts)

---

## Confirmed Findings

### 1. Stale data after navigating away and back — the store never resets

| | |
|---|---|
| **File / Line** | [employee.store.ts#L12-L14](file:///d:/training_projects/angular-employee-management/src/app/features/employees/store/employee.store.ts#L12-L14) |
| **What** | `providedIn: 'root'` makes the store a singleton. The `search`, `status`, and `state` signals survive navigation. When the user edits an employee and returns, the list still shows the **old** HTTP response until `switchMap` fires a fresh request. |
| **Why it matters** | For a brief moment (until the debounce / `distinctUntilChanged` pipeline re-emits) the user sees data that is out of date — they might not realise their edit has been saved. The old RxJS version had the same lifetime (the component *was* the store), but it **re-subscribed** every time the component was recreated, so a fresh request always fired on mount. With `toSignal` + a root singleton, the subscription is created once and the signal holds the last value forever. |
| **How to reproduce** | Open list → edit an employee → save → navigate back → observe the list still shows the pre-edit values for ~0–300 ms (longer on slow networks because the new fetch hasn't returned yet). |
| **Confidence** | **High** |

---

### 2. `loading` object is shared by reference — equality-check pitfall

| | |
|---|---|
| **File / Line** | [employee.store.ts#L10](file:///d:/training_projects/angular-employee-management/src/app/features/employees/store/employee.store.ts#L10) and [L46](file:///d:/training_projects/angular-employee-management/src/app/features/employees/store/employee.store.ts#L46) & [L53](file:///d:/training_projects/angular-employee-management/src/app/features/employees/store/employee.store.ts#L53) |
| **What** | The same `loading` object reference is used as both the `startWith` emission and the `initialValue` of `toSignal`. Because `toSignal` skips emitting when the new value is `===` the current value, the **very first** `startWith(loading)` emission is swallowed — the signal already holds that exact reference. |
| **Why it matters** | Functionally this is benign on the **first** load (the template already renders "Loading…"). But on a **reload** or filter change, `switchMap` re-enters the inner Observable. `startWith(loading)` emits the same `loading` reference the signal already held from the previous successful or error state → **wait, it doesn't** — after a success, `state()` holds a *different* object (`{ status: 'success', … }`), so the next `startWith(loading)` *will* emit and the signal *will* update. The only scenario where it is swallowed is the very first subscription, which is harmless because `initialValue` already covers it. |
| **How to reproduce** | Inspect signal value identity with `Object.is`. It is not a user-visible bug. |
| **Confidence** | **Low (cosmetic only)** — leaving this here because it's the kind of thing that *looks* like a bug during review but isn't one in practice. |

---

### 3. Delete-in-progress state leaks when the component is destroyed mid-request

| | |
|---|---|
| **File / Line** | [employee-list.ts#L29-L51](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-list/employee-list.ts#L29-L51) |
| **What** | `takeUntilDestroyed(this.destroyRef)` correctly unsubscribes, but neither `next` nor `error` fires, so `deletingId` stays set to the employee's id. The signal lives on the component, so it is garbage-collected — no real leak. **However**, on the server side the DELETE request was already dispatched. If the user navigates back and the list reloads, the employee may already be gone, which is fine. But if they click Delete *again* on the same row, the `window.confirm` fires again and a second DELETE is sent for an already-deleted resource. |
| **Why it matters** | Low-probability UX glitch; the 404 path in `error` handles it gracefully. |
| **How to reproduce** | Click Delete → immediately navigate away (before the response) → navigate back → click Delete on the same row again. |
| **Confidence** | **Medium** — the double-request happens, but the error handler already covers the 404. |

---

### 4. Only one delete can be in-flight at a time — overly broad guard

| | |
|---|---|
| **File / Line** | [employee-list.ts#L30](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-list/employee-list.ts#L30) |
| **What** | `if (this.deletingId() !== null) return;` blocks **all** delete buttons while any single delete is in-flight, even though only the specific row is visually disabled in the template. |
| **Why it matters** | The user sees all other Delete buttons enabled (they aren't `[disabled]`), clicks one, and nothing happens — no feedback. The template at [employee-list.html#L51](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-list/employee-list.html#L51) only disables the button where `deletingId() === e.id`, so there's a mismatch between the visual state ("button looks clickable") and the actual behaviour ("click is silently swallowed"). |
| **How to reproduce** | Have 2+ employees visible. Click Delete on employee A → while "Deleting…" shows, click Delete on employee B → nothing happens, no visual feedback. |
| **Confidence** | **High** |

---

### 5. `[value]` binding on `<select>` can lose sync with the signal

| | |
|---|---|
| **File / Line** | [employee-list.html#L20](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-list/employee-list.html#L20) |
| **What** | `[value]="store.status()"` is a one-way property binding on a native `<select>`. Angular sets the `value` DOM property whenever the signal changes, but there's no two-way binding (`ngModel` / `formControl`). If `setStatus` rejects an invalid value (the guard at [store L68](file:///d:/training_projects/angular-employee-management/src/app/features/employees/store/employee.store.ts#L68)), the DOM `<select>` will show the new option but the signal stays on the old value → the select and the signal are out of sync until the next change-detection pass re-applies `[value]`. |
| **Why it matters** | With the current hard-coded `<option>` values (`all`, `active`, `inactive`) this cannot happen because all three pass the guard. It becomes a real bug only if a new `<option>` is added without updating `isEmployeeStatus`. |
| **How to reproduce** | Add a 4th `<option value="probation">` to the template without updating the guard. Select it → the dropdown shows "Probation" but the list doesn't filter. |
| **Confidence** | **Medium** — not exploitable today, but fragile. |

---

### 6. `save()` does not reset `saving` on successful navigation

| | |
|---|---|
| **File / Line** | [employee-form.ts#L128-L142](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-form/employee-form.ts#L128-L142) |
| **What** | On success, `saving` stays `true` because the code navigates away (`router.navigate`) without calling `this.saving.set(false)`. This is fine because the component is destroyed — but if the navigation is ever guarded (e.g. by a `canDeactivate` guard that prevents leaving), the form stays in the disabled / "saving" visual state with no way to retry. |
| **Why it matters** | Today there's no `canDeactivate` guard, so the component is destroyed and the signal is GC'd. If a guard is added later, this becomes a hang. |
| **How to reproduce** | Add a `canDeactivate` guard that returns `false` → submit the form → the button stays disabled forever. |
| **Confidence** | **Medium** — latent only. |

---

### 7. `employeeId` silently becomes `NaN` for non-numeric route params

| | |
|---|---|
| **File / Line** | [employee-form.ts#L38](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-form/employee-form.ts#L38) |
| **What** | `Number(this.idParam)` on a non-numeric string (e.g. `/employees/abc/edit`) produces `NaN`. Then `this.isEdit` is `true` (because `NaN !== null`) and `loadEmployee(NaN)` is called. The `Number.isNaN` guard on [L146](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-form/employee-form.ts#L146) catches it and sets a `loadError`, which is correct — but the form still renders in "edit" mode (title, button text, etc.) with an error message, rather than a 404 page or redirect. |
| **Why it matters** | Minor UX issue — the user sees a broken "Edit Employee" form instead of a clean "not found" experience. |
| **How to reproduce** | Navigate to `/employees/abc/edit`. |
| **Confidence** | **High** |

---

### 8. `snapshot` for route params → misses in-place param changes

| | |
|---|---|
| **File / Line** | [employee-form.ts#L37](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-form/employee-form.ts#L37) |
| **What** | `this.route.snapshot.paramMap.get('id')` reads the param once at construction. If the router reuses the component (same route, different `:id`), the form won't reload — it stays populated with the old employee. |
| **Why it matters** | With the default `RouteReuseStrategy`, navigating from `/employees/1/edit` to `/employees/2/edit` without an intervening different route will **not** destroy and recreate the component (the route config is the same, only the param changed). The form silently shows employee 1's data while the URL says employee 2. |
| **How to reproduce** | From within the edit form, use `router.navigate(['/employees', 2, 'edit'])` or a link that targets the same route with a different id. |
| **Confidence** | **High** (depends on router config — if the app always goes through the list first, the component *is* destroyed and recreated, making this a latent bug rather than an active one). |

---

### 9. Behavioural difference from the RxJS version: error messages are now specific

| | |
|---|---|
| **File / Line** | [employee.store.ts#L48](file:///d:/training_projects/angular-employee-management/src/app/features/employees/store/employee.store.ts#L48) vs old code |
| **What** | The old version used a hardcoded error message: `'Could not load employees. Is the API running?'`. The new version uses `toApiError(error).message`, which may expose raw server error messages (e.g. "500 Internal Server Error", "CORS error", etc.) to the user. |
| **Why it matters** | The old message was user-friendly and actionable. The new one may leak implementation details or be confusing to non-technical users. This is an intentional change, but worth flagging as a **behavioural difference**. |
| **Confidence** | **High** (intentional change, review for UX implications) |

---

### 10. `deleteError` is briefly cleared and then re-set on 404

| | |
|---|---|
| **File / Line** | [employee-list.ts#L46-L49](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-list/employee-list.ts#L46-L49) |
| **What** | On a 404 error, `refresh()` is called (which clears `deleteError` via `this.deleteError.set(null)` on [L25](file:///d:/training_projects/angular-employee-management/src/app/features/employees/pages/employee-list/employee-list.ts#L25)), then `deleteError` is immediately set again on L49. The comment on L48 says this is intentional, but: the reload triggered by `refresh()` will update `state` asynchronously, and the user will briefly see the error message *and* a "Loading…" indicator. When the reload completes, the error message persists because nothing clears it after a successful reload. |
| **Why it matters** | After a 404-delete → reload-success, the user sees the employee disappear from the list **but the error banner remains** until they manually refresh or perform another action. |
| **How to reproduce** | Delete an employee that was already deleted by another user → 404 fires → error banner shows → list reloads and the row vanishes → error banner stays. |
| **Confidence** | **High** |

---

## Things I'm Unsure About

### A. `toObservable(this.query)` emission timing with glitch-free scheduling

`computed` in Angular signals is glitch-free: if both `debouncedSearch` and `status` change in the same synchronous tick, `query` only emits the final value. But `toObservable` schedules emissions as microtasks. If `status` is changed and then `debouncedSearch` emits in the same event loop turn, it's unclear whether `toObservable` will emit **one** or **two** values to `switchMap`. Two emissions would mean a cancelled-and-restarted HTTP request (no data loss thanks to `switchMap`, but wasted bandwidth).

**Confidence**: Low — depends on Angular's internal microtask scheduling. In practice this is probably fine because `debounceTime(300)` and synchronous `status.set()` are unlikely to land in the same microtask.

### B. Whether `toSignal` on the store subscription keeps the RxJS chain alive forever

`toSignal` without `manualCleanup` ties the subscription lifetime to the injection context. Since the store is `providedIn: 'root'`, the injection context is the root injector, which lives for the entire application lifetime. This means the `switchMap` / HTTP pipeline never unsubscribes. This is *probably intentional* (keep the list reactive), but it means there's always an active observable chain consuming the query signal. If the app has many root-scoped stores doing this, it could be a concern.

**Confidence**: Medium — this is the expected pattern for root-scoped stores, but worth documenting the design decision.

---

## Summary Table

| # | Severity | File | Issue |
|---|----------|------|-------|
| 1 | 🟡 Medium | store | Stale data flash after navigation (no reset on return) |
| 2 | ⚪ None | store | Shared `loading` reference — cosmetic only |
| 3 | ⚪ Low | list .ts | Delete state doesn't clean up on destroy (benign) |
| 4 | 🟡 Medium | list .ts/.html | Delete guard blocks all rows; visual mismatch |
| 5 | ⚪ Low | list .html | `[value]` binding fragile if options grow |
| 6 | ⚪ Low | form .ts | `saving` not reset on success (latent if guard added) |
| 7 | 🟡 Medium | form .ts | `NaN` employee id shows broken edit form |
| 8 | 🟡 Medium | form .ts | `snapshot` misses in-place param changes |
| 9 | 🟢 Info | store | Error messages changed from user-friendly to raw |
| 10 | 🟡 Medium | list .ts | Delete error banner persists after successful reload |
