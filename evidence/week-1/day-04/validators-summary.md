# Day 4 Validators

| Validator | File | Error key it returns | What it checks |
|---|---|---|---|
| `notBlank` | `src/app/shared/validators/text.validators.ts` | `{ blank: true }` | Checks that a string is not empty and does not consist solely of whitespace characters. |
| `trimmedMinLength` | `src/app/shared/validators/text.validators.ts` | `{ minlength: { requiredLength, actualLength } }` | Checks that a string's length after trimming whitespace meets or exceeds the required minimum. |
| `strictEmail` | `src/app/shared/validators/text.validators.ts` | `{ strictEmail: true }` | Checks that a trimmed email has dot-separated host labels and ends with a letters-only domain of at least 2 characters. |
| `salaryMeetsMinimum` | `src/app/features/employees/validators/salary-meets-minimum.validator.ts` | `{ salaryBelowMinimum: { min, actual } }` | Checks that a form group's `salary` value meets or exceeds the defined minimum salary for its `departmentId`. |

`errorMessage()` checks a control's `errors` object against a prioritized sequence of keys (`required`, `blank`, `strictEmail`, `minlength`, `maxlength`, `min`).
When an error matches, it interpolates field labels and metadata (such as `minlength.requiredLength`) into a human-readable string.
If unmapped errors are present, it returns the generic fallback message `"${label} is not valid."`.
