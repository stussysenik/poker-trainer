# drills

Ten-question sessions on one of six tracks.

## Requirement: a drill session is a sequence of graded questions

### Scenario: answering

- **GIVEN** a drill session for any track
- **WHEN** the learner selects an option
- **THEN** the correct option and the learner's choice are both marked
- **AND** the same question cannot be answered twice
- **AND** the explanation is revealed only after an answer exists

### Scenario: finishing

- **GIVEN** the last question has been answered
- **WHEN** the learner continues
- **THEN** the summary shows correct answers, total questions and accuracy
- **AND** every answer has already been written to the attempt log once

## Requirement: every question is answerable

### Scenario: option generation

- **GIVEN** any generated question
- **WHEN** the session renders
- **THEN** there are at least three distinct options
- **AND** exactly one is correct
- **AND** the correct value is present, never clamped or rounded away

### Scenario: determinism

- **GIVEN** the same seed
- **WHEN** a track generates its questions
- **THEN** the questions, options and answer indices are identical

## Requirement: the price is on the table

### Scenario: pot-odds question

- **GIVEN** a pot-odds question
- **WHEN** it is displayed
- **THEN** the pot, the call and the required equity are visible before answering

## Requirement: rules come from the domain

### Scenario: grading

- **GIVEN** a submitted answer
- **WHEN** it is graded
- **THEN** grading is a pure function in `packages/domain` covered by tests
- **AND** no screen computes the correct answer itself
