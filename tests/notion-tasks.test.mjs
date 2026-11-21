import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const compile = (file) => ts.transpileModule(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
}).outputText;
const env = {};
const calls = [];
let pages = [];
class FrozenDate extends Date {
  constructor(...args) { super(...(args.length ? args : ['2026-11-16T18:00:00Z'])); }
}
const notion = {};
const deadline = {};
vm.runInNewContext(compile('../lib/task-deadline-label.ts'), { exports: deadline, Date: FrozenDate, Intl });
vm.runInNewContext(compile('../lib/notion.ts'), {
  exports: notion, process: { env }, Date: FrozenDate, Intl,
  fetch: async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body), cache: options.cache });
    assert.ok(pages.length, 'Unexpected network request');
    const page = pages.shift();
    if (page instanceof Error) throw page;
    return { ok: true, json: async () => page, ...page };
  },
});
const row = (id, status = 'Inbox', due = null, priority = undefined) => ({
  id, properties: { 'Task name': { title: [{ plain_text: id }] }, Status: { status: { name: status } },
    'Due Date': { date: { start: due } }, Priority: { select: { name: priority } } },
});
const page = (results, next = null) => ({ results, has_more: !!next, next_cursor: next });
const ids = (tasks) => Array.from(tasks, t => t.id);
await assert.rejects(notion.fetchNotionTasks(), /Chưa kết nối Notion/);
assert.equal(calls.length, 0);
env.NOTION_API_KEY = 'isolated-test-value';
env.NOTION_DATABASE_ID = 'configured-database';
pages = [{ ok: false, status: 401 }];
await assert.rejects(notion.fetchNotionTasks(), /Không tải được công việc/);
pages = [new Error('network problem')];
await assert.rejects(notion.fetchNotionTasks(), /Không tải được công việc/);
pages = [page([])];
assert.deepEqual(ids(await notion.fetchNotionTasks()), []);
assert.match(calls.at(-1).url, /configured-database\/query$/);
assert.equal(calls.at(-1).cache, 'no-store');
assert.equal(calls.at(-1).body.filter.status.does_not_equal, 'Done');
pages = [page([], null)];
await notion.fetchNotionTasks(undefined, 'explicit-database');
assert.match(calls.at(-1).url, /explicit-database\/query$/);

pages = [page(Array.from({ length: 100 }, (_, i) => row(`done-${i}`, 'Done')), 'page-2'),
  page([row('active-beyond-first-100')])];
assert.deepEqual(ids(await notion.fetchNotionTasks(undefined, undefined, 'all_active', 5)), ['active-beyond-first-100']);
assert.equal(calls.at(-1).body.start_cursor, 'page-2');

const entries = [row('backfill'), row('done', 'Done'), row('utc-yesterday', 'Inbox', '2026-11-16'),
  row('vn-today', 'Inbox', '2026-11-17'), row('doing', 'Doing'), row('next', 'Next'), row('high', 'Inbox', null, 'High')];
for (const [mode, limit, expected] of [
  ['all_active', 5, ['backfill', 'utc-yesterday', 'vn-today', 'doing', 'next']],
  ['doing_only', 5, ['doing']], ['high_priority', 5, ['high']],
  ['today_next', 3, ['vn-today', 'doing', 'next']],
  ['today_next', 5, ['vn-today', 'doing', 'next', 'backfill', 'utc-yesterday']],
]) {
  pages = [page(entries.slice(0, 3), 'later'), page(entries.slice(3))];
  assert.deepEqual(ids(await notion.fetchNotionTasks(undefined, undefined, mode, limit)), expected, mode);
}
pages = [page([row('partial')], 'later'), { ok: false }];
await assert.rejects(notion.fetchNotionTasks(), /Không tải được công việc/);
pages = [{ results: [], has_more: true, next_cursor: null }];
await assert.rejects(notion.fetchNotionTasks(), /Không tải được công việc/);

// Execute the route's JSX branches, isolating every content/network dependency.
let routeTasks = [];
let routeError = null;
const renderer = {};
vm.runInNewContext(compile('../app/api/dashboard.png/route.tsx'), {
  exports: renderer, URL, Date: FrozenDate,
  require: (name) => {
    if (name === 'react/jsx-runtime') return require(name);
    if (name === 'next/og') return { ImageResponse: class { constructor(element) { this.element = element; } } };
    if (name === 'next/server') return {};
    if (name === '@/lib/notion') return { ...notion, fetchNotionTasks: async (_key, _db, _filter, limit) => {
      assert.equal(limit, 5); if (routeError) throw routeError; return routeTasks;
    } };
    if (name === '@/lib/cloud-settings') return { getCloudSettings: async () => ({}) };
    if (name === '@/lib/lunar') return { solarToLunar: () => ({ formatted: '' }) };
    if (name === '@/lib/weather') return { fetchWeather: async () => null };
    if (name === '@/lib/vocab') return { getWordOfTheDay: () => null };
    if (name === '@/lib/task-deadline-label') return deadline;
    if (name === '@/lib/dashboard-display-settings') return { SECTION_TITLES: {}, sectionTitle: () => 'Tasks' };
    throw new Error(`Unexpected import ${name}`);
  },
});
const text = (node) => node == null ? '' : Array.isArray(node) ? node.map(text).join(' ') : typeof node === 'object' ? text(node.props?.children) : String(node);
const render = async () => text((await renderer.GET({ url: 'https://example.test/api/dashboard.png?weather=0&vocab=0&quoteBox=0&limit=9' })).element);
routeError = new notion.NotionTasksError('Chưa kết nối Notion: thiếu cấu hình truy cập công việc.');
assert.match(await render(), /Chưa kết nối Notion/);
assert.doesNotMatch(await render(), /Không có công việc/);
routeError = new notion.NotionTasksError();
assert.match(await render(), /Không tải được công việc từ Notion/);
routeError = null;
assert.match(await render(), /Không có công việc/);
routeTasks = [{ id: 'real', title: 'Actual Notion task', status: 'Doing', dueDate: null }];
assert.match(await render(), /Actual Notion task/);
routeTasks = [{ id: 'late', title: 'Late task', status: 'Inbox', tag: 'Inbox', dueDate: '2026-11-15' }];
assert.match(await render(), /Quá hạn 2 ngày/);
console.log('PASS Notion errors, empty results, configured database, pagination, filters, Vietnam date and image task states');
