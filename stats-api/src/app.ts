import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';

import { calculateStats, type Stats } from './stats.ts';
import { TodoApi, TodoApiError } from './todo-api.ts';

export function buildApp(todoApiUrl: string, options: FastifyServerOptions = {}): FastifyInstance {
  const app = Fastify(options);
  const todoApi = new TodoApi(todoApiUrl);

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
      return { error: 'The todo API is not available. Is the Spring Boot app running?' };
    }
  });

  return app;
}
