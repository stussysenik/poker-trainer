#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isOurs,
  isPortFree,
  lanAddress,
  listenerPids,
  parseArgs,
  processInfo,
  usage,
  waitFor,
} from './lib/devtools.mjs';

/**
 * One way to start the app.
 *
 * `expo start` has three failure modes that look identical to a new
 * contributor: the port is held by a server from a previous session, Expo then
 * silently serves on 8082 while the QR code points somewhere else, and the
 * phone cannot reach the bundle at all. This runner owns the port, says what it
 * is doing, and verifies the address a device would use before handing over.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appDir = path.join(root, 'apps', 'mobile');
const expoBin = path.join(root, 'node_modules', '.bin', 'expo');

const say = (message) => process.stdout.write(`\u25b8 ${message}\n`);
const warn = (message) => process.stderr.write(`\u25b8 ${message}\n`);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function status(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
    return (await response.text()).includes('packager-status:running');
  } catch {
    return false;
  }
}

/** Stops a stale Metro from this repository, or explains why it will not. */
async function freePort(port, takeover) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (await isPortFree(port)) return true;

    const pids = await listenerPids(port);
    if (pids.length === 0) {
      await sleep(400);
      continue;
    }

    for (const pid of pids) {
      const info = await processInfo(pid);
      const ours = isOurs(info, root);

      if (!ours || !takeover) {
        warn(`port ${port} is held by a process this repo does not own:`);
        warn(`  pid ${pid}  ${info.command ?? 'unknown command'}`);
        warn(`  cwd ${info.cwd ?? 'unknown'}`);
        warn('stop it yourself, or start this app on another port with --port <n>');
        return false;
      }

      say(`releasing port ${port} from a previous dev server (pid ${pid})`);
      try {
        process.kill(pid, 'SIGTERM');
      } catch {
        // Already gone between the check and the signal.
      }
      const released = await waitFor(() => isPortFree(port), { timeoutMs: 5000 });
      if (!released) {
        try {
          process.kill(pid, 'SIGKILL');
        } catch {
          // Same.
        }
        await waitFor(() => isPortFree(port), { timeoutMs: 2000 });
      }
    }
  }

  if (await isPortFree(port)) return true;
  warn(`port ${port} is still busy after trying to release it — run "npm run dev:stop", then retry`);
  return false;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(`${usage}\n`);
    return 0;
  }

  if (!existsSync(expoBin)) {
    warn('expo is not installed. run "npm ci" at the repository root first.');
    return 1;
  }

  if (!(await freePort(options.port, options.takeover))) return 1;

  const args = ['start', options.target === 'web' ? '--web' : '--go', '--port', String(options.port)];
  args.push(options.host === 'tunnel' ? '--tunnel' : options.host === 'localhost' ? '--localhost' : '--lan');
  if (options.clear) args.push('--clear');
  args.push(...options.passthrough);

  say(`${options.target === 'web' ? 'web' : 'expo go'} server on port ${options.port}`);
  const child = spawn(expoBin, args, { cwd: appDir, stdio: 'inherit' });

  let stopping = false;
  const stop = (signal) => () => {
    if (stopping) return;
    stopping = true;
    child.kill(signal);
    setTimeout(() => child.kill('SIGKILL'), 6000).unref();
  };
  process.on('SIGINT', stop('SIGINT'));
  process.on('SIGTERM', stop('SIGTERM'));

  const ready = await waitFor(() => status(`http://127.0.0.1:${options.port}/status`), {
    timeoutMs: 120_000,
    intervalMs: 500,
  });

  if (!ready) {
    if (child.exitCode !== null) {
      warn(`expo exited with code ${child.exitCode} before the server answered`);
      return child.exitCode || 1;
    }
    warn('the server did not answer within two minutes — the log above has the reason');
    stop('SIGTERM')();
    return 1;
  }

  const line = `http://localhost:${options.port}`;
  say(`ready at ${line}`);
  if (options.target !== 'web') {
    say('scan the QR code above with Expo Go — the phone and this computer must be on the same network');
  }

  if (options.host === 'lan') {
    const address = lanAddress();
    if (!address) {
      warn('no LAN address found — this computer may be offline; use --tunnel for a phone');
    } else {
      const reachable = await status(`http://${address}:${options.port}/status`);
      const label = options.target === 'web' ? 'network preview' : 'device address';
      if (reachable) {
        say(`${label} http://${address}:${options.port} is reachable`);
      } else {
        warn(`${label} http://${address}:${options.port} did not answer from this computer`);
        warn('if the phone cannot load the bundle, allow node in the macOS firewall or use --tunnel');
      }
    }
  }

  return new Promise((resolve) => {
    child.on('exit', (code, signal) => {
      if (!stopping) say(signal ? `expo stopped (${signal})` : `expo stopped (code ${code ?? 0})`);
      resolve(code ?? 0);
    });
  });
}

main().then(
  (code) => process.exit(code),
  (error) => {
    warn(error instanceof Error ? error.message : String(error));
    process.exit(1);
  },
);
