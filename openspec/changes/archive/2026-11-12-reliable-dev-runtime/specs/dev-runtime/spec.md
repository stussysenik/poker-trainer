# dev-runtime

## ADDED Requirements

### Requirement: one command starts the app

The repository MUST provide a single command that starts the Expo dev server for
a physical device without any preparatory step beyond installing dependencies.

#### Scenario: first run after a fresh install

- **GIVEN** a checkout with dependencies installed and nothing listening on 8081
- **WHEN** the developer runs `bun run dev:app`
- **THEN** Metro starts on 8081 and prints a QR code for Expo Go
- **AND** the command exits non-zero if Metro never answers within two minutes

### Requirement: the port is owned deliberately

The dev runner MUST NOT allow a second server to answer on a different port than
the one it printed.

#### Scenario: a stale server from this repository

- **GIVEN** a Metro server started earlier from this repository holds 8081
- **WHEN** `bun run dev:app` starts
- **THEN** it terminates that process, reports the released pid and binds 8081

#### Scenario: a port held by something else

- **GIVEN** a process that is not this repository's Metro holds 8081
- **WHEN** `bun run dev:app` starts
- **THEN** it exits 1 without signalling that process and prints its pid, command
  and working directory

### Requirement: readiness is proven, not assumed

#### Scenario: device address check

- **GIVEN** the server started on 8081 with LAN hosting
- **WHEN** the runner finishes waiting for readiness
- **THEN** it fetches `/status` through the LAN IPv4 address and reports whether
  a device could reach it

### Requirement: clean shutdown

#### Scenario: releasing the port

- **GIVEN** a running dev server started by the runner
- **WHEN** the developer presses Ctrl-C or runs `bun run dev:stop`
- **THEN** the listener on 8081 is gone and the port can be bound again
