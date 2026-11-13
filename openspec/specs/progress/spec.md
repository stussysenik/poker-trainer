# progress

The attempt log and what is derived from it.

## Requirement: every attempt is recorded once

### Scenario: answering a question

- **GIVEN** a drill question is answered
- **WHEN** the answer is graded
- **THEN** exactly one attempt is appended with track, correctness, day and time

### Scenario: relaunch

- **GIVEN** attempts recorded in an earlier session
- **WHEN** the app starts again
- **THEN** level, streak, accuracy and per-track mastery are recomputed from the
  log rather than from stored derived values

## Requirement: destructive actions ask first

### Scenario: clearing progress

- **GIVEN** progress exists
- **WHEN** the learner clears it
- **THEN** a confirmation is required on every platform
- **AND** cancelling leaves the log untouched

## Requirement: storage is behind a port

### Scenario: corrupt stored data

- **GIVEN** stored JSON that does not match the schema
- **WHEN** the app hydrates
- **THEN** the malformed part is discarded by the decoder
- **AND** the app reaches a usable state instead of a blank screen
- **AND** the failure is recoverable in place with a retry
