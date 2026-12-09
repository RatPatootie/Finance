# Spec Delta

## Purpose

Lets the user add their salary when it really arrives — on time, early or late, in the expected or a different amount — so the balance and the budget period match reality.

## ADDED Requirements

### Requirement: Salary prompt on payday
From a scheduled payday on or after the day salaries need confirming, while no salary has been added for that payday, the home screen SHALL show a salary prompt with "Add" and "Not yet". A day past the end of a short month SHALL count as that month's last day. The prompt SHALL NOT be shown before the payday.

#### Scenario: Payday
- **GIVEN** the payday is 25 and no salary has been added for 25 December
- **WHEN** the user opens the app on 2026-12-25
- **THEN** the home screen shows "Payday — did your salary arrive?" with "Add" and "Not yet"

#### Scenario: Before payday
- **GIVEN** the payday is 25
- **WHEN** the user opens the app on 2026-12-24
- **THEN** no salary prompt is shown

#### Scenario: Salary already added early
- **GIVEN** the salary for 25 December was added on 23 December
- **WHEN** the user opens the app on 2026-12-25
- **THEN** no salary prompt is shown

#### Scenario: Payday 31 in February
- **GIVEN** the payday is 31
- **WHEN** the user opens the app on 2027-02-28
- **THEN** the salary prompt is shown

### Requirement: Adding the salary
"Add" SHALL open the amount keypad pre-filled with the monthly income. The amount SHALL be editable under the usual amount rules. Saving SHALL add a salary of that amount, received today, for the pending payday. The balance SHALL grow by the amount, and a new budget period SHALL start today. A message with Undo SHALL confirm it.

#### Scenario: On time
- **GIVEN** the balance is 2 000,00 ₴, the monthly income is 30 000,00 ₴ and today is the payday
- **WHEN** the user taps "Add" and saves 30 000,00 ₴
- **THEN** the balance is 32 000,00 ₴ and a new budget period starts today

#### Scenario: Different amount
- **WHEN** the user changes the pre-filled 30 000,00 ₴ to 33 500,00 ₴ and saves
- **THEN** the balance grows by 33 500,00 ₴

#### Scenario: Late
- **GIVEN** the payday was 25 December and no salary has been added
- **WHEN** the user adds it on 27 December
- **THEN** the balance grows from 27 December, and the new period starts on 27 December

#### Scenario: Undo
- **WHEN** the user adds the salary and taps Undo
- **THEN** the balance and the period are as before, and the prompt comes back

#### Scenario: Zero amount
- **WHEN** the user clears the amount
- **THEN** saving is disabled

#### Scenario: No income set
- **GIVEN** the monthly income is 0
- **WHEN** the user taps "Add"
- **THEN** the keypad opens empty, and the user must enter an amount

### Requirement: Salary reminder setting
The Budget page SHALL have a "Salary reminder" setting with the choices "Every day" and "Once", defaulting to "Every day". With "Every day", after "Not yet" the prompt SHALL be shown again on each later day until the salary is added or the next payday comes. With "Once", the prompt SHALL be shown only on the first day the app is opened on or after the payday. The prompt SHALL be shown at most once a day.

#### Scenario: Every day
- **GIVEN** the reminder is "Every day" and the user tapped "Not yet" on 25 December
- **WHEN** the user opens the app on 26 December
- **THEN** the salary prompt is shown again

#### Scenario: Not twice a day
- **GIVEN** the user tapped "Not yet" this morning
- **WHEN** the user opens the app again the same day
- **THEN** the prompt is not shown

#### Scenario: Once
- **GIVEN** the reminder is "Once" and the user tapped "Not yet" on 25 December
- **WHEN** the user opens the app on 26 December
- **THEN** no prompt is shown, and the salary can still be added from the Budget page

#### Scenario: App not opened on payday
- **GIVEN** the reminder is "Once" and the payday was 25 December
- **WHEN** the user first opens the app on 27 December
- **THEN** the prompt is shown that day

### Requirement: Adding the salary early
The Budget page SHALL have a "Salary arrived early" control that adds the salary for the next scheduled payday today, through the same keypad as the prompt. Once it is added, that payday SHALL show no prompt. The control SHALL be unavailable when the next payday's salary is already added. When a payday has passed without a salary, the control SHALL add that late salary instead, labelled "Add salary".

#### Scenario: Two days early
- **GIVEN** the payday is 25 and today is 23 December
- **WHEN** the user taps "Salary arrived early" and saves 30 000,00 ₴
- **THEN** the balance grows today, a new period starts on 23 December, and no prompt appears on 25 December

#### Scenario: Already added
- **GIVEN** the salary for 25 December was added on 23 December
- **WHEN** the Budget page is shown on 24 December
- **THEN** "Salary arrived early" is unavailable, with the note "Added on 23 Dec"

#### Scenario: Late from Settings
- **GIVEN** the payday 25 December passed without a salary, and the reminder is "Once"
- **WHEN** the user opens the Budget page on 28 December
- **THEN** the control reads "Add salary" and adds the salary for 25 December, received today

### Requirement: Correcting the last salary
The Budget page SHALL show the last added salary's amount and date, or "None yet". Tapping it SHALL let the user change its amount or remove it. Changes SHALL update the balance, and removing it SHALL also make its payday pending again.

#### Scenario: Fix the amount
- **GIVEN** the last salary is 30 000,00 ₴ on 25 December
- **WHEN** the user changes it to 29 500,00 ₴
- **THEN** the balance drops by 500,00 ₴

#### Scenario: Remove by mistake
- **GIVEN** the salary for 25 December was added on 23 December by mistake
- **WHEN** the user removes it on 24 December
- **THEN** the balance and the period are as if it had never been added, and on 25 December the prompt is shown

### Requirement: Salaries are stored offline
Salaries SHALL be stored on the device with an id, the amount in kopecks, the day received, the payday they belong to, created-at and updated-at timestamps, and a deleted flag, and SHALL survive restarts, upgrades and working offline.

#### Scenario: Survives restart offline
- **GIVEN** the user added a salary while offline
- **WHEN** the app is closed and reopened offline
- **THEN** the balance still includes it
