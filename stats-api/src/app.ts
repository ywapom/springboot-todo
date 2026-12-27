import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';

import { calculateStats, type Stats } from './stats.ts';
import { type TodoApi, TodoApiError } from './todo-api.ts';

export function buildApp(todoApi: TodoApi, options: FastifyServerOptions = {}): FastifyInstance {
  const app = Fastify(options);

  app.get('/health', async () => ({ status: 'ok' }));

  app.get('/api/stats', async (request, reply): Promise<Stats | { error: string }> => {
    try {
      const lists = await todoApi.lists();
      const withTodos = await Promise.all(
        lists.map(async (list) => ({ list, todos: await todoApi.todos(list.id) })),
      );
      // A list can be deleted between the two requests. Leave it out.
      return calculateStats(withTodos.flatMap(({ list, todos }) => (todos ? [{ list, todos }] : [])));
    } catch (error) {
      if (!(error instanceof TodoApiError)) {
        throw error;
      }
      request.log.error(error);
      reply.code(502);
      return { error: 'The todo API is not available or too slow. Is the Spring Boot app running?' };
    }
  });

  return app;
}
