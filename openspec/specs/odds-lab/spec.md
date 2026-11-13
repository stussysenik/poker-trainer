# odds-lab

The standalone equity calculator.

## Requirement: any two hands and any board can be measured

### Scenario: preflop

- **GIVEN** a hero hand and an empty board
- **WHEN** the learner calculates
- **THEN** the result shows win, tie and equity percentages
- **AND** the number of simulated run-outs is stated

### Scenario: exact villain

- **GIVEN** a hero hand, a villain hand and a board
- **WHEN** the learner calculates
- **THEN** the equity is computed with the remaining cards only
- **AND** a card already on the table cannot be selected twice

### Scenario: random villain

- **GIVEN** no villain cards
- **WHEN** the learner calculates
- **THEN** the villain hand is drawn uniformly from the remaining deck

## Requirement: the calculator is honest about work in progress

### Scenario: editing after a result

- **GIVEN** a completed result
- **WHEN** any card changes
- **THEN** the result is cleared rather than shown against the new cards
- **AND** the screen returns to picking

### Scenario: a duplicate card

- **GIVEN** a card already on the table
- **WHEN** it is chosen again
- **THEN** the choice is rejected and the table is unchanged

## Requirement: results are produced on the device, quickly

### Scenario: responsiveness

- **GIVEN** a hero hand with no board
- **WHEN** calculate runs
- **THEN** the simulation completes without blocking input for more than a frame
  or two on a phone-class device
- **AND** the sampler is deterministic for a fixed seed
