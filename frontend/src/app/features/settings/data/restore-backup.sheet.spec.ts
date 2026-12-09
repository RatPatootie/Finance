import { TestBed } from '@angular/core/testing';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MergePlan } from '../../../core/backup/backup';
import { RestoreBackupSheet } from './restore-backup.sheet';

describe('RestoreBackupSheet', () => {
  function render(plan: Partial<MergePlan>) {
    const dismiss = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_BOTTOM_SHEET_DATA, useValue: { added: 0, updated: 0, skipped: 0, ...plan } },
        { provide: MatBottomSheetRef, useValue: { dismiss } },
      ],
    });
    const fixture = TestBed.createComponent(RestoreBackupSheet);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const q = (id: string) => el.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
    return { el, q, dismiss };
  }

  it('shows the counts and the note, and restores on confirm', () => {
    const { el, q, dismiss } = render({ added: 1, updated: 1, skipped: 1 });
    expect([q('restore-new'), q('restore-updated'), q('restore-skipped')].map((e) => e.textContent!.trim())).toEqual(['1', '1', '1']);
    expect(el.textContent).toContain('Newer data on this phone is kept');
    q('restore-confirm').click();
    expect(dismiss).toHaveBeenCalledWith(true);
  });

  it('Cancel dismisses without restoring', () => {
    const { q, dismiss } = render({ added: 3 });
    q('restore-cancel').click();
    expect(dismiss).toHaveBeenCalledWith(false);
  });

  it('nothing to restore disables Restore', () => {
    const { el, q } = render({ skipped: 5 });
    expect((q('restore-confirm') as HTMLButtonElement).disabled).toBe(true);
    expect(el.textContent).toContain('already on this phone');
  });
});
