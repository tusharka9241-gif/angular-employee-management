# Day 4 Prompt Log

## Prompt
Review these files for correctness, edge cases, accessibility and maintainability. Do NOT edit any files.
- src/app/features/employees/pages/employee-form/employee-form.ts
- src/app/features/employees/pages/employee-form/employee-form.html
- src/app/shared/validators/text.validators.ts
- src/app/features/employees/validators/salary-meets-minimum.validator.ts
For each finding give: file and line, why it is a problem, how to reproduce it, and your confidence. List separately anything you are unsure about.

## AI recommendation
- **Validators (`text.validators.ts`, `salary-meets-minimum.validator.ts`):** Identified regex discrepancy allowing non-letter TLDs and malformed subdomains in `strictEmail`, whitespace padding bypassing `Validators.minLength(2)` before trimming, strict rejection of pasted emails with trailing whitespace, and unhandled `NaN` / string input types in salary minimum rules.
- **Accessibility (`employee-form.html`):** Flagged broken static `aria-describedby` references pointing to non-existent error elements in the DOM, missing `aria-required="true"` on mandatory controls, absent `aria-live` or alert roles on dynamic field errors, and lack of `role="status"` on the loading indicator.
- **Form logic & state (`employee-form.ts`):** Highlighted lack of double-submit prevention in `save()`, suppressed cross-field salary errors on department changes prior to touching salary, `saving` signal staying permanently true if router navigation fails, unmanaged focus after invalid submission, and silent empty dropdown on department loading errors.
- **Open questions & edge cases:** Raised considerations regarding `inactiveReason` omission during `PUT` vs `PATCH` operations, unclear business requirements around email strictness, and potential reactivity considerations if zoneless change detection were ever enabled.

## My decision
Accepted and fixed the valid findings (email regex and trimming, trimmed minimum length validator, ARIA attributes, loading status, cross-field dirty checks, double-submit guard, and department error state). Deferred 2.1 (NaN salary is unreachable via number inputs), 4.3 (navigation cancellation needs route guards planned for Day 7), and 4.4 (focus management planned for Day 10 accessibility pass). Rejected 2.2 (number inputs and ngValue guarantee numbers), 3.3 (role="alert" on every field is too noisy for screen readers), and 4.5 (bad IDs are handled by existing invalid ID and 404 mechanisms). The review correctly caught the "2+ letter ending" regex mismatch in the original validator.

## Files changed
Files changed for Day 4:
- `src/app/shared/validators/text.validators.ts`
- `src/app/shared/validators/text.validators.spec.ts`
- `src/app/shared/validators/validation-messages.ts`
- `src/app/features/employees/validators/salary-meets-minimum.validator.ts`
- `src/app/features/employees/validators/salary-meets-minimum.validator.spec.ts`
- `src/app/features/employees/pages/employee-form/employee-form.ts`
- `src/app/features/employees/pages/employee-form/employee-form.html`
- `src/app/features/employees/pages/employee-form/employee-form.scss`
- `src/app/features/employees/pages/employee-form/employee-form.spec.ts`
- `src/app/features/employees/pages/employee-list/employee-list.ts`
- `src/app/features/employees/pages/employee-list/employee-list.html`
- `src/app/features/employees/pages/employee-list/employee-list.spec.ts`
- `src/app/features/employees/services/employee.service.ts`
- `src/app/features/departments/services/department.service.ts`
- `src/app/features/departments/services/department.service.spec.ts`
- `src/app/features/employees/models/employee.ts`
- `src/app/features/employees/models/department-rules.ts`
- `db.json`

Commit hash: [FILL IN]

## Verification
- `npx tsc --noEmit -p tsconfig.app.json`: Passed (0 errors, exit code 0).
- `ng test --watch=false`: Passed (12 test files passed, 41 tests passed, 0 failures, exit code 0).
- `ng build`: Passed (Initial total: 250.33 kB, build succeeded with exit code 0).

Checklist:
- [ ] bugs reproduced BEFORE the fix (bug-*.png)
- [ ] fixes re-tested AFTER (fixed-*.png)
- [ ] double-submit tested on Slow 3G
- [ ] Lighthouse accessibility run (lighthouse-form.png)

## Prompt 2
Create my Day 4 evidence files as SHORT markdown files, with answers written
out. Create or edit files ONLY inside evidence/week-1/day-04/. Do NOT modify
any source code. Do NOT run git commands. Do NOT delete anything. Do NOT
overwrite ai-review-output.md. Base every statement on the actual code. Do NOT
invent test results, commit hashes, screenshots or anything I did in the
browser. Use [FILL IN] only for the items under "LEAVE FOR ME".

STEP 1: Read (read-only)
Read these files:
- src/app/shared/validators/text.validators.ts
- src/app/shared/validators/validation-messages.ts
- src/app/features/employees/validators/salary-meets-minimum.validator.ts
- src/app/features/employees/pages/employee-form/employee-form.ts
- src/app/features/employees/pages/employee-form/employee-form.html
Then report yes/no for each, with the line number:
a) text.validators.ts exports trimmedMinLength, and the strictEmail regex
   requires a letters-only ending and tests the trimmed value
b) employee-form.ts uses trimmedMinLength(2) for the name control
c) employee-form.ts has a departmentsError signal set inside catchError
d) employee-form.ts salaryRuleMessage() also checks department touched/dirty
e) employee-form.ts save() begins with: if (this.saving()) return;
f) employee-form.html has aria-required="true" on name, email, department,
   salary and inactiveReason, and aria-describedby is bound with
   [attr.aria-describedby] so it only points to an error that exists
g) employee-form.html has role="status" on the Loading text
Also check whether the line numbers quoted in ai-review-output.md still match
the CURRENT files, or matched the files before my fixes. Report which.
List which screenshots exist in evidence/week-1/day-04/.

STEP 2: Run these commands and record the real output. Change nothing.
  npx tsc --noEmit -p tsconfig.app.json
  ng test --watch=false
  ng build
Report pass or fail and the test file and test counts. If any fails, write the
exact error and do not hide it.

STEP 3: Create these files (keep each one short)

1) form-review.md, titled "Day 4 Form Review". One table with columns:
   # | AI finding | Valid? | Decision | Why | How I checked
   Use exactly these rows and decisions. Leave the "How I checked" column as
   [FILL IN: what I saw in the browser] for every row.
   1.1  strictEmail accepts user@example.123 and user@..com | Valid | Fixed
        (letters-only ending, labelled domain) | The comment promised a
        2+ letter ending but the regex did not enforce it
   1.2  " a" passes minLength(2) then is saved as "a" | Valid | Fixed
        (trimmedMinLength) | minLength counts the padded value
   1.3  Trailing space on a pasted email rejected | Valid | Fixed (validator
        tests the trimmed value) | Same change as 1.1
   2.1  NaN salary gives a misleading rule error | Valid, low impact |
        Deferred | A number input gives null, not NaN, so it is not reachable
        from the UI
   2.2  String ids bypass the salary rule | Invalid for this app | Rejected |
        ngValue with numbers and a number input always give numbers
   3.1  aria-describedby points to missing elements | Valid | Fixed (bound
        only while the error exists) | Broken reference when no error shows
   3.2  Required fields not announced | Valid | Fixed (aria-required) |
        Screen readers could not tell fields were mandatory
   3.3  role="alert" on every field error | Judgment call | Rejected | Noisy;
        with 3.1 fixed the error is read when the field is focused
   3.4  Loading text not announced | Valid | Fixed (role="status") | One
        attribute
   4.1  Department change in edit mode shows no salary error until salary is
        touched | Valid | Fixed (salaryRuleMessage checks department too) |
        Delayed feedback; Save already showed it
   4.2  No guard against double submit | Valid as defensive | Fixed (early
        return when saving) | Browsers usually block it, the guard is cheap
   4.3  saving stays true if navigation is cancelled | Valid, not reachable
        yet | Deferred to Day 7 | No route guard exists yet
   4.4  No focus move to first invalid field | Valid enhancement | Deferred
        to Day 10 accessibility pass | Not a bug
   4.5  Bad route ids (abc, -1) | Mostly intentional | Rejected | abc shows
        "Invalid employee id.", -1 gets a 404 and shows the load error
   4.6  Department load failure is silent | Valid | Fixed (departmentsError
        message) | Empty dropdown with no explanation
   U1   inactiveReason omitted on update | Assumption | Documented | Fine for
        json-server PUT; confirm for a real backend
   U2   Email strictness business rule | Question | Documented | Ask the
        team lead if it matters
   U3   Zoneless change detection hides the reason field | Invalid unless
        tested | [FILL IN: tested in browser, yes/no] | app.config.ts has no
        zoneless provider
   Under the table add "Missed by the AI": salary has no maximum and allows
   decimals (only Validators.min(1) exists). Add "Line numbers": the result
   of your Step 1 line-number check. Add "Fix summary": which of the
   Step 1 a) to g) checks passed.

2) prompt-log.md, titled "Day 4 Prompt Log" with these sections:
   - "## Prompt": this exact text:
     Review these files for correctness, edge cases, accessibility and
     maintainability. Do NOT edit any files.
     - src/app/features/employees/pages/employee-form/employee-form.ts
     - src/app/features/employees/pages/employee-form/employee-form.html
     - src/app/shared/validators/text.validators.ts
     - src/app/features/employees/validators/salary-meets-minimum.validator.ts
     For each finding give: file and line, why it is a problem, how to
     reproduce it, and your confidence. List separately anything you are
     unsure about.
   - "## AI recommendation": 4 bullet points summarising ai-review-output.md
     (15 findings across validators, accessibility, form logic and
     error handling, plus 3 open questions)
   - "## My decision": 3 to 5 lines: accepted and fixed the valid findings,
     deferred 2.1, 4.3 and 4.4, rejected 2.2, 3.3 and 4.5. Mention that the
     "2+ letter ending" mismatch was in the original validator and the review
     caught it. Do not claim anything about browser testing.
   - "## Files changed": from the real repo state, list only files that
     changed for Day 4 (validators, specs, form component, list component
     and spec edits, services, department service, models).
   - "## Verification": the real tsc, ng test and ng build results from
     Step 2, then these unticked boxes:
       - [ ] bugs reproduced BEFORE the fix (bug-*.png)
       - [ ] fixes re-tested AFTER (fixed-*.png)
       - [ ] double-submit tested on Slow 3G
       - [ ] Lighthouse accessibility run (lighthouse-form.png)
   - "## Prompt 2": this prompt, exact text, followed by the line
     "Documentation task; I reviewed the generated files."
   - "Commit hash: [FILL IN]"

3) notes.md, titled "Day 4 Notes". Start the file with:
   "Draft written with AI help. I have read each answer, understood it and can
   explain it without AI."
   Then answer in 2 to 3 plain lines each, with one example from my code:
   - FormControl vs FormGroup vs FormArray
   - Why NonNullableFormBuilder
   - What a validator function must return
   - Why a cross-field rule goes on the group, not one control
   - enable()/disable() vs addControl()/removeControl()
   - touched vs dirty, and which decides when to show an error

4) validators-summary.md, titled "Day 4 Validators". A table of the reusable
   validators in the code (notBlank, trimmedMinLength, strictEmail,
   salaryMeetsMinimum), with columns: validator | file | error key it
   returns | what it checks. Then 3 lines on how errorMessage() turns error
   keys into messages.

LEAVE FOR ME (do not fill these in):
- "How I checked" column, screenshots, browser results, commit hash
- Anything about U3 that I have not tested

STEP 4: Final report
List every file created, every Step 1 a) to g) result, the tsc, test and
build results, missing screenshots, and anything you are unsure about.

Documentation task; I reviewed the generated files.
