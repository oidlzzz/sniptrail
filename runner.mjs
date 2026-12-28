// A small host for trusted examples. A fresh directory prevents one example
// from inheriting a previous example's source files. It is not a sandbox.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { diagnostic_json, mismatch_json } from './_build/js/release/build/sniptrail.js';

const quoted = value => value === undefined ? '<end>' : JSON.stringify(value);

export function runExample(example, target = 'wasm-gc') {
  if (!['wasm-gc', 'js'].includes(target)) throw new Error('Unsupported target');
  const dir = mkdtempSync(join(tmpdir(), 'sniptrail-'));
  const at = { line: example.line, column: 1, target };
  try {
    writeFileSync(join(dir, 'example.mbt'), example.code + '\n');
    // Compiler warnings otherwise mix with program stdout. Only interpret
    // diagnostics on failure, so JSON printed by an example remains data.
    const proc = spawnSync('moon', [
      'run', '--target', target, '-q', '--warn-list', '-a', '--output-json', 'example.mbt',
    ], {
      cwd: dir, encoding: 'utf8', windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000, maxBuffer: 1024 * 1024,
    });
    if (proc.error) {
      const message = proc.error.code === 'ENOENT' ? 'moon is not on PATH' : proc.error.message;
      return { ...at, kind: 'tool', message };
    }
    if (proc.status !== 0) {
      const details = proc.stdout + '\n' + proc.stderr;
      const diagnostic = JSON.parse(diagnostic_json(details, example.line));
      if (diagnostic) return { ...at, kind: 'compile', ...diagnostic };
      const message = (proc.stderr || proc.stdout).replaceAll(dir, '<example>').trim().slice(0, 360);
      return { ...at, kind: 'execution', message: message || 'moon exited ' + (proc.signal || proc.status) };
    }
    if (example.stdout != null) {
      const diff = JSON.parse(mismatch_json(example.stdout, proc.stdout));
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
