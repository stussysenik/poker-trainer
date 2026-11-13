import { createServer } from 'node:net';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PORT,
  isOurs,
  isPortFree,
  isValidPort,
  lanAddress,
  parseArgs,
  waitFor,
} from './lib/devtools.mjs';

/**
 * These cover the parts of the dev runner that can silently ruin a session:
 * picking the wrong port, refusing to start because something else holds 8081,
 * and killing a process that is not ours.
 */

function listen(port = 0) {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

describe('parseArgs', () => {
  it('defaults to the Expo Go server on 8081', () => {
    expect(parseArgs([])).toEqual({
      target: 'app',
      port: DEFAULT_PORT,
      host: 'lan',
      clear: false,
      takeover: true,
      passthrough: [],
    });
  });

  it('turns --web into the web target without touching the native default', () => {
    const args = parseArgs(['--web']);
    expect(args.target).toBe('web');
    expect(args.port).toBe(DEFAULT_PORT);
  });

  it('accepts a port as a separate token or as --port=8082', () => {
    expect(parseArgs(['--port', '8082']).port).toBe(8082);
    expect(parseArgs(['--port=8083']).port).toBe(8083);
  });

  it('switches to a tunnel and forwards flags it does not own', () => {
    const args = parseArgs(['--tunnel', '--clear', '--max-workers', '2']);
    expect(args.host).toBe('tunnel');
    expect(args.clear).toBe(true);
    expect(args.passthrough).toEqual(['--max-workers', '2']);
  });

  it('can be told not to take over an occupied port', () => {
    expect(parseArgs(['--no-takeover']).takeover).toBe(false);
  });

  it('rejects impossible ports instead of letting Expo fail later', () => {
    expect(() => parseArgs(['--port', '0'])).toThrow(/port/i);
    expect(() => parseArgs(['--port', '70000'])).toThrow(/port/i);
    expect(() => parseArgs(['--port', 'eighty'])).toThrow(/port/i);
    expect(() => parseArgs(['--port'])).toThrow(/port/i);
  });

  it('reports an unknown flag instead of ignoring it', () => {
    expect(() => parseArgs(['--watch'])).toThrow(/unknown/i);
  });
});

describe('isValidPort', () => {
  it('accepts ports a user can actually bind', () => {
    expect(isValidPort(1024)).toBe(true);
    expect(isValidPort(65535)).toBe(true);
  });

  it('rejects zero, privileged and out-of-range ports', () => {
    expect(isValidPort(0)).toBe(false);
    expect(isValidPort(80)).toBe(false);
    expect(isValidPort(65536)).toBe(false);
    expect(isValidPort(Number.NaN)).toBe(false);
  });
});

describe('isPortFree', () => {
  it('is false while a server holds the port and true once it closes', async () => {
    const server = await listen();
    const { port } = server.address();
    await expect(isPortFree(port)).resolves.toBe(false);
    await new Promise((resolve) => server.close(resolve));
    await expect(isPortFree(port)).resolves.toBe(true);
  });

  it('is false when a server holds the IPv6 wildcard that macOS allows beside IPv4', async () => {
    const server = await new Promise((resolve, reject) => {
      const candidate = createServer();
      candidate.once('error', reject);
      candidate.listen(0, '::', () => resolve(candidate));
    }).catch(() => null);
    if (!server) return; // No IPv6 on this machine: nothing to assert.
    const { port } = server.address();
    await expect(isPortFree(port)).resolves.toBe(false);
    await new Promise((resolve) => server.close(resolve));
  });

  it('is true for a port nobody claimed', async () => {
    const server = await listen();
    const { port } = server.address();
    await new Promise((resolve) => server.close(resolve));
    await expect(isPortFree(port)).resolves.toBe(true);
  });
});

describe('waitFor', () => {
  it('resolves as soon as the condition holds', async () => {
    let calls = 0;
    await expect(
      waitFor(
        () => {
          calls += 1;
          return calls > 2;
        },
        { timeoutMs: 500, intervalMs: 5 },
      ),
    ).resolves.toBe(true);
  });

  it('gives up on time instead of hanging the terminal', async () => {
    await expect(waitFor(() => false, { timeoutMs: 40, intervalMs: 10 })).resolves.toBe(false);
  });
});

describe('isOurs', () => {
  const root = '/Users/me/poker-trainer';

  it('claims a metro server started inside this repository', () => {
    expect(isOurs({ cwd: `${root}/apps/mobile`, command: 'node expo start' }, root)).toBe(true);
  });

  it('refuses a process that merely mentions expo', () => {
    expect(isOurs({ cwd: '/Users/me/other-app', command: 'node expo start' }, root)).toBe(false);
  });

  it('refuses a process inside the repo that is not metro', () => {
    expect(isOurs({ cwd: `${root}/apps/mobile`, command: 'node scripts/worker.js' }, root)).toBe(
      false,
    );
  });

  it('refuses an unknown pid', () => {
    expect(isOurs({ cwd: null, command: null }, root)).toBe(false);
  });
});

describe('lanAddress', () => {
  it('returns an IPv4 address a phone on the same network could reach, or null', () => {
    const address = lanAddress();
    if (address !== null) expect(address).toMatch(/^\d{1,3}(\.\d{1,3}){3}$/);
  });
});
