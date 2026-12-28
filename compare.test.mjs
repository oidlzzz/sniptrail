import { spawnSync } from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';

test('the same tutorial works on both backends', () => {
  const r = spawnSync(process.execPath, ['sniptrail.mjs', '--run', '--compare', 'demo.md'],
    { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout.match(/pass wasm-gc\+js/g)?.length, 2);
});
