import { PromptStore, shouldPrompt } from './salary-prompt-state';

describe('shouldPrompt', () => {
  it('prompts on the first open on or after the payday', () => {
    expect(shouldPrompt('2026-12-25', '2026-12-25', true, null)).toBe(true);
    expect(shouldPrompt('2026-12-25', '2026-12-27', false, null)).toBe(true);
  });

  it('never prompts without a pending payday', () => {
    expect(shouldPrompt(null, '2026-12-24', true, null)).toBe(false);
  });

  it('prompts at most once a day', () => {
    expect(shouldPrompt('2026-12-25', '2026-12-25', true, { forPayday: '2026-12-25', lastShownDay: '2026-12-25' })).toBe(false);
  });

  it('with Every day, prompts again on a later day', () => {
    expect(shouldPrompt('2026-12-25', '2026-12-26', true, { forPayday: '2026-12-25', lastShownDay: '2026-12-25' })).toBe(true);
  });

  it('with Once, does not prompt again for the same payday', () => {
    expect(shouldPrompt('2026-12-25', '2026-12-26', false, { forPayday: '2026-12-25', lastShownDay: '2026-12-25' })).toBe(false);
  });

  it('prompts for a new payday even after Once', () => {
    expect(shouldPrompt('2027-01-25', '2027-01-25', false, { forPayday: '2026-12-25', lastShownDay: '2026-12-25' })).toBe(true);
  });
});

describe('PromptStore', () => {
  it('remembers and forgets the last prompt, and survives a broken value', () => {
    const storage = window.localStorage;
    const store = new PromptStore(storage);
    store.markShown('2026-12-25', '2026-12-26');
    expect(store.read()).toEqual({ forPayday: '2026-12-25', lastShownDay: '2026-12-26' });
    store.reset();
    expect(store.read()).toBeNull();
    storage.setItem('finance.salaryPrompt', '{oops');
    expect(store.read()).toBeNull();
    store.reset();
  });
});
