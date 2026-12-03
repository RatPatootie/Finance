# Tasks

All work is in `frontend/`. Requires `carry-over-daily-budget`. Follow `frontend/CLAUDE.md`.

## 1. Gesture

- [x] 1.1 Add the `appSwipe` directive: axis lock after 10 px, `swipeMove`, `swipe` past the threshold, `swipeCancel`, and suppressing the click after a drag. Verify specs with synthetic pointer events for left, right, short, vertical and click-after-drag.

## 2. Uses

- [x] 2.1 Make day-list rows swipe to delete (follow the finger, red layer, a third of the width, snap back). Verify specs for every "Swipe a row to delete" scenario, and that delete then Undo works from a swipe.
- [x] 2.2 Make the week strip swipe to switch weeks. Verify specs for both "Swipe the week strip" scenarios.
- [x] 2.3 Add `budget-card` (front = current hero, back = period summary, flip on swipe or tap, no animation with reduced motion) and a `periodSummary` in `BudgetService`. Verify specs for every `budget-card` scenario, and that the prompts on the card still open Settings.

## 3. Integration checks

- [x] 3.1 Run `npm test -- --watch=false` and `npm run build`. Verify both pass with no new warnings.
- [x] 3.2 In a production build at 375×812 with touch emulation, check each swipe, that vertical scrolling still works over the list and the card, and reduced motion, in light and dark.
- [x] 3.3 Update the README features and verify that they match the app.

## 4. Pay-period back

- [x] 4.1 Replace the back with the pay period (latest payday to the day before the next): days to payday, a time bar and a money bar, the pace line, the top three categories and frozen money, with no dates. Verify specs for every "Pay period on the back" and "Where the money went" scenario.

## 5. Motion and surfaces

- [x] 5.1 Give the card faces a tinted surface; make the flip follow the finger, turn the way it was swiped and spring back on a short drag; cross-fade with reduced motion. Verify specs that two swipes the same way come back to the front and a swipe back the other way turns back.
- [x] 5.2 Put the week strip on a panel; make the days follow the finger (with resistance toward the future) and slide the new week in from its side; fade with reduced motion. Verify specs for the slide direction.
- [x] 5.3 Move the Settings button into its own row with a filled 48 px target, so the card no longer covers it.

## Workflow follow-up

- Review with the user before committing.
