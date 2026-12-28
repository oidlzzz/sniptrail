#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const files = args.filter(a => !a.startsWith('-'));
const positions = args.filter(a => a.startsWith('--at='));
const at = Number(positions[0]?.slice(5));
const flags = new Set(args.filter(a => a.startsWith('-') && !a.startsWith('--at=')));
const usage = 'node sniptrail.mjs [--list | --run] [--js | --compare] [--json] [--at=LINE] FILE.md ...';
const json = flags.has('--json');
const core = new URL('./_build/js/release/build/sniptrail.js', import.meta.url);

function startupError(kind, message) {
  if (json) {
    console.log(JSON.stringify({ count: 0, failures: 0, invalid: true, results: [{ kind, message }] }));
  } else {
    console.error(message);
  }
  process.exitCode = 2;
}

if (flags.has('--help')) {
  console.log(usage + '\nDefault: list only. Use --run only with trusted Markdown.');
} else if ((positions.length && (positions.length !== 1 || files.length !== 1 ||
           !/^--at=[1-9][0-9]{0,7}$/.test(positions[0]))) || !files.length || (flags.has('--run') && flags.has('--list')) ||
           (flags.has('--compare') && flags.has('--js')) ||
           [...flags].some(s => !['--list', '--run', '--js', '--compare', '--json'].includes(s))) {
  startupError('input', usage);
} else if (!existsSync(core)) {
  startupError('tool', 'Build sniptrail first in the project directory: moon build --target js --release');
} else {
  const { plan_json, at_json } = await import(core);
  const { runExample } = await import('./runner.mjs');
  const { compareExample } = await import('./compare.mjs');
  let count = 0;
  let failures = 0;
  let invalid = false;
  const results = [];
  function record(file, result) {
    const { kind, line, column, target, message } = result;
    if (json) {
      results.push({ file, line, column, kind, target, message });
      return;
    }
    const location = [file, line, column].filter(v => v != null).join(':');
    const text = [location, kind, target, message].filter(Boolean).join(' ');
    if (kind === 'input') console.error(text);
    else console.log(text);
  }
  const compare = flags.has('--compare');
  const target = compare ? 'wasm-gc+js' : flags.has('--js') ? 'js' : 'wasm-gc';
  for (const file of files) {
    try {
      const source = readFileSync(file, 'utf8');
      const plan = JSON.parse(at ? at_json(source, at) : plan_json(source));
      if (plan.error) throw new Error(plan.error);
      if (!plan.examples.length) throw new Error(
        at ? 'line ' + at + ': no example here' : 'no runnable MoonBit examples');
      for (const example of plan.examples) {
        count++;
        if (!flags.has('--run')) {
          record(file, { kind: 'list', line: example.line, target });
          continue;
        }
        const result = compare ? compareExample(example) : runExample(example, target);

        if (result.kind !== 'pass') failures++;
        record(file, result);
      }
    } catch (error) {
      invalid = true;
      const position = /^line (\d+): /.exec(error.message);
      record(file, { kind: 'input', line: position ? Number(position[1]) : undefined,
        message: position ? error.message.slice(position[0].length) : error.message });
    }
  }
  if (json) console.log(JSON.stringify({ count, failures, invalid, results }));
  else console.log(count + ' examples, ' + failures + ' failed' + (flags.has('--run') ? '' : ' (list only)'));
  process.exitCode = invalid ? 2 : failures ? 1 : 0;
}
