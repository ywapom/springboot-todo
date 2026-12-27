import { buildApp } from './app.ts';

const port = Number(process.env.PORT ?? 3000);
const todoApiUrl = process.env.TODO_API_URL ?? 'http://localhost:8080';

const app = buildApp(todoApiUrl, { logger: true });

// Like the Spring Boot app, only accept connections from this computer.
await app.listen({ host: 'localhost', port });
