import assert from 'node:assert/strict';
import test from 'node:test';
import { runExample } from './runner.mjs';

test('a compiler warning does not contaminate program output', () => {
  const r = runExample({ line: 6, code: 'fn main { let unused = 1; println("你好") }',
    stdout: '你好', stdout_line: 9 });
  assert.equal(r.kind, 'pass', JSON.stringify(r));
});

test('a real unbound name points to line 17, column 11 of the document', () => {
  const r = runExample({ line: 16, code: 'fn main {\n  println(typo)\n}' });
  assert.deepEqual([r.kind, r.line, r.column], ['compile', 17, 11]);
  assert.match(r.message, /typo/);
});

test('a stale second stdout line points into the expected output block', () => {
  const r = runExample({ line: 3, code: 'fn main { println("A"); println("B") }',
    stdout: 'A\nC', stdout_line: 6 });
  assert.deepEqual([r.kind, r.line], ['stdout', 7]);
  assert.equal(r.message, 'expected "C", got "B"');
});

test('the JS backend runs a standalone example', () => {
  const r = runExample({ line: 2, code: 'fn main { println(7 * 6) }' }, 'js');
  assert.equal(r.kind, 'pass', JSON.stringify(r));
  assert.equal(r.output.trim(), '42');
});
