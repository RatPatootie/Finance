# Spec Delta

## MODIFIED Requirements

### Requirement: Today's budget bar
When a daily limit is set, the home screen SHALL show under the "left today" line a thin bar of how much of today's available amount is used, with no visible text; screen readers SHALL hear the spent amount and the available amount. The bar SHALL fill in proportion to today's budget spending, capped at full, in the status colour (so it is full and red once the available amount is exceeded or when it is 0 or less). Without a daily limit there SHALL be no bar.

#### Scenario: Part of the limit used
- **GIVEN** today's available amount is 400,00 ₴ and 150,00 ₴ was spent today
- **WHEN** the home screen is shown
- **THEN** the bar is 37,5 % full and green, with no text beside it

#### Scenario: Over the limit
- **GIVEN** today's available amount is 400,00 ₴ and 520,00 ₴ was spent today
- **WHEN** the home screen is shown
- **THEN** the bar is full and red

#### Scenario: No daily share
- **GIVEN** no daily share is set
- **WHEN** the home screen is shown
- **THEN** no bar is shown

#### Scenario: Carried-over money widens the bar's range
- **GIVEN** the daily limit is 400,00 ₴ and 200,00 ₴ was carried over from yesterday
- **WHEN** 300,00 ₴ is spent today
- **THEN** the bar is 50 % full
