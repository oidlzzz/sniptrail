import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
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

test('a BOM and CRLF preserve the difference between zero and one stdout row', t => {
  const dir = mkdtempSync(join(tmpdir(), 'sniptrail-lines-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'blank.md');
  writeFileSync(file, '\uFEFF' + [
    '~~~mbt run', 'fn main { println("") }', '~~~', '~~~stdout', '~~~',
    '~~~mbt run', 'fn main {}', '~~~', '~~~stdout', '', '~~~',
    '~~~mbt run', 'fn main {}', '~~~', '~~~stdout', '~~~',
    '~~~mbt run', 'fn main { println("") }', '~~~', '~~~stdout', '', '~~~',
  ].join('\r\n'));
  const r = spawnSync(process.execPath, ['sniptrail.mjs', '--run', '--json', file], { encoding: 'utf8' });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  const report = JSON.parse(r.stdout);
  assert.deepEqual([report.count, report.failures, report.invalid], [4, 2, false]);
  assert.deepEqual(report.results.map(x => [x.kind, x.line]),
    [['stdout', 5], ['stdout', 10], ['pass', 13], ['pass', 18]]);
  assert.equal(report.results[0].message, 'expected <end>, got ""');
  assert.equal(report.results[1].message, 'expected "", got <end>');
});

test('runtime reports hide temp paths even when Windows changes the path spelling', t => {
  const dir = mkdtempSync(join(tmpdir(), 'Mixed Case Path '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'crash.md');
  writeFileSync(file, '~~~mbt run\nfn main { abort("oops") }\n~~~');
  const temp = process.platform === 'win32' ? join(dirname(dir), basename(dir).toUpperCase()) : dir;
  const env = { ...process.env, TMP: temp, TEMP: temp, TMPDIR: temp };
  for (const args of [[], ['--js']]) {
    const run = spawnSync(process.execPath, ['sniptrail.mjs', '--run', '--json', ...args, file],
      { encoding: 'utf8', env });
    assert.equal(run.status, 1, run.stderr);
    const [result] = JSON.parse(run.stdout).results;
    assert.equal(result.kind, 'execution');
    // The report intentionally names the input file. Check the stack only.
    assert.match(result.message, /<example>/);
    assert.doesNotMatch(result.message, /Mixed Case Path|sniptrail-[\w-]+[/\\]/i);
  }
});
