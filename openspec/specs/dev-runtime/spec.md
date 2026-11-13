# dev-runtime

How the app starts on a developer machine.

## Requirement: one command starts the app

The repository MUST provide a single command that starts the Expo dev server for
a physical device without any preparatory step beyond installing dependencies.

### Scenario: first run after a fresh install

- **GIVEN** a checkout with dependencies installed and nothing listening on 8081
- **WHEN** the developer runs `npm run dev:app`
- **THEN** Metro starts on 8081, the process prints the local URL, and it prints
  a QR code for Expo Go
- **AND** the command exits non-zero if Metro never answers `/status` within two
  minutes

### Scenario: the web target

- **GIVEN** nothing listening on 8081
- **WHEN** the developer runs `npm run dev:web`
- **THEN** the same server serves the web build at `http://localhost:8081`
- **AND** at least one route renders without bundler errors

## Requirement: the port is owned deliberately

The dev runner MUST NOT allow a second server to answer on a different port
than the one printed.

### Scenario: a stale server from this repository

- **GIVEN** a Metro server started earlier from this repository holds 8081
- **WHEN** `npm run dev:app` starts
- **THEN** it terminates that process, reports the released pid, and binds 8081
  itself

### Scenario: a port held by something else

- **GIVEN** a process that is not this repository's Metro holds 8081
- **WHEN** `npm run dev:app` starts
- **THEN** it exits 1 without signalling that process
- **AND** it prints the pid, command and working directory so the developer can
  decide

### Scenario: a loopback-only listener

- **GIVEN** a server bound only to 127.0.0.1 or only to the IPv6 wildcard holds
  the port
- **WHEN** the runner checks whether the port is free
- **THEN** the port is reported as busy

## Requirement: readiness is proven, not assumed

### Scenario: device address check

- **GIVEN** the server started on 8081 with LAN hosting
- **WHEN** the runner finishes waiting for readiness
- **THEN** it fetches `/status` through the LAN IPv4 address
- **AND** reports the device URL as reachable, or prints a firewall hint when it
  is not

### Scenario: clean shutdown

- **GIVEN** a running dev server started by the runner
- **WHEN** the developer presses Ctrl-C or runs `npm run dev:stop`
- **THEN** the listener on 8081 is gone
- **AND** the port can be bound again immediately

## Requirement: the runner's decisions are tested

### Scenario: unit tests

- **GIVEN** `npm run check`
- **WHEN** the suite runs
- **THEN** the port, ownership, argument and reachability helpers are covered by
  tests that fail when the corresponding guarantee is removed
