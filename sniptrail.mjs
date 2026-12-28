#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { plan_json } from './_build/js/release/build/sniptrail.js';
import { runExample } from './runner.mjs';
import { compareExample } from './compare.mjs';

const args = process.argv.slice(2);
const files = args.filter(a => !a.startsWith('-'));
const flags = new Set(args.filter(a => a.startsWith('-')));
const usage = 'node sniptrail.mjs [--list | --run] [--js | --compare] FILE.md ...';

if (flags.has('--help')) {
  console.log(usage + '\nDefault: list only. Use --run only with trusted Markdown.');
} else if (!files.length || (flags.has('--run') && flags.has('--list')) ||
           (flags.has('--compare') && flags.has('--js')) ||
           [...flags].some(s => !['--list', '--run', '--js', '--compare'].includes(s))) {
  console.error(usage);
  process.exitCode = 2;
} else {
  let count = 0;
  let failures = 0;
  let invalid = false;
  const compare = flags.has('--compare');
  const target = compare ? 'wasm-gc+js' : flags.has('--js') ? 'js' : 'wasm-gc';
  for (const file of files) {
    try {
      const plan = JSON.parse(plan_json(readFileSync(file, 'utf8')));
      if (plan.error) throw new Error(plan.error);
      if (!plan.examples.length) throw new Error('no runnable MoonBit examples');
      for (const example of plan.examples) {
        count++;
        if (!flags.has('--run')) {
          console.log(file + ':' + example.line + ' list ' + target);
          continue;
        }
        const result = compare ? compareExample(example) : runExample(example, target);
        const location = file + ':' + result.line + ':' + result.column;
        if (result.kind !== 'pass') failures++;
        console.log([location, result.kind, result.target, result.message].filter(Boolean).join(' '));
      }
    } catch (error) {
      invalid = true;
      console.error(file + ': ' + error.message);
    }
  }
  console.log(count + ' examples, ' + failures + ' failed' + (flags.has('--run') ? '' : ' (list only)'));
  process.exitCode = invalid ? 2 : failures ? 1 : 0;
}
