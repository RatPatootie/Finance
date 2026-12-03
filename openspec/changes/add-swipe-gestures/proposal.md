# Proposal

## Why

The app is used one-handed on an iPhone, and swipes are the natural gestures there: swipe a row away to delete it, swipe the week strip to change weeks, and swipe the budget card to see more.

## What Changes

Frontend only. No stored data changes.

- **Swipe to delete.** Swiping a list row from right to left past a threshold deletes it, with the same Undo as the trash button. The row slides with the finger and shows a red delete area behind it. Below the threshold it snaps back. The trash button stays.
- **Swipe the week strip.** Swiping left shows the next week (not past the current week), and swiping right shows the previous one, the same as the ‹ › arrows.
- **Flip the budget card.** Swiping the balance card left or right, or tapping it, flips it over. The back covers the pay period (payday to payday, no dates): days to payday, a time bar against a money bar with a one-line pace verdict, the top three categories, and frozen money. Flipping again shows the front. The app always opens on the front.
- **Motion.** The card flip is a 3D turn that follows the finger and turns the way it was swiped; the new week slides in from its side while the days follow the finger. With reduced motion, both cross-fade instead. Vertical scrolling keeps working: a gesture that is mostly vertical is left to the page.
- **Surfaces.** The budget card and the week strip each sit on their own tinted surface, and the Settings button has its own row so the card can't cover it.

## Capabilities

### New Capabilities
- `budget-card`: the flippable balance card and its period summary on the back.

### Modified Capabilities
- `expense-entry`: adds swiping a row to delete, alongside "Delete with undo".
- `week-overview`: adds swiping to switch weeks, alongside "Switching weeks".

## Impact

- **New code:**
  - a small `swipe` directive (pointer events, a horizontal threshold, a vertical lock);
  - a `budget-card` component built from the home hero (front and back).
- **Changed code:** `today-list` (swipeable rows), `week-strip` (swipe), `home.page` (uses the card), specs.
- **Requires** `carry-over-daily-budget` for the daily limits and budget spending used on the back of the card.
- **Size:** no new dependencies, so the bundle grows only by the new code.
