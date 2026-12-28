import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';

function cli(...args) {
  return spawnSync(process.execPath, ['sniptrail.mjs', ...args], { encoding: 'utf8' });
}

test('a dry run does not compile code, --run checks every block even after failure', t => {
  const root = mkdtempSync(join(tmpdir(), 'sniptrail cli '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, '教程 1.md');
  writeFileSync(path, '~~~mbt run\r\nfn main {\r\n  println(typo)\r\n}\r\n~~~');
  const list = cli(path);
  assert.equal(list.status, 0);
  assert.match(list.stdout, /list only/);
  const run = cli('--run', path, 'demo.md');
  assert.equal(run.status, 1);
  assert.match(run.stdout, /教程 1\.md:3:11 compile/);
  assert.match(run.stdout, /3 examples, 1 failed/);
});

test('bad input never yields a false green status', () => {
  for (const argv of [[], ['--unknown', 'demo.md'], ['--list', '--run', 'demo.md'], ['missing.md']]) {
    assert.equal(cli(...argv).status, 2);
  }
});

test('select a program by its expected output row', () => {
  const report = cli('--at=12', '--json', 'demo.md');
  assert.equal(report.status, 0);
  assert.deepEqual(JSON.parse(report.stdout).results.map(r => r.line), [6]);
  for (const pos of ['--at=0', '--at=2', '--at=x', '--at=99999999999']) {
    assert.equal(cli(pos, 'demo.md').status, 2);
  }
});

test('invalid arguments keep the JSON contract', () => {
  for (const args of [[], ['--at=0', 'demo.md'], ['--list', '--run', 'demo.md'], ['--unknown']]) {
    const r = cli('--json', ...args);
    assert.equal(r.status, 2);
    const { count, failures, invalid, results } = JSON.parse(r.stdout);
    assert.deepEqual([count, failures, invalid, results[0].kind], [0, 0, true, 'input']);
    assert.match(results[0].message, /sniptrail\.mjs/);
  }
});

test('fresh checkout supports --help and explains how to build', t => {
  const root = mkdtempSync(join(tmpdir(), 'sniptrail-fresh-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = join(root, 'sniptrail.mjs');
  copyFileSync('sniptrail.mjs', path);
  const run = (...args) => spawnSync(process.execPath, [path, ...args], { encoding: 'utf8' });
  const help = run('--help');
  assert.equal(help.status, 0);
  assert.match(help.stdout, /--run/);
  const missing = run('--json', 'demo.md');
  assert.equal(missing.status, 2);
  const report = JSON.parse(missing.stdout);
  assert.equal(report.results[0].kind, 'tool');
  assert.match(report.results[0].message, /moon build --target js --release/);
});
