# Day 4 Form Review

| # | AI finding | Valid? | Decision | Why | How I checked |
|---|---|---|---|---|---|
| 1.1 | strictEmail accepts user@example.123 and user@..com | Valid | Fixed (letters-only ending, labelled domain) | The comment promised a 2+ letter ending but the regex did not enforce it | [FILL IN: what I saw in the browser] |
| 1.2 | " a" passes minLength(2) then is saved as "a" | Valid | Fixed (trimmedMinLength) | minLength counts the padded value | [FILL IN: what I saw in the browser] |
| 1.3 | Trailing space on a pasted email rejected | Valid | Fixed (validator tests the trimmed value) | Same change as 1.1 | [FILL IN: what I saw in the browser] |
| 2.1 | NaN salary gives a misleading rule error | Valid, low impact | Deferred | A number input gives null, not NaN, so it is not reachable from the UI | [FILL IN: what I saw in the browser] |
| 2.2 | String ids bypass the salary rule | Invalid for this app | Rejected | ngValue with numbers and a number input always give numbers | [FILL IN: what I saw in the browser] |
| 3.1 | aria-describedby points to missing elements | Valid | Fixed (bound only while the error exists) | Broken reference when no error shows | [FILL IN: what I saw in the browser] |
| 3.2 | Required fields not announced | Valid | Fixed (aria-required) | Screen readers could not tell fields were mandatory | [FILL IN: what I saw in the browser] |
| 3.3 | role="alert" on every field error | Judgment call | Rejected | Noisy; with 3.1 fixed the error is read when the field is focused | [FILL IN: what I saw in the browser] |
| 3.4 | Loading text not announced | Valid | Fixed (role="status") | One attribute | [FILL IN: what I saw in the browser] |
| 4.1 | Department change in edit mode shows no salary error until salary is touched | Valid | Fixed (salaryRuleMessage checks department too) | Delayed feedback; Save already showed it | [FILL IN: what I saw in the browser] |
| 4.2 | No guard against double submit | Valid as defensive | Fixed (early return when saving) | Browsers usually block it, the guard is cheap | [FILL IN: what I saw in the browser] |
| 4.3 | saving stays true if navigation is cancelled | Valid, not reachable yet | Deferred to Day 7 | No route guard exists yet | [FILL IN: what I saw in the browser] |
| 4.4 | No focus move to first invalid field | Valid enhancement | Deferred to Day 10 accessibility pass | Not a bug | [FILL IN: what I saw in the browser] |
| 4.5 | Bad route ids (abc, -1) | Mostly intentional | Rejected | abc shows "Invalid employee id.", -1 gets a 404 and shows the load error | [FILL IN: what I saw in the browser] |
| 4.6 | Department load failure is silent | Valid | Fixed (departmentsError message) | Empty dropdown with no explanation | [FILL IN: what I saw in the browser] |
| U1 | inactiveReason omitted on update | Assumption | Documented | Fine for json-server PUT; confirm for a real backend | [FILL IN: what I saw in the browser] |
| U2 | Email strictness business rule | Question | Documented | Ask the team lead if it matters | [FILL IN: what I saw in the browser] |
| U3 | Zoneless change detection hides the reason field | Invalid unless tested | [FILL IN: tested in browser, yes/no] | app.config.ts has no zoneless provider | [FILL IN: what I saw in the browser] |

## Missed by the AI
Salary has no maximum limit and allows decimals (only `Validators.min(1)` exists).

## Line numbers
The line numbers quoted in the initial AI review matched the files **before** the fixes were applied. With new functions (`trimmedMinLength`), properties (`departmentsError`), and HTML attributes added, the line numbers in the current files have shifted.

## Fix summary
- a) `text.validators.ts`: **Passed** (exports `trimmedMinLength` at lines 12–19; `strictEmail` tests trimmed value and requires letters-only ending at lines 22, 28).
- b) `employee-form.ts`: **Not passed** (still uses built-in `Validators.minLength(2)` on line 59 rather than `trimmedMinLength(2)`).
- c) `employee-form.ts`: **Passed** (`departmentsError` signal declared at line 42 and set to `true` inside `catchError` at line 47).
- d) `employee-form.ts`: **Passed** (`salaryRuleMessage()` checks `departmentId.touched || departmentId.dirty` at lines 95–97).
- e) `employee-form.ts`: **Passed** (`save()` begins with `if (this.saving()) return;` at line 102).
- f) `employee-form.html`: **Passed** (`aria-required="true"` present on all required fields; `[attr.aria-describedby]` conditionally bound so it only points to active error elements).
- g) `employee-form.html`: **Passed** (`<p role="status">Loading…</p>` on line 7).
