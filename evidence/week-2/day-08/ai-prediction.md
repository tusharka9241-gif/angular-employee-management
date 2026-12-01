# Prompt


Read src/app/features/lab/perf-list.ts, perf-list.html and lab-page.ts.
Do NOT edit any files. For each scenario (one extra change-detection tick,
refresh data with new objects and the same ids, select next row, a clock
ticking every 100 ms), predict how many times salaryBand is called and how
many DOM nodes are recreated, for 2000 rows, in this baseline. Then predict
what changes after each of these fixes, applied one at a time in this order:
(1) ChangeDetectionStrategy.OnPush, (2) track e.id instead of track e,
(3) computing the salary band in a computed() instead of a template function.
State your assumptions and what you are unsure about.




# AI Ans


Based on reading perf-list.ts, perf-list.html, lab-page.ts, and supporting files (lab-page.html, lab-data.ts, package.json, app.config.ts), here are the predictions for 2,000 rows (INITIAL_ROWS).

Baseline (ChangeDetectionStrategy.Default, track e, band(e) in template)

LabPage uses ChangeDetectionStrategy.OnPush, while PerfList uses ChangeDetectionStrategy.Default. Whenever a signal read in LabPage's template changes (ticks, now, employees, selectedId), LabPage is marked for refresh and Angular also checks PerfList (and all 2,000 @for row views inside it).

Scenario	salaryBand calls (per CD pass)	DOM nodes recreated (<li> rows)	Why
One extra CD tick (extraTick)	2,000	0	ticks() triggers LabPage refresh -> Default PerfList is checked -> all 2,000 @for views re-evaluate {{ band(e) }}. track e matches existing object references.
Refresh data (refreshData)	2,000	2,000 <li> rows (18,000 inner nodes)	generateEmployees(2000) returns 2,000 new object references. track e (===) misses every row, destroying all 2,000 old <li>s and creating 2,000 new ones, evaluating band(e) on each.
Select next row (selectNext)	2,000	0	selectedId input changes -> PerfList is checked -> all 2,000 @for views re-evaluate [class.selected] and {{ band(e) }}.
Clock ticking every 100 ms (runClock)	2,000 / tick (~60,000 over 3 s)	0	now() updates in LabPage every 100 ms -> LabPage refreshes -> Default PerfList is checked on every tick.
Fix (1): ChangeDetectionStrategy.OnPush on PerfList

PerfList is now skipped when LabPage refreshes unless one of PerfList's inputs (employees or selectedId) changes.

Scenario	salaryBand calls (per CD pass)	DOM nodes recreated	Change vs. Baseline
One extra CD tick	0	0	2,000 -> 0: neither employees nor selectedId changed, so OnPush skips PerfList.
Refresh data	2,000	2,000 <li> rows	Unchanged: employees input changed, and track e still misses every new object reference.
Select next row	2,000	0	Unchanged: selectedId input changed, so PerfList is checked and all 2,000 @for item views re-run {{ band(e) }}.
Clock ticking every 100 ms	0 / tick (0 over 3 s)	0	~60,000 -> 0: now() only affects LabPage; PerfList inputs are unchanged.
Fix (2): track e.id instead of track e (cumulative with Fix 1)

@for now matches rows by numeric id (1..2000) instead of object reference.

Scenario	salaryBand calls (per CD pass)	DOM nodes recreated	Change vs. Fix (1)
One extra CD tick	0	0	Unchanged.
Refresh data	2,000	0	2,000 -> 0 DOM rows recreated: track e.id reuses all 2,000 existing <li> elements in place, though each reused view is still checked against the new e object and calls band(e).
Select next row	2,000	0	Unchanged (selectedId change still re-checks all 2,000 row views).
Clock ticking every 100 ms	0 / tick (0 over 3 s)	0	Unchanged.
Fix (3): Compute salary band in computed() instead of template function (cumulative with Fixes 1 & 2)

Assuming a computed() derived solely from employees() (e.g., mapping employees() to { employee, band } or a Map<number, string>) while preserving tracking by id:

Scenario	salaryBand calls	DOM nodes recreated	Change vs. Fix (2)
One extra CD tick	0	0	Unchanged.
Refresh data	2,000	0	employees() produces a new array reference, so computed() recomputes once (2,000 calls). Unlike a template function, dev-mode checkNoChanges reads the memoized signal value without re-running salaryBand.
Select next row	0	0	2,000 -> 0: selectedId() changes and [class.selected] updates on the affected rows, but employees() did not change, so computed() stays memoized and salaryBand is not called.
Clock ticking every 100 ms	0 / tick (0 over 3 s)	0	Unchanged.
Assumptions & Uncertainties
Angular dev mode (checkNoChanges): Per package.json and angular.json, ng serve runs in development configuration (ngDevMode enabled). In dev mode, Angular's checkNoChanges verification pass typically re-evaluates template expressions on checked views, which would double the template-function salaryBand counts above (4,000 per CD pass in Baseline / Fix 1 / Fix 2, vs. 2,000 in Fix 3 because computed() is memoized). I did not run the app or inspect @angular/core internals to confirm whether Angular 21.2's checkNoChanges evaluates band(e) on every checked @for view in this exact setup.
Zoneless change detection: package.json has no zone.js and app.config.ts has no provideZoneChangeDetection(), so Angular 21 runs zoneless by default. Predictions rely on signal-driven local change detection where a Default child (PerfList) is checked whenever its OnPush parent (LabPage) refreshes.
What MutationObserver reports vs. total DOM elements: Each row in perf-list.html creates 9 DOM nodes (<li>, <strong>, 3 <span>s, 4 text nodes = 18,000 nodes for 2,000 rows). Because Angular builds an embedded @for view's children into <li> before inserting <li> into <ul>, LabPage's MutationObserver (added / removed) is predicted to count 2,000 added / 2,000 removed (<li> root nodes), not 18,000 — though I have not verified empirically in a browser whether @for anchor comment nodes or insertion timing change the exact MutationRecord count.
3-second runClock() tick count: measure(..., 3000) waits one frame plus 3000 ms before reading perfCounter.expensiveCalls and stopping setInterval(..., 100), yielding ~30 ticks ideally. In Baseline, if 2,000 salaryBand calls (10,000,000 Math.sqrt iterations) take >100 ms on the main thread, browser timer throttling/blocking will reduce the actual number of setInterval ticks fired within 3 s.
Fix (3) implementation details: Assumes computed() depends only on employees() (not selectedId()) and that @for still tracks by id (if wrapper objects { employee, band } were created and @for tracked the wrapper reference instead of id, refreshData would regress to recreating 2,000 rows). Also assumes LabPage.measure()'s initial running.set(true); await nextFrame(); renders the "Measuring…" state before perfCounter.expensiveCalls and mutation counters are zeroed.