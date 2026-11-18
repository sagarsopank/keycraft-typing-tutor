import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { buildSync } from 'esbuild';

type Row = Record<string, unknown>;

function loadTrackingHandler(budget: { data: boolean | null; error: unknown }) {
  const writes: Array<{ table: string; row: Row }> = [];
  const budgetCalls: Row[] = [];
  const client = {
    rpc(name: string, args: Row) {
      assert.equal(name, 'consume_analytics_budget');
      budgetCalls.push(args);
      return Promise.resolve(budget);
    },
    auth: { async getUser() { return { data: { user: null } }; } },
    from(table: string) {
      let isInsert = false;
      const query = {
        select() { return query; },
        eq() { return query; },
        async maybeSingle() { return { data: isInsert ? { id: 'server-session-id' } : null, error: null }; },
        upsert(row: Row) { writes.push({ table, row }); isInsert = true; return query; },
        async insert(row: Row) { writes.push({ table, row }); return { error: null }; }
      };
      return query;
    }
  };
  const filename = new URL('../../supabase/functions/track-analytics/index.ts', import.meta.url);
  const compiled = buildSync({ stdin: { contents: readFileSync(filename, 'utf8'), loader: 'ts' },
    bundle: true, platform: 'node', format: 'cjs', write: false, external: ['jsr:*', 'npm:*'] }).outputFiles[0].text;
  let handler!: (request: Request) => Promise<Response>;
  runInNewContext(compiled, {
    Request, Response, Headers, URL, console,
    require(name: string) { return name.startsWith('npm:') ? { createClient: () => client } : {}; },
    Deno: { env: { get: () => 'test-only-placeholder' }, serve(fn: typeof handler) { handler = fn; } }
  });
  return { handler, writes, budgetCalls };
}

function trackingRequest(index: number, pagePath = 'practice') {
  return new Request('https://test.invalid/track-analytics', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventType: 'page_view', clientVisitId: `session-${index}`, visitorId: `visitor-${index}`, pagePath })
  });
}

test('tracking budget rejects rotated session IDs and alternating pages before any row writes', async () => {
  const { handler, writes, budgetCalls } = loadTrackingHandler({ data: false, error: null });
  const first = await handler(trackingRequest(1));
  const second = await handler(trackingRequest(2, 'lessons'));
  assert.equal(first.status, 429);
  assert.equal(second.status, 429);
  assert.equal(first.headers.get('Retry-After'), '60');
  assert.equal(budgetCalls.length, 2);
  assert.ok(budgetCalls.every((call) => call.p_new_session === true));
  assert.equal(writes.length, 0);
});

test('tracking fails closed if the database budget migration is unavailable', async () => {
  const { handler, writes } = loadTrackingHandler({ data: null, error: { message: 'RPC unavailable' } });
  assert.equal((await handler(trackingRequest(1))).status, 503);
  assert.equal(writes.length, 0);
});

test('allowed tracking still creates the session and page view', async () => {
  const { handler, writes } = loadTrackingHandler({ data: true, error: null });
  assert.equal((await handler(trackingRequest(1))).status, 200);
  assert.deepEqual(writes.map((write) => write.table), ['visitor_sessions', 'page_views']);
});

test('the landing route is accepted by the tracking allowlist', async () => {
  const { handler, writes } = loadTrackingHandler({ data: true, error: null });
  assert.equal((await handler(trackingRequest(1, 'home'))).status, 200);
  assert.equal(writes[1].row.page_path, 'home');
});

test('anonymous page view does not attribute user_id to previous account', async () => {
  const { handler, writes } = loadTrackingHandler({ data: true, error: null });
  assert.equal((await handler(trackingRequest(1, 'practice'))).status, 200);
  const pageViewWrite = writes.find((w) => w.table === 'page_views');
  assert.ok(pageViewWrite);
  assert.equal(pageViewWrite.row.user_id, null);
});
