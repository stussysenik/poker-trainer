# design-system

Tokens, themes and primitives.

## Requirement: one source for visual values

### Scenario: a screen is written

- **GIVEN** any screen
- **WHEN** it sets spacing, type, radius, motion or colour
- **THEN** the value comes from a token or a semantic role
- **AND** literal hex values and pixel paddings appear only in the token file

## Requirement: light and dark are the same design

### Scenario: switching appearance

- **GIVEN** the app in light appearance
- **WHEN** appearance changes to dark or to system
- **THEN** every screen keeps its hierarchy, contrast and separation
- **AND** the choice survives a relaunch

## Requirement: components are restyleable

### Scenario: a different brand

- **GIVEN** the primitives
- **WHEN** tokens and roles are replaced
- **THEN** screens pick up the change without component edits
- **AND** no component owns a private colour or spacing decision

## Requirement: controls work for a keyboard, a mouse and a thumb

### Scenario: activation

- **GIVEN** a focused button on web
- **WHEN** Enter or Space is pressed
- **THEN** it activates exactly once
- **AND** its focus state is visible
- **AND** a disabled control is not signalled by colour alone
