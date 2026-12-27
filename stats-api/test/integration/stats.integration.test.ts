import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ListStats, Stats } from '../../src/stats.ts';
import type { Todo, TodoList } from '../../src/todo-api.ts';

// Both services must be running. From the repository's root: docker compose up -d --build --wait
const todoApiUrl = process.env.TODO_API_URL ?? 'http://localhost:8080';
const statsApiUrl = process.env.STATS_API_URL ?? 'http://localhost:3000';

async function send<T>(method: string, url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  assert.ok(response.ok, `${method} ${url} returned ${response.status}`);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

async function statsFor(listId: number): Promise<ListStats | undefined> {
  const stats = await send<Stats>('GET', `${statsApiUrl}/api/stats`);
  return stats.lists.find((list) => list.id === listId);
}

test('counts the todos of a list in the real Spring Boot API', async (t) => {
  // Use a list of its own and delete it afterwards, so existing todos are left alone.
  const name = 'Integration test';
  const { id } = await send<TodoList>('POST', `${todoApiUrl}/api/lists`, { name });
  t.after(() => send('DELETE', `${todoApiUrl}/api/lists/${id}`));

  assert.deepEqual(await statsFor(id), { id, name, total: 0, completed: 0, percentDone: 0 });

  for (const title of ['One', 'Two', 'Three']) {
    const todo = await send<Todo>('POST', `${todoApiUrl}/api/lists/${id}/todos`, { title });
    if (title !== 'Three') {
      await send('PUT', `${todoApiUrl}/api/todos/${todo.id}`, { title, completed: true });
    }
  }

  assert.deepEqual(await statsFor(id), { id, name, total: 3, completed: 2, percentDone: 66 });
});
