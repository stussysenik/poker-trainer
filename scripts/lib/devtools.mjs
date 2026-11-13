import { execFile } from 'node:child_process';
import { createServer } from 'node:net';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

/**
 * The parts of the dev runner worth testing.
 *
 * Everything here is a decision the CLI otherwise makes silently: which port,
 * whether something already owns it, whether that something is ours to stop,
 * and whether a phone on the same network can reach us.
 */

const exec = promisify(execFile);

export const DEFAULT_PORT = 8081;

const EXPO_VALUE_FLAGS = new Set(['--max-workers', '--scheme']);
const EXPO_BOOLEAN_FLAGS = new Set([
  '--minify',
  '--no-dev',
  '--offline',
  '--dev-client',
  '--ios',
  '--android',
  '--https',
]);

export function isValidPort(value) {
  return Number.isInteger(value) && value >= 1024 && value <= 65535;
}

class UsageError extends Error {}

function fail(message) {
  throw new UsageError(message);
}

/**
 * Parses the runner's own flags and forwards the Expo flags it does not own.
 * Unknown flags are errors: a typo that is silently swallowed turns into a
 * "why is my app not reloading" afternoon.
 */
export function parseArgs(argv) {
  const parsed = {
    target: 'app',
    port: DEFAULT_PORT,
    host: 'lan',
    clear: false,
    takeover: true,
    passthrough: [],
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const [flag, inline] = arg.startsWith('--') && arg.includes('=') ? arg.split(/=(.*)/s) : [arg, undefined];

    switch (flag) {
      case '--web':
      case '-w':
        parsed.target = 'web';
        break;
      case '--app':
      case '--go':
        parsed.target = 'app';
        break;
      case '--port':
      case '-p': {
        const raw = inline ?? argv[(index += 1)];
        if (raw === undefined) fail('--port needs a number, for example --port 8082');
        const value = Number(raw);
        if (!isValidPort(value)) fail(`--port must be a whole number between 1024 and 65535, got "${raw}"`);
        parsed.port = value;
        break;
      }
      case '--tunnel':
        parsed.host = 'tunnel';
        break;
      case '--lan':
        parsed.host = 'lan';
        break;
      case '--localhost':
        parsed.host = 'localhost';
        break;
      case '--clear':
      case '-c':
        parsed.clear = true;
        break;
      case '--no-takeover':
        parsed.takeover = false;
        break;
      case '--help':
      case '-h':
        parsed.help = true;
        break;
      case '--':
        // "npm run dev:app -- --clear" keeps the separator in argv.
        break;
      default:
        if (EXPO_VALUE_FLAGS.has(flag)) {
          const value = inline ?? argv[(index += 1)];
          if (value === undefined) fail(`${flag} needs a value`);
          parsed.passthrough.push(flag, value);
        } else if (EXPO_BOOLEAN_FLAGS.has(flag)) {
          parsed.passthrough.push(flag);
        } else {
          fail(`unknown flag "${arg}" — run "npm run dev:app -- --help" for the ones this runner accepts`);
        }
    }
  }

  return parsed;
}

/** True when this process could bind the address, ignoring addresses the OS does not have. */
function canBind(port, host) {
  return new Promise((resolve) => {
    const server = createServer();
    server.unref();
    server.once('error', (error) => {
      const busy = error.code === 'EADDRINUSE' || error.code === 'EACCES';
      resolve(!busy);
    });
    server.listen({ port, host }, () => server.close(() => resolve(true)));
  });
}

/**
 * A port is free only when nothing listens on it and every interface it could
 * be bound to is free. Bind probing alone is not enough: macOS lets a process
 * bind 0.0.0.0 while another holds the IPv6 wildcard, which is exactly how a
 * second Expo server ends up on 8082 while the QR code still points at 8081.
 */
export async function isPortFree(port) {
  if ((await listenerPids(port)).length > 0) return false;
  const results = await Promise.all(
    ['0.0.0.0', '127.0.0.1', '::1'].map((host) => canBind(port, host)),
  );
  return results.every(Boolean);
}

/** Resolves true when the condition holds before the deadline, false when not. */
export async function waitFor(condition, { timeoutMs, intervalMs = 150 }) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    if (await condition()) return true;
    if (Date.now() >= deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

export async function listenerPids(port) {
  try {
    const { stdout } = await exec('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t'], {
      timeout: 4000,
    });
    return [...new Set(stdout.split('\n').map((line) => Number(line.trim())).filter(Boolean))];
  } catch {
    // lsof exits non-zero when nothing is listening, which is not an error here.
    return [];
  }
}

export async function processInfo(pid) {
  const [command, cwd] = await Promise.all([
    exec('ps', ['-o', 'command=', '-p', String(pid)], { timeout: 4000 })
      .then(({ stdout }) => stdout.trim() || null)
      .catch(() => null),
    exec('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'], { timeout: 4000 })
      .then(({ stdout }) => {
        const line = stdout.split('\n').find((entry) => entry.startsWith('n'));
        return line ? line.slice(1) : null;
      })
      .catch(() => null),
  ]);
  return { pid, command, cwd };
}

/**
 * A process is ours only when it runs from this repository *and* is Metro.
 * Killing by name pattern would also match this runner's own shell.
 */
export function isOurs(info, root) {
  if (!info?.cwd || !info?.command) return false;
  const inside = info.cwd === root || info.cwd.startsWith(root + path.sep);
  return inside && /expo\s+start|expo-cli|@expo[\\/]cli|metro/.test(info.command);
}

/** The address a phone on the same Wi-Fi should use, or null when offline. */
export function lanAddress() {
  const candidates = [];
  for (const [name, addresses] of Object.entries(networkInterfaces())) {
    for (const address of addresses ?? []) {
      if (address.family !== 'IPv4' || address.internal) continue;
      if (address.address.startsWith('169.254.')) continue;
      candidates.push({ name, address: address.address });
    }
  }
  const preferred = candidates.find((candidate) => /^(en0|en1|wlan0|wl)/.test(candidate.name));
  return (preferred ?? candidates[0])?.address ?? null;
}

export const usage = `npm run dev:app            start the Expo Go server on 8081 (scan the QR)
npm run dev:web            same server, opened in the browser
npm run dev:stop           stop the dev server this repo started

flags
  --port, -p <n>           port to use (default ${DEFAULT_PORT})
  --tunnel                 route through Expo's tunnel when the phone is not on this Wi-Fi
  --localhost              bind loopback only (simulator and web)
  --clear, -c              clear the Metro cache before starting
  --no-takeover            fail instead of stopping a stale server from this repo
  --help, -h               this list`;
