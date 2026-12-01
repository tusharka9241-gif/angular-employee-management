# Day 8: Performance report (employee list lab)

## Setup
Browser, machine, CPU throttling, Angular version, dev server (`ng serve`), 2000 rows.

## Results (median of 3 runs)
| Scenario | Metric | Baseline | Fix 1 OnPush | Fix 2 track id | Fix 3 computed |
|---|---|---|---|---|---|
| One extra tick | expensive calls | | | | |
| Refresh data | DOM nodes added | | | | |
| Refresh data | time (ms) | | | | |
| Select next row | expensive calls | | | | |
| Select next row | time (ms) | | | | |
| Clock 3 s | ticks completed | | | | |

## What each fix changed and why
[2 or 3 lines per fix: what the profiler or counters showed, in your own words]

## What my prediction and the AI's prediction got wrong
[FILL IN]

## What each fix costs
- OnPush: [FILL IN]
- track by id: [FILL IN]
- computed instead of a template function: [FILL IN]

## What the real employee list already does right
It already uses OnPush and `track e.id`, and it has no function calls in its template.
[FILL IN: what you would watch for as the list grows]

## What I did not fix
Initial render cost of thousands of rows (needs virtual scrolling or pagination).

## Limits of these measurements
Dev-mode double checking, one machine, timings vary between runs.