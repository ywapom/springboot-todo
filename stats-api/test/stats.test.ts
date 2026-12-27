import assert from 'node:assert/strict';
import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test, type TestContext } from 'node:test';

import { buildApp } from '../src/app.ts';
import { TodoApi } from '../src/todo-api.ts';

/** Starts a stand-in for the Spring Boot API. A path that is not in `responses` gives a 404. */
function fakeTodoApi(t: TestContext, responses: Record<string, unknown>, status = 200): Promise<string> {
  return startServer(t, (request, response) => {
    const body = responses[request.url ?? ''];
    response.writeHead(body === undefined ? 404 : status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(body ?? {}));
  });
}

async function startServer(t: TestContext, listener: RequestListener): Promise<string> {
  const server = createServer(listener);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

function todos(completed: number, open: number) {
  return Array.from({ length: completed + open }, (_, i) => ({
    id: i + 1,
    title: `Todo ${i + 1}`,
    completed: i < completed,
  }));
}

async function getStats(todoApiUrl: string, timeoutMs?: number) {
  const response = await buildApp(new TodoApi(todoApiUrl, timeoutMs)).inject('/api/stats');
  return { status: response.statusCode, body: response.json() };
}

test('returns totals and percent done per list and overall', async (t) => {
  const url = await fakeTodoApi(t, {
    '/api/lists': [{ id: 1, name: 'Home' }, { id: 2, name: 'Work' }, { id: 3, name: 'Empty' }],
    '/api/lists/1/todos': todos(1, 2),
    '/api/lists/2/todos': todos(2, 0),
    '/api/lists/3/todos': [],
  });

  assert.deepEqual(await getStats(url), {
    status: 200,
    body: {
      total: 5,
      completed: 3,
      percentDone: 60,
      lists: [
        { id: 1, name: 'Home', total: 3, completed: 1, percentDone: 33 },
        { id: 2, name: 'Work', total: 2, completed: 2, percentDone: 100 },
        { id: 3, name: 'Empty', total: 0, completed: 0, percentDone: 0 },
      ],
    },
  });
});

test('returns zeros when there are no lists', async (t) => {
  const url = await fakeTodoApi(t, { '/api/lists': [] });

  assert.deepEqual((await getStats(url)).body, { total: 0, completed: 0, percentDone: 0, lists: [] });
});

test('does not say 100 percent while a todo is open', async (t) => {
  const url = await fakeTodoApi(t, {
    '/api/lists': [{ id: 1, name: 'Home' }],
    '/api/lists/1/todos': todos(199, 1),
  });

  assert.equal((await getStats(url)).body.percentDone, 99);
});

test('leaves out a list that is deleted while the stats are read', async (t) => {
  const url = await fakeTodoApi(t, {
    '/api/lists': [{ id: 1, name: 'Home' }, { id: 2, name: 'Deleted' }],
    '/api/lists/1/todos': todos(1, 0),
  });

  const { status, body } = await getStats(url);
  assert.equal(status, 200);
  assert.deepEqual(body.lists.map((list: { name: string }) => list.name), ['Home']);
});

test('returns 502 when the todo API fails', async (t) => {
  const url = await fakeTodoApi(t, { '/api/lists': [] }, 500);

  assert.equal((await getStats(url)).status, 502);
});

test('returns 502 when the todo API is not running', async () => {
  // Nothing listens on port 1.
  const { status, body } = await getStats('http://127.0.0.1:1');
  assert.equal(status, 502);
  assert.match(body.error, /Spring Boot app/);
});

test('returns 502 instead of hanging when the todo API does not answer', { timeout: 5000 }, async (t) => {
  const url = await startServer(t, () => {});

  assert.equal((await getStats(url, 50)).status, 502);
});

test('reports its own health without the todo API', async () => {
  const response = await buildApp(new TodoApi('http://127.0.0.1:1')).inject('/health');
  assert.equal(response.statusCode, 200);
});
