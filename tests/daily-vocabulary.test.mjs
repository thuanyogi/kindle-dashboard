import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import vm from 'node:vm';

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const root = path.resolve(dirname, '..');
const source = fs.readFileSync(path.join(root, 'lib/vocab.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText;
const exported = {};
vm.runInNewContext(compiled, {
  exports: exported,
  require: (name) => {
    assert.equal(name, './vocab-data.json');
    return JSON.parse(fs.readFileSync(path.join(root, 'lib/vocab-data.json'), 'utf8'));
  },
  Date, Intl,
});
const { getWordOfTheDay } = exported;
const word = (instant) => getWordOfTheDay(new Date(instant)).word;

// Run this same suite in regions with different local dates and DST rules.
if (!process.env.VOCAB_TIMEZONE_CHILD) {
  for (const timezone of ['UTC', 'Asia/Ho_Chi_Minh', 'America/Los_Angeles']) {
    execFileSync(process.execPath, [filename], {
      env: { ...process.env, TZ: timezone, VOCAB_TIMEZONE_CHILD: '1' },
      stdio: 'inherit',
    });
  }
  process.exit(0);
}

const instants = [
  '2026-11-15T17:00:00Z', // 00:00 in Vietnam
  '2026-11-16T03:00:00Z',
  '2026-11-16T09:59:59Z', // immediately before the old 17:00 rollover
  '2026-11-16T10:00:00Z',
  '2026-11-16T12:18:00Z',
  '2026-11-16T16:59:59Z',
];
assert.equal(new Set(instants.map(word)).size, 1);
assert.notEqual(word('2026-11-16T16:59:59Z'), word('2026-11-16T17:00:00Z'));
assert.notEqual(word('2026-12-31T16:59:59Z'), word('2026-12-31T17:00:00Z'));
assert.equal(word('2028-02-28T17:00:00Z'), word('2028-02-29T16:59:59Z'));
assert.notEqual(word('2028-02-29T16:59:59Z'), word('2028-02-29T17:00:00Z'));

// Exercise the renderer's actual clock setup and selection expression without
// making network requests for tasks or weather, or compiling the JSX renderer.
const renderer = fs.readFileSync(path.join(root, 'app/api/dashboard.png/route.tsx'), 'utf8');
const setup = renderer.match(/const now = new Date\(\);[\s\S]*?const vnTime = new Date\([^;]+;/)[0];
const selection = renderer.match(/const vocabCard = getWordOfTheDay\([^;]+;/)[0];
const rendererWord = (instant) => {
  class FrozenDate extends Date {
    constructor(...args) { super(...(args.length ? args : [instant])); }
  }
  return vm.runInNewContext(`${setup}\n${selection}\nvocabCard.word`, {
    Date: FrozenDate, getWordOfTheDay,
  });
};
for (const instant of instants) assert.equal(rendererWord(instant), word(instant), instant);
assert.equal(new Set(instants.map(rendererWord)).size, 1);
console.log(`PASS daily word and renderer parity, midnight, year and leap-day boundaries: ${process.env.TZ}`);
