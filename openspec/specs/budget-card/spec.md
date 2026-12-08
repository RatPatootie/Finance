# budget-card Specification

## Purpose

Lets the user flip the home screen's balance card to see a summary of the current budget period without leaving the home screen.

## Requirements

### Requirement: Flipping the budget card
The card SHALL sit on a tinted surface. Swiping it horizontally past a threshold, or tapping it, SHALL flip it to the other side with a 3D turn that follows the finger while dragging and turns the way it was swiped. A short drag SHALL spring back. The app SHALL open on the front. With reduced motion the sides SHALL cross-fade instead. A mostly vertical gesture SHALL scroll the page.

#### Scenario: Swipe to the back and back again
- **GIVEN** the home screen shows the front of the card
- **WHEN** the user swipes the card left
- **THEN** the back with the period summary is shown
- **AND WHEN** the user swipes it again
- **THEN** the front is shown

#### Scenario: Tap also flips
- **WHEN** the user taps the card
- **THEN** it flips to the other side

#### Scenario: Vertical scroll is not a flip
- **WHEN** the user drags mostly up or down over the card
- **THEN** the page scrolls and the card does not flip

### Requirement: Pay period on the back
The back of the card SHALL cover the pay period: from the latest payday up to the day before the next one, with no dates shown. It SHALL show the days left until payday, a time bar and a money bar comparing how much of the pay period has passed with how much of its budget is spent, and one line saying how far spending is under or over pace.

#### Scenario: Under pace
- **GIVEN** the payday is 25, today is 2026-12-04 (10 days of a 30-day pay period passed), the pay-period budget is 11 690,16 ₴ and 2 000,00 ₴ was spent
- **WHEN** the back of the card is shown
- **THEN** it reads "21 days to payday", the time bar is a third full, the money bar is about 17 % full
- **AND** it says spending is under pace by the limits so far minus 2 000,00 ₴

#### Scenario: Payday today
- **GIVEN** the payday is 25 and today is 2026-11-25
- **WHEN** the back of the card is shown
- **THEN** a new pay period starts today and it reads "30 days to payday"

### Requirement: Where the money went
The back of the card SHALL list the top three categories by budget spending in the pay period, each with its amount and a bar relative to the largest, and the frozen total. Without a daily share it SHALL show the days to payday, the categories and frozen money, and a prompt to set the share instead of the bars and the pace line.

#### Scenario: Top categories
- **GIVEN** in the pay period 1 200,00 ₴ went on Food, 500,00 ₴ on Transport, 300,00 ₴ on Fun and 100,00 ₴ on Health
- **WHEN** the back of the card is shown
- **THEN** it lists Food, Transport and Fun in that order, with Food's bar full

#### Scenario: No daily share
- **GIVEN** no daily share is set
- **WHEN** the back of the card is shown
- **THEN** it shows the days to payday, the top categories, the frozen total and a prompt to set the daily share
