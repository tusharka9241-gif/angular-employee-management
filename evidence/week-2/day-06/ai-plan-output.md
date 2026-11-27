#promt

Read the employee feature (employee-list, employee-form, employee.service).
Do NOT edit any files. List every piece of state in these components, and for
each recommend where it should live: inside the component, in a feature-level
store service, or global. Give the reason for each. Also say which parts of
the stream should stay RxJS and which should become signals. State your
assumptions and what you are unsure about.


# AI Ans


Employee Feature — State Audit

Week 2 · Day 6 — read-only analysis, no files edited

Files Examined
File	Role
employee-list.ts	List page (search, filter, delete)
employee-form.ts	Create / Edit page
employee.service.ts	HTTP data-access layer
1. Complete State Inventory
A. EmployeeList
#	State	Type	Current Form
1	search	FormControl<string>	Reactive Forms control
2	statusFilter$	BehaviorSubject<EmployeeStatusFilter>	RxJS subject
3	refresh$	Subject<void>	RxJS subject (event trigger)
4	vm$	Observable<LoadState<Employee[]>>	Derived RxJS stream (employees + loading/error)
5	deletingId	signal<number | null>	Angular signal
6	deleteError	signal<string | null>	Angular signal
B. EmployeeForm
#	State	Type	Current Form
7	employeeId	number | null (readonly)	Derived from route snapshot
8	isEdit	boolean (readonly)	Derived from employeeId
9	form	FormGroup (name, email, departmentId, salary, status, inactiveReason)	Reactive Forms group
10	loading	signal<boolean>	Angular signal
11	saving	signal<boolean>	Angular signal
12	submitted	signal<boolean>	Angular signal
13	loadError	signal<string | null>	Angular signal
14	saveError	signal<string | null>	Angular signal
15	departments	Signal<Department[]> (via toSignal)	Signal (from RxJS)
16	departmentsError	signal<boolean>	Angular signal
C. EmployeeService
#	State	Type	Current Form
17	baseUrl	string (readonly)	Injected constant

NOTE

The service is stateless — it's a pure HTTP gateway. baseUrl is a derived constant, not mutable state. This is the correct pattern for a data-access service.

2. Where Each Piece of State Should Live
Legend
Tier	Meaning
Component	Owned by the component, dies when it's destroyed, no one else needs it
Feature Store	A shared injectable service (e.g. EmployeeStore) scoped to the employees feature; survives navigating between pages inside the feature
Global	App-wide singleton (e.g. root-provided service or NgRx global store)
EmployeeList state
State	Recommendation	Reason
search (FormControl)	Component	Pure UI input state. Only this template binds to it. No other page needs the current search text.
statusFilter$	Component ➜ Feature Store ★	Currently component-only. If you want the filter to survive navigating to edit and back, it belongs in a feature store. If the list always resets on entry, component is fine. See assumption 1.
refresh$	Component	An imperative trigger, not data. It's a "re-fetch now" event that only makes sense inside this component.
vm$ (employee list + load state)	Feature Store ★	This is the main employee collection. Moving it to a store gives you: (a) cached data when navigating back from detail/edit, (b) a single source of truth that the form can invalidate after a create/update, (c) the ability for employee-detail to read from the same cache.
deletingId	Component	Transient UI state — which delete button is spinning. Only meaningful while this exact component instance is alive.
deleteError	Component	Transient error specific to the most recent delete action on this view.
EmployeeForm state
State	Recommendation	Reason
employeeId / isEdit	Component	Derived from the route. These are constructor-time constants for this instance.
form (FormGroup)	Component	Form state is inherently local to the page that owns the form. It should never leak out.
loading	Component	"Am I fetching the employee to populate the form?" — purely local lifecycle state.
saving	Component	"Is the save HTTP call in flight?" — purely local.
submitted	Component	"Has the user clicked Save at least once?" — drives validation display, purely local.
loadError	Component	Error from the initial GET. Only shown on this page.
saveError	Component	Error from the POST/PUT. Only shown on this page.
departments	Feature Store or Global ★	Department list rarely changes and is needed by any form that picks a department. Caching it in a DepartmentStore (or even a global lookup service) prevents a round-trip every time the form mounts.
departmentsError	Component (or coupled to department cache)	If departments move to a store, the error state travels with them. Otherwise it stays local.
EmployeeService state
State	Recommendation	Reason
baseUrl	As-is (service constant)	Immutable config. Not really "state" in the reactive sense. Perfect where it is.

IMPORTANT

Items marked ★ are the ones that would benefit most from extraction into a store — they're the candidates for Week 2/3 refactoring.

3. RxJS vs Signals — What Should Be What?
Guiding principle
Use RxJS when you need…	Use signals when you need…
debounceTime, switchMap, combineLatest, retry — anything involving time, cancellation, or composition of async events	Synchronous, glitch-free, template-bound derived state
HTTP calls (HttpClient returns Observable)	Simple boolean/string/number UI flags
Complex event-to-event transformations	Values that computed() can derive
Per-state recommendation
State	Keep RxJS / Convert to Signal	Why
search valueChanges → debounce → trim → distinct	Keep RxJS	debounceTime and distinctUntilChanged have no signal equivalent. This is a textbook RxJS pipeline.
statusFilter$	Convert to signal	It's just a value you set imperatively — signal<EmployeeStatusFilter>('all'). No time-based operators needed.
refresh$	Keep RxJS (or replace with a signal counter)	It's an event trigger feeding switchMap. As a signal you'd use a refreshCount = signal(0) and derive from it via toObservable, but the RxJS Subject is equally clean here. Either is fine.
vm$ (the composed stream)	Keep RxJS for the pipeline, expose as signal at the boundary	The pipeline uses combineLatest → switchMap → startWith → catchError. This is RxJS's strength. But the result should be exposed via toSignal() so the template reads vm() instead of vm$ | async. Eliminates the AsyncPipe import and simplifies the template.
deletingId	Keep as signal ✓	Already a signal. Correct — it's a simple flag.
deleteError	Keep as signal ✓	Already a signal. Correct — it's a simple flag.
loading	Keep as signal ✓	Already correct.
saving	Keep as signal ✓	Already correct.
submitted	Keep as signal ✓	Already correct.
loadError	Keep as signal ✓	Already correct.
saveError	Keep as signal ✓	Already correct.
departments	Keep as signal ✓	Already using toSignal() — the RxJS→signal bridge. Correct pattern.
departmentsError	Keep as signal ✓	Already correct.
EmployeeService methods	Keep RxJS	HttpClient returns observables. Converting to Promise or signals at this layer would lose cancellation and composition ability. The service should stay as a pure observable API.

TIP

The single highest-value change is wrapping the existing vm$ pipeline with toSignal():

ts
readonly vm = toSignal(this.vm$, { initialValue: loading });

This removes AsyncPipe from imports and the | async from the template, while preserving the full RxJS pipeline that justifies its own existence.

4. Assumptions & Uncertainties
Assumptions I'm making

Filter persistence is not required. I'm assuming the list resets search/filter when you navigate away and back. If the user expects filters to survive navigation, statusFilter and search.value should move to a feature store.

No other component outside the employee feature needs the employee list. If a dashboard widget shows "recent employees" or a header shows an employee count, the data would need to be global. I see no evidence of this today.

Departments are small and stable. The form fetches them fresh each time it mounts. I'm assuming this is acceptable because the list is short. If departments are used in many places (filters, reports), a cached DepartmentStore would pay for itself.

employee-detail is a stub. It's currently an empty component. When it's built, it will need getById() data — if a feature store already holds the list, the detail page could pull from cache with a fallback to getById().

What I'm unsure about
Question	Impact
Does the product want filters to persist across navigation?	Decides whether statusFilter and search stay in the component or move to a store.
Will employee-detail need rich data (beyond what's in the list)?	If detail needs extra fields that getAll doesn't return, a store-level selectedEmployee cache might not be enough — you'd still call getById.
Are departments used by other features (e.g. a department-detail page showing employee count)?	If yes, a DepartmentStore should be global, not feature-scoped.
Is optimistic delete desirable?	Currently delete waits for the server and then refreshes. With a store you could remove the row immediately and roll back on error. The current approach is simpler but causes a brief flicker.
Will the app grow to need NgRx / NGRX SignalStore, or is a hand-rolled signal store enough?	For this feature's complexity, a hand-rolled EmployeeStore service with signals + RxJS internals is sufficient. NgRx would add ceremony without clear benefit at this scale.
Summary