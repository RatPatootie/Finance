import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { of, Subject } from 'rxjs';
import { BudgetService } from '../../core/budget/budget.service';
import { CLOCK } from '../../core/date/clock';
import { TodayService } from '../../core/date/today.service';
import { CategoryRepository } from '../../core/db/category.repository';
import { FinanceDb } from '../../core/db/finance-db';
import { SalaryRepository } from '../../core/db/salary.repository';
import { SettingsRepository } from '../../core/db/settings.repository';
import { provideTestDb, until } from '../../core/db/testing';
import { Toast } from '../../core/ui/toast';
import { AmountSheet } from '../settings/amount.sheet';
import { SalaryFlow } from './salary-flow';
import { SalaryPromptSheet } from './salary-prompt.sheet';

describe('SalaryFlow', () => {
  let now: Date;
  let db: FinanceDb;
  let answers: unknown[];
  let open: ReturnType<typeof vi.fn>;
  let undo: Subject<void>;
  let toast: { show: ReturnType<typeof vi.fn> };

  async function setup(remindDaily = true) {
    window.localStorage.removeItem('finance.salaryPrompt');
    now = new Date('2026-12-20T08:00:00Z');
    const test = provideTestDb();
    db = test.db;
    answers = [];
    open = vi.fn(() => ({ afterDismissed: () => of(answers.shift()) }));
    undo = new Subject<void>();
    toast = { show: vi.fn(() => ({ onAction: () => undo.asObservable() })) };
    TestBed.configureTestingModule({
      providers: [
        ...test.providers,
        { provide: CLOCK, useValue: () => now },
        { provide: MatBottomSheet, useValue: { open } },
        { provide: Toast, useValue: toast },
      ],
    });
    await TestBed.inject(CategoryRepository).seedDefaultsIfEmpty();
    const settings = TestBed.inject(SettingsRepository);
    await settings.setMonthlyIncome(3_000_000);
    await settings.setPayday(25);
    await settings.setDailyShare(40);
    await settings.setBalance(200_000);
    if (!remindDaily) await settings.setSalaryRemindDaily(false);
    const budget = TestBed.inject(BudgetService);
    const flow = TestBed.inject(SalaryFlow);
    const goTo = async (iso: string, pending: string | null) => {
      now = new Date(iso);
      TestBed.inject(TodayService).refresh();
      await until(
        () => {
          TestBed.tick();
          return budget.pendingPayday() === pending && budget.budget() !== undefined;
        },
        (ok) => ok,
      );
    };
    const balance = (value: number) =>
      until(
        () => {
          TestBed.tick();
          return budget.budget()?.balance;
        },
        (b) => b === value,
      );
    return { flow, budget, goTo, balance };
  }

  const prompts = () => open.mock.calls.filter(([c]) => c === SalaryPromptSheet).length;

  it('shows no prompt before the payday', async () => {
    const { flow, goTo } = await setup();
    await goTo('2026-12-24T08:00:00Z', null);
    await flow.promptIfDue();
    expect(open).not.toHaveBeenCalled();
  });

  it('on payday, Add with the pre-filled income raises the balance and starts a new period today', async () => {
    const { flow, budget, goTo, balance } = await setup();
    await goTo('2026-12-25T08:00:00Z', '2026-12-25');
    answers = ['add', 3_000_000];
    await flow.promptIfDue();
    expect(open.mock.calls[0][0]).toBe(SalaryPromptSheet);
    expect(open.mock.calls[1][0]).toBe(AmountSheet);
    expect(open.mock.calls[1][1].data).toMatchObject({ kopecks: 3_000_000 });
    expect(open.mock.calls[1][1].data.max).toBeGreaterThan(0);
    await balance(3_200_000);
    expect(budget.periodStartOf('2026-12-25')).toBe('2026-12-25');
    expect(toast.show).toHaveBeenCalledWith(expect.stringMatching(/^Salary added: 30\s000,00\s₴$/u), 'Undo', expect.any(Number));
  });

  it('adds a different amount', async () => {
    const { flow, goTo, balance } = await setup();
    await goTo('2026-12-25T08:00:00Z', '2026-12-25');
    answers = ['add', 3_350_000];
    await flow.promptIfDue();
    await balance(3_550_000);
  });

  it('adds a late salary received today for the payday that passed', async () => {
    const { flow, budget, goTo } = await setup();
    await goTo('2026-12-27T08:00:00Z', '2026-12-25');
    answers = ['add', 3_000_000];
    await flow.promptIfDue();
    const stored = await db.salaries.toArray();
    expect(stored).toMatchObject([{ date: '2026-12-27', forPayday: '2026-12-25' }]);
    await until(
      () => {
        TestBed.tick();
        return budget.periodStartOf('2026-12-27');
      },
      (d) => d === '2026-12-27',
    );
  });

  it('Undo removes the salary and brings the prompt back', async () => {
    const { flow, goTo, balance } = await setup();
    await goTo('2026-12-25T08:00:00Z', '2026-12-25');
    answers = ['add', 3_000_000];
    await flow.promptIfDue();
    await balance(3_200_000);
    await goTo('2026-12-25T08:00:00Z', null);
    undo.next();
    await balance(200_000);
    await goTo('2026-12-25T08:00:00Z', '2026-12-25');
    await flow.promptIfDue();
    expect(prompts()).toBe(2);
  });

  it('opens the keypad empty when no income is set', async () => {
    const { flow, goTo } = await setup();
    const settings = TestBed.inject(SettingsRepository);
    await settings.setMonthlyIncome(0);
    await until(
      () => {
        TestBed.tick();
        return settings.settings()?.monthlyIncomeKopecks;
      },
      (v) => v === 0,
    );
    await goTo('2026-12-25T08:00:00Z', '2026-12-25');
    answers = ['add', undefined];
    await flow.promptIfDue();
    expect(open.mock.calls[1][1].data).toMatchObject({ kopecks: null });
    expect(await db.salaries.count()).toBe(0);
  });

  it('Not yet with Every day: prompts again the next day, but not twice the same day', async () => {
    const { flow, goTo } = await setup();
    await goTo('2026-12-25T08:00:00Z', '2026-12-25');
    await flow.promptIfDue();
    await flow.promptIfDue();
    expect(prompts()).toBe(1);
    await goTo('2026-12-26T08:00:00Z', '2026-12-25');
    await flow.promptIfDue();
    expect(prompts()).toBe(2);
  });

  it('Not yet with Once: no prompt the next day', async () => {
    const { flow, goTo } = await setup(false);
    await goTo('2026-12-25T08:00:00Z', '2026-12-25');
    await flow.promptIfDue();
    await goTo('2026-12-26T08:00:00Z', '2026-12-25');
    await flow.promptIfDue();
    expect(prompts()).toBe(1);
  });

  it('with Once, prompts on the first open after the payday', async () => {
    const { flow, goTo } = await setup(false);
    await goTo('2026-12-27T08:00:00Z', '2026-12-25');
    await flow.promptIfDue();
    expect(prompts()).toBe(1);
  });

  it('no prompt on payday when the salary was added early', async () => {
    const { flow, goTo } = await setup();
    await goTo('2026-12-23T08:00:00Z', null);
    answers = [3_000_000];
    await flow.add('2026-12-25');
    await goTo('2026-12-25T08:00:00Z', null);
    await flow.promptIfDue();
    expect(prompts()).toBe(0);
  });

  it('edits the amount and removes a salary', async () => {
    const { flow, goTo, balance } = await setup();
    await goTo('2026-12-25T08:00:00Z', '2026-12-25');
    answers = [3_000_000];
    await flow.add('2026-12-25');
    await balance(3_200_000);
    const [s] = await db.salaries.toArray();
    answers = [2_950_000];
    await flow.editAmount(s.id, s.amountKopecks);
    await balance(3_150_000);
    await flow.remove(s.id);
    await balance(200_000);
    expect(TestBed.inject(SalaryRepository).salaries()).toBeDefined();
  });
});
