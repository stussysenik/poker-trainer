# ranges

The 169-hand grid, its notation and the position/action presets.

## Requirement: notation round-trips

### Scenario: cell labels

- **GIVEN** any cell in the 13×13 grid
- **WHEN** it is labelled
- **THEN** pairs read `AA`, suited hands read `AKs` and offsuit hands read `AKo`
- **AND** the offsuit label matches the canonical parse of the same hand

### Scenario: parsing a range string

- **GIVEN** a range written with `+` and `-` expansion
- **WHEN** it is parsed
- **THEN** every expanded hand is in the grid
- **AND** malformed input is rejected rather than silently half-applied

## Requirement: the grid and the drills share one definition

### Scenario: consistency

- **GIVEN** a preset for a seat and action
- **WHEN** the explorer renders a cell
- **THEN** the cell's raise/fold state and the combo count come from the same
  domain definition the preflop drill grades against

## Requirement: the grid is usable without colour

### Scenario: cell state

- **GIVEN** a cell is in the raising range
- **WHEN** it is rendered
- **THEN** its state is distinguishable by fill and by its accessible label
- **AND** selecting a cell shows its notation and combos
