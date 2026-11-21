import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const compiled = ts.transpileModule(fs.readFileSync(new URL('../lib/task-deadline-label.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const lib = {};
vm.runInNewContext(compiled, { exports: lib, Date, Intl });
const { taskBadge, vietnamDateString } = lib;
const today = '2026-11-21'; // Saturday
const badge = (dueDate, status = 'Inbox', tag = status) => ({ ...taskBadge({ dueDate, status, tag }, today) });

// 17:30 UTC is already the next calendar day in Vietnam.
assert.equal(vietnamDateString(new Date('2026-11-20T17:30:00Z')), today);
assert.deepEqual(badge('2026-11-19'), { text: 'Quá hạn 2 ngày', urgent: true });
assert.deepEqual(badge('2026-10-31'), { text: 'Quá hạn 21 ngày', urgent: true });
assert.deepEqual(badge('2026-11-21T09:00:00.000+07:00'), { text: 'Hôm nay', urgent: true });
assert.deepEqual(badge('2026-11-22'), { text: 'Ngày mai', urgent: false });
assert.deepEqual(badge('2026-11-23'), { text: 'T2 23/11', urgent: false });
assert.deepEqual(badge('2026-11-27'), { text: 'T6 27/11', urgent: false });
assert.deepEqual(badge('2026-11-28'), { text: '28/11', urgent: false });
assert.deepEqual(badge('2027-01-05'), { text: '5/1', urgent: false });
// A deadline outranks the status tag, including for tasks in progress.
assert.deepEqual(badge('2026-11-22', 'Doing', 'Đang làm'), { text: 'Ngày mai', urgent: false });
// Without a deadline the status tag stays, and only Doing is emphasised.
assert.deepEqual(badge(null, 'Doing', 'Đang làm'), { text: 'Đang làm', urgent: true });
assert.deepEqual(badge(null, 'Next', 'Ưu tiên'), { text: 'Ưu tiên', urgent: false });
assert.deepEqual(badge('không rõ', 'Inbox', 'Inbox'), { text: 'Inbox', urgent: false });
assert.equal(taskBadge({ dueDate: null, status: 'Inbox' }, today), null);
console.log('task deadline label tests passed');
