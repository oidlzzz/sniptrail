import { drift_message } from './_build/js/release/build/sniptrail.js';
import { runExample } from './runner.mjs';

export function compareExample(example) {
  const wasm = runExample(example, 'wasm-gc');
  const js = runExample(example, 'js');
  if (wasm.kind !== 'pass') return wasm;
  if (js.kind !== 'pass') return js;
  const message = drift_message(wasm.output, js.output);
  return {
    line: example.line, column: 1, target: 'wasm-gc+js',
    kind: message ? 'drift' : 'pass', message,
  };
}
