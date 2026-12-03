# Day 10: Lint report

## Auto-fix outcome ("validate, don't trust")

- **Stray `providers:` label (4 errors)**: Valid rule, a real test mistake. `--fix` removed the `providers:` label but left a meaningless standalone array expression behind, which hid the real problem (providers were never applied to `TestBed`). Fixed by hand in [`src/app/app.spec.ts`](../../../src/app/app.spec.ts) and [`src/app/features/departments/pages/department-list/department-list.spec.ts`](../../../src/app/features/departments/pages/department-list/department-list.spec.ts) (commit `fc315b6`).
- **Unused `_` parameters and rest siblings (6 errors)**: Valid rule (`@typescript-eslint/no-unused-vars`), intentional test code. Handled with a documented config exception in [`eslint.config.js`](../../../eslint.config.js) (`argsIgnorePattern: '^_'`, `varsIgnorePattern: '^_'`, `caughtErrorsIgnorePattern: '^_'`, `ignoreRestSiblings: true`; commit `aae56af`).
- **Control character regex (1 error)**: Valid rule (`no-control-regex`), intentional code in `isSafeReturnUrl`. Rewritten without a control-character regex in [`src/app/features/auth/pages/login/login.ts`](../../../src/app/features/auth/pages/login/login.ts) using `hasSpaceOrControlCharacter` (commit `2205a7f`).

## Verification after fixes

- `ng lint`: `All files pass linting.` (saved in [`lint-after.txt`](./lint-after.txt)).
- `ng test --watch=false`: 23 test files passed, 124 tests passed (including `app.spec.ts`, `department-list.spec.ts`, and `login.spec.ts`).
