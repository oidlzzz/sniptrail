import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

test('JSON reports all errors, omits source and never copies successful stdout', t => {
  const dir = mkdtempSync(join(tmpdir(), 'sniptrail-report-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const input = join(dir, 'test.md');
  const broken = join(dir, 'malformed.md');
  writeFileSync(input, [
    '~~~mbt run', 'fn main { println("private output") }', '~~~',
    '~~~mbt run', 'fn main { println(40) }', '~~~', '~~~stdout', '42', '~~~'
  ].join('\n'));
  writeFileSync(broken, '# intro\n~~~mbt run');
  const run = spawnSync(process.execPath, ['sniptrail.mjs', '--run', '--json', input, broken],
    { encoding: 'utf8' });
  assert.equal(run.status, 2);
  const report = JSON.parse(run.stdout);
  assert.equal(report.count, 2);
  assert.equal(report.failures, 1);
  assert.equal(report.invalid, true);
  assert.deepEqual(report.results.map(r => [r.kind, r.line]), [['pass', 2], ['stdout', 8], ['input', 2]]);
  assert.doesNotMatch(run.stdout, /private output|fn main/);
});
