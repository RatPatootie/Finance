# Design

## Context

- `TodayList` rows have an edit button and a trash button.
- `WeekStrip` has ‹ › arrows and an `offset` signal.
- The home hero is a `section.summary` inside `home.page`.
- iOS Safari is the main target. No gesture library is in the bundle.

## Goals / Non-Goals

**Goals:**
- Three swipes that feel native, with no new dependency.
- Taps and vertical scrolling keep working.

**Non-Goals:**
- Swipe to edit.
- Long-press menus.
- Vertical swipes.

## Decisions

1. **One `appSwipe` directive** on pointer events.
   - It tracks `dx/dy` from `pointerdown` and decides the axis after 10 px: if `|dy| > |dx|` it lets the page scroll and stops tracking.
   - On a horizontal drag it sets `touch-action: pan-y` on the host, so the browser still scrolls vertically.
   - It emits `swipeMove(dx)` while dragging and `swipe('left' | 'right')` on release past a threshold (a fraction of the width or a minimum in px, set by the user of the directive). Otherwise it emits `swipeCancel`.
   - A click that follows a real drag is suppressed, so a swipe never also taps.
   - *Alternative:* HammerJS. Rejected: an extra dependency and size for three gestures.
2. **Row delete.**
   - Each row gets a sliding inner element that follows `swipeMove` (`translateX`, left only) over a red layer with a trash icon.
   - The threshold is a third of the width. On a swipe the row animates out and calls the existing `remove` output, so the page's soft delete and Undo are reused.
   - The trash button stays for accessibility.
3. **Week strip:** `swipe('left')` calls `next()` and `swipe('right')` calls `previous()`, with an 48 px threshold.
4. **Budget card.**
   - The hero moves into a `budget-card` component with front and back faces (CSS 3D, `rotateY(180deg)`, `backface-visibility: hidden`).
   - It flips on a swipe (48 px) or a click. A `prefers-reduced-motion` query turns the transition off.
   - The front keeps the current content and test ids. The back reads a `periodSummary` computed in `BudgetService` from the carry-over walk.
   - `aria-pressed` and a label tell screen readers which side is shown.
5. **Files:** each component and the directive follow frontend/CLAUDE.md (separate `.html`/`.scss` when over the limits).

## Risks / Trade-offs

- [A swipe on a row may fight with the page's vertical scroll] → The 10 px axis lock and `pan-y` keep vertical scrolling native.
- [Accidental deletes] → The threshold is a third of the width, and Undo is offered for 6 s.
- [Flip by tap conflicts with buttons on the card] → The share and balance prompts stop propagation, so they keep opening Settings.
