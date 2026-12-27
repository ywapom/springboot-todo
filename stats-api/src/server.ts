import { buildApp } from './app.ts';
import { TodoApi } from './todo-api.ts';

// Like the Spring Boot app, only accept connections from this computer. Docker needs 0.0.0.0.
const host = process.env.HOST ?? 'localhost';
const port = Number(process.env.PORT ?? 3000);
const todoApiUrl = process.env.TODO_API_URL ?? 'http://localhost:8080';

const app = buildApp(new TodoApi(todoApiUrl), { logger: true });

await app.listen({ host, port });
