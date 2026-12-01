import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { generateEmployees } from './lab-data';
import { perfCounter } from './perf-counter';
import { PerfList } from './perf-list';

const INITIAL_ROWS = 2000;
const ROW_COUNTS: readonly number[] = [500, 2000, 5000, 10000];

interface Result {
  run: number;
  version: string;
  scenario: string;
  rows: number;
  ms: number;
  calls: number;
  added: number;
  removed: number;
  clockTicks: number;
}

// Resolves after the browser has painted the next frame.
const nextFrame = (): Promise<void> =>
  new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

@Component({
  selector: 'app-lab-page',
  imports: [PerfList, DatePipe],
  templateUrl: './lab-page.html',
  styleUrl: './lab-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabPage {
  private readonly destroyRef = inject(DestroyRef);
  private readonly listHost = viewChild.required<ElementRef<HTMLElement>>('listHost');

  protected readonly rowCount = signal(INITIAL_ROWS);
  protected readonly employees = signal(generateEmployees(INITIAL_ROWS));
  protected readonly selectedId = signal<number | null>(null);
  protected readonly ticks = signal(0);
  protected readonly now = signal(Date.now());
  protected readonly version = signal('baseline');
  protected readonly running = signal(false);
  protected readonly results = signal<Result[]>([]);

  // Plain fields on purpose: they are read after an action, and must not trigger rendering themselves.
  private added = 0;
  private removed = 0;
  private clockTicks = 0;
  private runNumber = 0;
  private clockTimer: ReturnType<typeof setInterval> | undefined;
  private readonly observer = new MutationObserver((records) => this.countMutations(records));

  constructor() {
    afterNextRender(() => {
      this.observer.observe(this.listHost().nativeElement, { childList: true, subtree: true });
    });
    this.destroyRef.onDestroy(() => {
      this.observer.disconnect();
      this.stopClock();
    });
  }

  protected setRowCount(value: string): void {
    const count = Number(value);
    if (!ROW_COUNTS.includes(count)) return;
    this.rowCount.set(count);
    this.employees.set(generateEmployees(count));
    this.selectedId.set(null);
  }

  protected refreshData(): void {
    void this.measure('Refresh data (new objects, same ids)', () =>
      this.employees.set(generateEmployees(this.rowCount())),
    );
  }

  protected extraTick(): void {
    void this.measure('One extra change-detection tick', () => this.ticks.update((n) => n + 1));
  }

  protected selectNext(): void {
    void this.measure('Select next row (list input changes)', () =>
      this.selectedId.update((id) => ((id ?? 0) % this.rowCount()) + 1),
    );
  }

  protected runClock(): void {
    void this.measure('Clock ticking for 3 s', () => this.startClock(), 3000).then(() =>
      this.stopClock(),
    );
  }

  protected clearResults(): void {
    this.results.set([]);
    this.runNumber = 0;
  }

  protected async copyResults(): Promise<void> {
    const header = [
      '| # | Version | Scenario | Rows | Time (ms) | Expensive calls | DOM nodes added | DOM nodes removed | Clock ticks |',
      '|---|---|---|---|---|---|---|---|---|',
    ];
    const lines = this.results().map(
      (r) =>
        `| ${r.run} | ${r.version} | ${r.scenario} | ${r.rows} | ${r.ms} | ${r.calls} | ${r.added} | ${r.removed} | ${r.clockTicks || '—'} |`,
    );
    await navigator.clipboard.writeText([...header, ...lines].join('\n'));
  }

  // Runs one action and records: time to the next paint, expensive calls, DOM nodes added/removed.
  private async measure(scenario: string, action: () => void, waitMs = 0): Promise<void> {
    if (this.running()) return;
    this.running.set(true);
    await nextFrame(); // let the "running" state render before measuring

    this.countMutations(this.observer.takeRecords());
    this.added = 0;
    this.removed = 0;
    this.clockTicks = 0;
    perfCounter.expensiveCalls = 0;

    const start = performance.now();
    action();
    await nextFrame();
    if (waitMs > 0) await delay(waitMs);
    const ms = Math.round(performance.now() - start);

    this.countMutations(this.observer.takeRecords());
    const result: Result = {
      run: ++this.runNumber,
      version: this.version(),
      scenario,
      rows: this.rowCount(),
      ms,
      calls: perfCounter.expensiveCalls,
      added: this.added,
      removed: this.removed,
      clockTicks: this.clockTicks,
    };
    this.running.set(false);
    this.results.update((all) => [...all, result]);
  }

  private startClock(): void {
    this.clockTimer = setInterval(() => {
      this.clockTicks++;
      this.now.set(Date.now());
    }, 100);
  }

  private stopClock(): void {
    if (this.clockTimer !== undefined) clearInterval(this.clockTimer);
    this.clockTimer = undefined;
  }

  private countMutations(records: MutationRecord[]): void {
    for (const record of records) {
      this.added += record.addedNodes.length;
      this.removed += record.removedNodes.length;
    }
  }
}
