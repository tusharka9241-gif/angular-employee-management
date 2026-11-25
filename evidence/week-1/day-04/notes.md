Draft written with AI help. I have read each answer, understood it and can explain it without AI.

# Day 4 Notes

## FormControl vs FormGroup vs FormArray
`FormControl` tracks the value and validation status of an individual form input. `FormGroup` aggregates a collection of named controls into a single object-shaped unit, while `FormArray` manages an indexed, dynamically sizable array of controls.
*Example:* In `employee-form.ts`, `this.fb.control('', [Validators.required])` defines a `FormControl` for `name`, which is grouped alongside other fields into `this.form = this.fb.group({ ... })`.

## Why NonNullableFormBuilder
Standard `FormBuilder` resets controls to `null` by default, typing them as `FormControl<T | null>`. `NonNullableFormBuilder` preserves initial non-null values (e.g. `''` for text or `'active'` for status) upon `.reset()`, removing repetitive `null` guards.
*Example:* In `employee-form.ts`, `private readonly fb = inject(NonNullableFormBuilder)` creates controls like `name: this.fb.control('')` whose values reset cleanly to `''` instead of `null`.

## What a validator function must return
A validator function must return `null` if the control value satisfies all requirements. If invalid, it must return a `ValidationErrors` object with a key and descriptive metadata for error reporting.
*Example:* In `text.validators.ts`, `notBlank` returns `null` for valid text and `{ blank: true }` when the trimmed string has a length of zero.

## Why a cross-field rule goes on the group, not one control
Cross-field validation rules evaluate interdependent values across multiple sibling controls. Attaching the validator to the parent `FormGroup` ensures it recalculates whenever any child changes and can inspect all inputs through `group.get()`.
*Example:* In `employee-form.ts`, `{ validators: [salaryMeetsMinimum(DEPARTMENT_MIN_SALARY)] }` is placed on `this.fb.group` so changes to either `salary` or `departmentId` re-trigger validation.

## enable()/disable() vs addControl()/removeControl()
`enable()` and `disable()` toggle a control's interaction and validation state while keeping the form group shape intact and statically typed. `addControl()` and `removeControl()` structurally modify the group, complicating strongly typed forms.
*Example:* In `employee-form.ts`, `syncInactiveReason` calls `reason.enable()` and `reason.disable()` on `inactiveReason` without altering the structure of `form.controls`.

## touched vs dirty, and which decides when to show an error
`dirty` indicates the user modified the control value, while `touched` indicates the control lost focus (`blur`). To prevent displaying premature validation errors while typing, errors are typically shown once `touched` is true or when the form is submitted.
*Example:* In `employee-form.ts`, `error()` evaluates `if (!(control.touched || control.dirty || this.submitted())) return null;` so errors appear upon user interaction or submission.
