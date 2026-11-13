# lessons

Short structured lessons with steps, a glossary and completion.

## Requirement: a lesson is a linear sequence of steps

### Scenario: advancing and going back

- **GIVEN** a lesson on step 2 of 5
- **WHEN** the learner presses back
- **THEN** the player returns to the step they came from
- **AND** progress is shown as "step n of m"

### Scenario: the end

- **GIVEN** the last step
- **WHEN** the learner continues
- **THEN** the lesson is marked complete for that learner
- **AND** the completion is persisted

## Requirement: a glossary can be opened without losing the step

### Scenario: lookup and return

- **GIVEN** a lesson with a glossary
- **WHEN** the learner opens the glossary and closes it
- **THEN** they are returned to the same step of the same lesson

## Requirement: content is data

### Scenario: adding a lesson

- **GIVEN** a new entry in the lesson content
- **WHEN** the app renders the lesson list and player
- **THEN** the lesson is playable without component changes
