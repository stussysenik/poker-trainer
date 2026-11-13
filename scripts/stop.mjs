#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_PORT, isOurs, isPortFree, listenerPids, parseArgs, processInfo, waitFor } from './lib/devtools.mjs';

/**
 * Releases the port a previous dev server kept open. It only stops processes
 * that belong to this repository; anything else is named, not killed.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const say = (message) => process.stdout.write(`\u25b8 ${message}\n`);
const warn = (message) => process.stderr.write(`\u25b8 ${message}\n`);

async function main() {
  const { port } = parseArgs(process.argv.slice(2));

  if (await isPortFree(port)) {
    say(`port ${port} is already free`);
    return 0;
  }

  const pids = await listenerPids(port);
  if (pids.length === 0) {
    warn(`port ${port} is busy but its owner is not a local process (a container or another user?)`);
    return 1;
  }

  let stopped = 0;
  for (const pid of pids) {
    const info = await processInfo(pid);
    if (!isOurs(info, root)) {
      warn(`leaving pid ${pid} alone — it is not this repo's dev server`);
      warn(`  ${info.command ?? 'unknown command'}`);
      warn(`  ${info.cwd ?? 'unknown cwd'}`);
      continue;
    }
    process.kill(pid, 'SIGTERM');
    if (!(await waitFor(() => isPortFree(port), { timeoutMs: 5000 }))) {
      process.kill(pid, 'SIGKILL');
      await waitFor(() => isPortFree(port), { timeoutMs: 2000 });
    }
    say(`stopped dev server pid ${pid}`);
    stopped += 1;
  }

  if (stopped === 0) {
    warn(`port ${DEFAULT_PORT === port ? port : port} is still held by a process that is not ours`);
    return 1;
  }

  say(`port ${port} released`);
  return 0;
}

main().then(
  (code) => process.exit(code),
  (error) => {
    warn(error instanceof Error ? error.message : String(error));
    process.exit(1);
  },
);
