# Week 1 Report

| Item | Update |
|---|---|
| Week / review date | Week 1, 26 Nov 2026 (work period: 18 Nov – 26 Nov 2026) |
| Topics completed | Angular architecture (modules → standalone), TypeScript strict typing & utility types, RxJS (`switchMap`, `combineLatest`, `debounceTime`, error recovery), reactive forms with cross-field validators, dependency injection (`InjectionToken`, `inject()`), HTTP interceptors (timeout + error normalisation), environment configuration, response validation & runtime type guards |
| Tasks completed and links | Day 1 – project scaffold, router, typed models & mapper with tests (`evidence/week-1/day-01/`); Day 2 – strict type safety refactor, `any` elimination (`evidence/week-1/day-02/`); Day 3 – debounced search, status filter, `switchMap` cancel, loading/error/empty states (`evidence/week-1/day-03/`); Day 4 – reactive form with custom validators, accessibility, double-submit guard (`evidence/week-1/day-04/`); Day 5 – CRUD service, interceptors, `InvalidResponseError`, environment config, delete flow (`evidence/week-1/day-05/`) |
| Git branch / pull request | `feature/develop` (local HEAD `f79b9dd`, remote tracking `origin/feature/develop` at `03fa8ed`); base branch `origin/main` at `758c20e`. **[FILL IN PR link once pushed]** |
| Tests and quality checks | `tsc --noEmit` ✅ clean; `ng test` ✅ 64 tests across 15 files, all passing; `ng build` ✅; ESLint not yet configured (planned for Week 2) |
| AI tool usage and verification | Antigravity and Claude (chat) used throughout; prompt logs in each day's evidence folder (`prompt-log.md`); AI-generated code reviewed, tested, and findings marked valid/invalid in review bundles |
| Blockers / support needed | **[FILL IN]** |
| Self-assessment (1-5) | **[FILL IN, honestly]** |
| Next week's action items | Signals migration, lazy loading & route guards, OnPush change-detection performance, expand unit test coverage, security hardening (CSP, input sanitisation), accessibility audit, ESLint setup |
