import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { ExportPeriodSheet } from './export-period.sheet';

describe('ExportPeriodSheet', () => {
  it('lists the periods and returns the one tapped', () => {
    const dismiss = vi.fn();
    const periods = [
      { id: 'current', label: 'This period (25 Nov – 24 Dec)', range: { from: '2026-11-25', to: '2026-12-24' } },
      { id: 'all', label: 'All time', range: { from: '2026-11-20', to: '2026-12-09' } },
    ];
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_BOTTOM_SHEET_DATA, useValue: periods },
        { provide: MatBottomSheetRef, useValue: { dismiss } },
      ],
    });
    const fixture = TestBed.createComponent(ExportPeriodSheet);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect([...el.querySelectorAll('.period')].map((b) => b.textContent!.trim())).toEqual(periods.map((p) => p.label));
    el.querySelector<HTMLButtonElement>('[data-testid="period-all"]')!.click();
    expect(dismiss).toHaveBeenCalledWith(periods[1]);
  });
});
