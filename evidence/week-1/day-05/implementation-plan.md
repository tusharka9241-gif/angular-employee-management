# Implementation Plan (Day 5)

Tool: Antigravity
Type: read-only planning (no files were edited)

## Prompt

Read this repository and propose an implementation plan for completing the
employee CRUD service layer. Do NOT edit any files. Cover: delete support,
centralized error handling, HTTP interceptors, environment configuration and
response validation. List the files you would change, your assumptions, and
the risks. Say what you are unsure about.

---

## AI answer (unchanged)

Here is an architectural analysis and implementation plan for completing the employee CRUD service layer in this repository, without modifying any files.

## 1. Executive Summary & Current State Analysis

The repository uses Angular 21.2.4 with modern standalone conventions (inject(), Signals, native control flow @if/@for, OnPush change detection, and Vitest test runner).

An audit of the current service and core infrastructure reveals several specific gaps:

- CRUD Gaps: EmployeeService (src/app/features/employees/services/employee.service.ts) implements getAll, getById, create, and update, but is missing delete.
- Missing Interceptors: src/app/core/interceptors/ is completely empty. appConfig registers provideHttpClient(withFetch()) without withInterceptors().
- Fragmented Error Handling: src/app/core/models/api-error.ts defines a basic ApiError interface ({ status: number; message: string; }), but errors are caught ad-hoc inside components with hardcoded strings (e.g. in employee-list.ts, catchError(() => of(failed))).
- Unvalidated HTTP Responses: src/app/features/employees/models/employee.mapper.ts has type guards and mappers (isEmployee, toEmployee, parseEmployees), but EmployeeService bypasses them entirely, relying on unchecked TypeScript casts (http.get<Employee[]>()). Furthermore, toEmployee currently drops inactiveReason.
- Static Environment Config: environment.ts and environment.development.ts are identical and lack a shared TypeScript interface or injection tokens.
- Minimal Test Coverage in Services: employee.service.spec.ts only tests it('should be created') and lacks HTTP verification via HttpTestingController.

## 2. Implementation Plan

### Pillar 1: Delete Support

Objectives
- Provide a robust delete(id: number): Observable<void> method in EmployeeService.
- Support standard REST deletion behavior (DELETE /employees/:id).
- Enable seamless consumer handling (optimistic vs. pessimistic state updates, error recovery).

Design & Method Signature

```typescript
/**
 * Deletes an employee by ID.
 * json-server responds with HTTP 200 and an empty object {} on DELETE.
 */
delete(id: number): Observable<void> {
  return this.http.delete<void>(`${this.baseUrl}/${id}`).pipe(
    map(() => undefined)
  );
}
```

UI & Consumer Integration (Employee List / Detail)
- In EmployeeList:
  - Add a delete action trigger with an accessible confirmation dialog or accessible modal (leveraging src/app/shared/ui/modal).
  - Trigger refresh via the existing this.refresh$.next() on successful deletion, or optimistically filter out the deleted ID from local state while handling deletion failures with rollback/toast alert.

Testing Strategy
- Use HttpTestingController in employee.service.spec.ts:
  - Verify that DELETE http://localhost:3000/employees/1 is dispatched.
  - Verify that successful deletion emits void.
  - Verify that a 404 or 500 error propagates cleanly through the error pipeline.

### Pillar 2: Centralized Error Handling

Objectives
- Standardize all backend and network errors into a single, predictable ApiError domain model.
- Decouple individual components from parsing raw HttpErrorResponse structures.
- Provide a reactive notification bridge (e.g. for toasts or snackbars) while preserving consumer component ability to react locally.

Architecture & Error Modeling

Refine src/app/core/models/api-error.ts to support detailed diagnostics:

```typescript
export interface ApiError {
  status: number;
  message: string;
  code?: string;
  details?: Record<string, string[]>;
  timestamp: string;
}
```

Centralized Error Normalizer Service (src/app/core/services/error-handler.service.ts)

Create an injectable service that translates HttpErrorResponse or unexpected runtime errors into ApiError:

- Status 0 (Network / Offline / CORS): "Unable to connect to the server. Please check your internet connection."
- Status 400 (Bad Request / Validation): Extract backend validation messages or default to "Invalid request."
- Status 401 / 403 (Unauthorized / Forbidden): Inform the user of permission issues; prepare hook for AuthService.
- Status 404 (Not Found): "The requested resource was not found."
- Status 422 (Unprocessable Entity): Map domain/field-specific errors.
- Status 500+ (Server Error): "An unexpected server error occurred. Please try again later."

Global Notification Dispatch
- Expose an active error signal or RxJS Subject (readonly lastError = signal<ApiError | null>(null)) so a shared Toast component (under src/app/shared/ui/toast) can render non-blocking alerts automatically.

### Pillar 3: HTTP Interceptors

Objectives
- Implement modern Angular functional interceptors (HttpInterceptorFn).
- Catch HTTP exceptions globally, format them through ErrorHandlerService, and emit typed ApiError rejections.
- Inject common headers (Content-Type: application/json, Accept: application/json).

Implementation Details

Error Interceptor (src/app/core/interceptors/error.interceptor.ts):

```typescript
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const errorHandler = inject(ErrorHandlerService);
  return next(req).pipe(
    catchError((error: unknown) => {
      const apiError: ApiError = errorHandler.normalize(error);
      errorHandler.notify(apiError);
      return throwError(() => apiError);
    })
  );
};
```

Registration in src/app/app.config.ts:

```typescript
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(
      withFetch(),
      withInterceptors([errorInterceptor])
    ),
  ],
};
```

Testing Strategy:
- Write unit tests in src/app/core/interceptors/error.interceptor.spec.ts using HttpClient and HttpTestingController to test 400, 404, 500, and status 0 errors, asserting that throwError yields an ApiError instance.

### Pillar 4: Environment Configuration

Objectives
- Formalize an Environment type definition to enforce consistency between dev and prod environments.
- Provide environment settings through an InjectionToken rather than direct static file imports, enabling clean test isolation.

Design

Environment Interface (src/environments/environment.model.ts):

```typescript
export interface AppEnvironment {
  production: boolean;
  apiUrl: string;
  apiTimeoutMs?: number;
  retryAttempts?: number;
}
```

Update Environment Files:

src/environments/environment.development.ts:

```typescript
export const environment: AppEnvironment = {
  production: false,
  apiUrl: 'http://localhost:3000',
  apiTimeoutMs: 10000,
  retryAttempts: 1,
};
```

src/environments/environment.ts:

```typescript
export const environment: AppEnvironment = {
  production: true,
  apiUrl: '/api', // Or production API URL
  apiTimeoutMs: 15000,
  retryAttempts: 2,
};
```

Environment Injection Token (src/app/core/config/environment.token.ts):
- Provide ENVIRONMENT token in app.config.ts using { provide: ENVIRONMENT, useValue: environment }.
- In EmployeeService: private readonly env = inject(ENVIRONMENT); private readonly baseUrl = `${this.env.apiUrl}/employees`;.

### Pillar 5: Response Validation & Data Integrity

Objectives
- Ensure data arriving from HttpClient strictly matches the domain interface before entering application state.
- Protect against corrupted responses, missing fields, or contract drift in db.json / backend.

Alignment with employee.mapper.ts

Fix Existing Gap in employee.mapper.ts:

toEmployee(raw: unknown) currently omits inactiveReason. It must be updated to preserve inactiveReason if present:

```typescript
export function toEmployee(raw: unknown): Employee {
  if (!isEmployee(raw)) throw new TypeError('Invalid employee data structure');
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    departmentId: raw.departmentId,
    salary: raw.salary,
    status: raw.status,
    ...(raw.inactiveReason ? { inactiveReason: raw.inactiveReason } : {}),
  };
}
```

Enhance isEmployee to validate optional inactiveReason (e.g. raw['inactiveReason'] === undefined || typeof raw['inactiveReason'] === 'string').

Wire Validation into EmployeeService:

getAll():

```typescript
getAll(search = '', status: EmployeeStatusFilter = 'all'): Observable<Employee[]> {
  let params = new HttpParams();
  if (search) params = params.set('q', search);
  if (status !== 'all') params = params.set('status', status);
  return this.http.get<unknown[]>(this.baseUrl, { params }).pipe(
    map((items) => {
      if (!Array.isArray(items)) {
        throw new TypeError('Expected an array of employees from API');
      }
      return items.map(toEmployee);
    })
  );
}
```

getById(id: number):

```typescript
getById(id: number): Observable<Employee> {
  return this.http.get<unknown>(`${this.baseUrl}/${id}`).pipe(
    map(toEmployee)
  );
}
```

create() and update():
- Apply map(toEmployee) to ensure the returned created/updated entity adheres to the schema.

Validation Error Propagation:
- Any TypeError thrown in map(toEmployee) is caught by RxJS operator chains and can be intercepted by catchError or the error handler, displaying a clear "Response validation failure" rather than an unhandled UI render exception.

## 3. List of Files to Change

| File Path | Action | Rationale |
|---|---|---|
| src/app/features/employees/services/employee.service.ts | Modify | Add delete(), inject ENVIRONMENT token, and add runtime validation via map(toEmployee) on getAll, getById, create, and update. |
| src/app/features/employees/services/employee.service.spec.ts | Modify | Add full unit test suite using HttpTestingController covering getAll, getById, create, update, delete, and malformed response validation. |
| src/app/features/employees/models/employee.mapper.ts | Modify | Update isEmployee and toEmployee to handle optional inactiveReason without dropping it. |
| src/app/features/employees/models/employee.mapper.spec.ts | Modify | Add unit tests verifying inactiveReason mapping and validation. |
| src/app/core/models/api-error.ts | Modify | Expand ApiError interface with optional code, details, and timestamp. |
| src/app/core/services/error-handler.service.ts | Create | Central service to normalize HTTP errors, handle status codes, and manage notification state. |
| src/app/core/services/error-handler.service.spec.ts | Create | Unit tests for error normalization and dispatching. |
| src/app/core/interceptors/error.interceptor.ts | Create | Functional HTTP interceptor (HttpInterceptorFn) catching and routing errors. |
| src/app/core/interceptors/error.interceptor.spec.ts | Create | Unit tests verifying error interception and rethrow behavior. |
| src/app/core/config/environment.token.ts | Create | InjectionToken<AppEnvironment> for decoupling services from direct file imports. |
| src/environments/environment.model.ts | Create | TypeScript interface defining contract for environment configurations. |
| src/environments/environment.ts | Modify | Implement AppEnvironment contract with production settings. |
| src/environments/environment.development.ts | Modify | Implement AppEnvironment contract with development settings. |
| src/app/app.config.ts | Modify | Register withInterceptors([errorInterceptor]) in provideHttpClient and provide ENVIRONMENT token. |
| src/app/features/employees/pages/employee-list/employee-list.ts | Modify | Refactor vm$ error handling to consume typed ApiError instead of generic fallback message. |

## 4. Assumptions

Backend Server (json-server):
- Running npm run api executes json-server --watch db.json --port 3000.
- DELETE /employees/:id returns status 200 with {} (empty object) when successful, or 404 when the resource is missing.
- Text search uses ?q= and status filtering uses ?status=.

DTO Contracts:
- CreateEmployeeDto (Omit<Employee, 'id'>) is sufficient for create().
- update() in json-server via PUT replaces the entire record, whereas PATCH does partial updates. We assume PUT remains for full edits, but UpdateEmployeeDto should be supported if partial updates are needed.

UI Scope for Day 5:
- The primary scope is the service layer and supporting core infrastructure (interceptors, error handler, environment, mapper validation).
- While UI delete buttons or toast components are natural extensions, modifying UI components will be limited to what is needed to verify end-to-end service compatibility.

Angular Version:
- Angular 21.2.4 uses standalone APIs and functional interceptors (HttpInterceptorFn), avoiding legacy Class-based HttpInterceptor and HTTP_INTERCEPTORS tokens.

## 5. Risks and Mitigations

| Risk | Impact | Mitigation Strategy |
|---|---|---|
| Silent Dropping of Fields in Mapper | Data loss (e.g. inactiveReason being omitted upon reading/saving). | Update toEmployee in employee.mapper.ts to explicitly map inactiveReason and add test assertions. |
| Double Error Alerting | Interceptor notifications and component-level error displays (like form alerts) firing simultaneously. | Allow requests to opt out of global toast notifications via an HttpContextToken (e.g. SILENT_ERROR = new HttpContextToken(() => false)). |
| Breaking Existing vm$ Streams | Changing error types from generic objects to typed ApiError could break employee-list.ts or employee-form.ts. | Ensure ApiError.message is always a user-ready string, keeping component display logic simple (vm.message). |
| Runtime Validation Overhead or False Rejections | Strict schema validation in map(toEmployee) could throw if the backend adds new fields or returns string IDs. | Ensure isEmployee allows additional properties (duck typing) and gracefully converts IDs where safe, while throwing strictly on missing or invalid critical fields. |
| Vitest JIT / Linker Issues in Node Environment | Running tests directly via npx vitest failed earlier due to missing @angular/compiler JIT facade in headless Node. | Always execute tests through the configured Angular builder: npx ng test --watch=false. |

## 6. What We Are Unsure About (Open Questions)

1. Delete Confirmation UX: Should deletion in EmployeeList use an inline confirmation modal (using src/app/shared/ui/modal), an HTML5 window.confirm(), or an optimistic delete with an "Undo" toast?
2. Global Notification UI: Should the error interceptor trigger a visual Toast component immediately (requiring implementing src/app/shared/ui/toast), or only log and rethrow the formatted ApiError for callers to display?
3. Update Semantics (PUT vs. PATCH): EmployeeService.update currently takes CreateEmployeeDto and uses http.put. Should we switch to or also offer http.patch accepting UpdateEmployeeDto for partial updates?
4. Auth Interceptor Scope: src/app/core/auth/ and AuthService are present but currently empty shells. Should an authorization header interceptor (Bearer <token>) be stubbed out now, or deferred to an authentication module milestone?

---

## My decisions on the plan

Followed: delete() on the service, typed Environment model, functional error
interceptor, response validation through the mapper, fix for the dropped
inactiveReason field, HttpTestingController tests.

Changed: two injection tokens (API_BASE_URL and REQUEST_TIMEOUT_MS) instead of
one ENVIRONMENT token; added a timeout interceptor; a toApiError() function
instead of an ErrorHandlerService; one InvalidResponseError type for bad
response shapes; delete() returns http.delete<void> directly (the extra
map(() => undefined) adds nothing).

Rejected or deferred: global toast notifications and the lastError signal
(each screen already shows its own message, so they would duplicate);
ApiError extra fields code, details and timestamp (nothing reads them yet);
retryAttempts (retrying a POST can create duplicates, and nothing implements
it); HttpContextToken SILENT_ERROR (only needed with global toasts); 401/403
handling and an auth header interceptor (no auth until Day 7 and Day 16);
a modal for delete confirmation (used window.confirm for now, noted as less
accessible).

Not verified by me: the claim that running vitest directly failed earlier
with a missing JIT facade. I run tests through ng test --watch=false.

Answers to the AI's open questions: (1) window.confirm for now; (2) no global
toast, each screen shows its own message; (3) PUT with the full DTO, which
matches json-server; (4) deferred.