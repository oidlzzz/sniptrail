// A small host for trusted examples. A fresh directory prevents one example
// from inheriting a previous example's source files. It is not a sandbox.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { diagnostic_json, block_mismatch_json } from './_build/js/release/build/sniptrail.js';

const quoted = value => value === undefined ? '<end>' : JSON.stringify(value);
const timeoutMs = 20000;
const maxBuffer = 1024 * 1024;

function invoke(command, args, cwd, deadline) {
  const timeout = Math.ceil(deadline - performance.now());
  const expired = 'Exceeded the 20 s compile and run limit';
  if (timeout <= 0) return { problem: expired };
  const proc = spawnSync(command, args, {
    cwd, encoding: 'utf8', windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'], timeout, maxBuffer,
  });
  if (!proc.error) return proc;
  const messages = {
    ENOENT: command + ' is not on PATH',
    ENOBUFS: 'Exceeded the 1 MiB output limit',
    ETIMEDOUT: expired,
  };
  return { problem: messages[proc.error.code] ?? proc.error.message };
}

function failureMessage(proc, dir) {
  const log = (proc.stderr || proc.stdout).replaceAll(dir, '<example>').trim();
  return log.slice(0, 360) || 'Process exited ' + (proc.signal || proc.status);
}

export function runExample(example, target = 'wasm-gc') {
  if (!['wasm-gc', 'js'].includes(target)) throw new Error('Unsupported target');
  const dir = mkdtempSync(join(tmpdir(), 'sniptrail-'));
  const at = { line: example.line, column: 1, target };
  try {
    writeFileSync(join(dir, 'example.mbt'), example.code + '\n');
    // Keep compiler diagnostics separate from arbitrary program output, even
    // when a program prints JSON before failing. Both steps share one budget.
    const deadline = performance.now() + timeoutMs;
    const build = invoke('moon', [
      'run', '--target', target, '-q', '--warn-list', '-a', '--output-json', '--build-only', 'example.mbt',
    ], dir, deadline);
    if (build.problem) return { ...at, kind: 'tool', message: build.problem };
    if (build.status !== 0) {
      const diagnostic = JSON.parse(diagnostic_json(build.stdout + '\n' + build.stderr, example.line));
      if (diagnostic) return { ...at, kind: 'compile', ...diagnostic };
      return { ...at, kind: 'tool', message: failureMessage(build, dir) };
    }
    let artifact;
    try {
      artifact = JSON.parse(build.stdout.trim().split('\n').at(-1)).artifacts_path?.[0];
    } catch {
      // An older or incompatible moon may not report a build path.
    }
    if (typeof artifact !== 'string' || !artifact) {
      return { ...at, kind: 'tool', message: 'moon run --build-only did not report an artifact path' };
    }
    const proc = target === 'js'
      ? invoke(process.execPath, ['--enable-source-maps', artifact], dir, deadline)
      : invoke('moonrun', [artifact, '--'], dir, deadline);
    if (proc.problem) return { ...at, kind: 'tool', message: proc.problem };
    if (proc.status !== 0) {
      return { ...at, kind: 'execution', message: failureMessage(proc, dir) };
    }
    if (example.stdout != null) {
      const blank = example.stdout === '' && example.end_line > example.stdout_line;
      const diff = JSON.parse(block_mismatch_json(example.stdout, proc.stdout, blank));
      if (diff) return {
        ...at, line: example.stdout_line + diff.offset, kind: 'stdout',
        message: 'expected ' + quoted(diff.expected) + ', got ' + quoted(diff.actual),
      };
    }
    return { ...at, kind: 'pass', output: proc.stdout };
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
