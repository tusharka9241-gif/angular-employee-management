import { TestBed } from '@angular/core/testing';
import { generateEmployees } from './lab-data';
import { perfCounter } from './perf-counter';
import { PerfList } from './perf-list';

describe('PerfList', () => {
  async function create(rows = 3) {
    await TestBed.configureTestingModule({ imports: [PerfList] }).compileComponents();
    const fixture = TestBed.createComponent(PerfList);
    perfCounter.expensiveCalls = 0;
    fixture.componentRef.setInput('employees', generateEmployees(rows));
    await fixture.whenStable();
    return fixture;
  }

  it('renders one row per employee', async () => {
    const fixture = await create(3);
    expect(fixture.nativeElement.querySelectorAll('li').length).toBe(3);
  });

  it('computes the salary band once per row, not again when only the selection changes', async () => {
    const fixture = await create(3);
    expect(perfCounter.expensiveCalls).toBe(3);

    fixture.componentRef.setInput('selectedId', 2);
    await fixture.whenStable();
    expect(perfCounter.expensiveCalls).toBe(3);
  });

  it('keeps the same DOM nodes when the data is refreshed with new objects', async () => {
    const fixture = await create(3);
    const firstRow = fixture.nativeElement.querySelector('li');

    fixture.componentRef.setInput('employees', generateEmployees(3));
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('li')).toBe(firstRow);
  });

  it('highlights only the selected row', async () => {
    const fixture = await create(3);
    fixture.componentRef.setInput('selectedId', 2);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('li.selected').length).toBe(1);
  });
});
