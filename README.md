# Todo app

[![Tests](https://github.com/ywapom/springboot-todo/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/ywapom/springboot-todo/actions/workflows/test.yml)

A small todo app: a Spring Boot REST API, a web page that uses it, and a PostgreSQL database that keeps your lists and todos. Next to it is an optional stats API in Node.js and TypeScript.

## Run it

You need:

- A JDK, version 17 or newer. Check with `java -version`. If you don't have one, install [Eclipse Temurin](https://adoptium.net), which is free.
- Docker, which runs PostgreSQL. On a Mac or Windows, install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and start it.

```
git clone https://github.com/ywapom/springboot-todo.git
cd springboot-todo
docker compose up -d --wait
./mvnw spring-boot:run
```

Open http://localhost:8080. Press Ctrl+C in the terminal to stop the app, and run `docker compose down` to stop PostgreSQL. Your todos are kept in a Docker volume. To delete them and start over, run `docker compose down -v`.

The first run downloads PostgreSQL, Maven and the libraries, so it needs internet and takes longer than later runs.

## Run the stats API

The stats API is a second, smaller service in `stats-api/`. It gets the todos from the Spring Boot API and returns how many are done. It never touches the database itself.

You need [Node.js](https://nodejs.org) 22.18 or newer. Check with `node -v`. Leave the Spring Boot app running, and in a second terminal run:

```
cd stats-api
npm install
npm start
```

Then open http://localhost:3000/api/stats:

```json
{
  "total": 5,
  "completed": 3,
  "percentDone": 60,
  "lists": [
    { "id": 1, "name": "Home", "total": 3, "completed": 1, "percentDone": 33 },
    { "id": 2, "name": "Work", "total": 2, "completed": 2, "percentDone": 100 }
  ]
}
```

`percentDone` is rounded down, so 100 always means everything is done. An empty list is 0.

| Method | Path | What it returns |
| --- | --- | --- |
| GET | `/api/stats` | Totals and percent done, overall and per list. 502 if the Spring Boot app can't be reached |
| GET | `/health` | `{"status":"ok"}` when the stats API itself is running |

Two environment variables change its settings: `PORT` (default `3000`) and `TODO_API_URL` (default `http://localhost:8080`).

## Run the tests

```
./mvnw test
```

Docker must be running. The tests start their own throwaway PostgreSQL with [Testcontainers](https://testcontainers.com), so they never touch your todos. GitHub Actions runs the same command on every push.

The stats API has its own tests, which need neither Docker nor the Spring Boot app. GitHub Actions runs these too:

```
cd stats-api
npm run typecheck
npm test
```

## Database

```mermaid
erDiagram
    todo_list ||--o{ todo : holds
    todo_list {
        bigint id PK
        varchar(100) name
    }
    todo {
        bigint id PK
        bigint list_id FK
        varchar(200) title
        boolean completed
    }
```

Every todo belongs to exactly one list. The foreign key uses `ON DELETE CASCADE`, so deleting a list deletes its todos, and an index on `(list_id, id)` serves the query that loads a list's todos in order.

[Flyway](https://github.com/flyway/flyway) creates the tables when the app starts, from the SQL files in `src/main/resources/db/migration/`. To change the schema, add a new file such as `V2__add_due_date.sql`. Don't edit one that has already run.

## Where things are

| File | What it does |
| --- | --- |
| `src/main/resources/db/migration/` | The SQL that creates the tables |
| `src/main/java/com/example/todo/Todo.java`, `TodoList.java` | The two tables as Java classes |
| `src/main/java/com/example/todo/*Repository.java` | Read and write the database |
| `src/main/java/com/example/todo/*Controller.java` | The REST API |
| `src/main/resources/static/` | The web page |
| `src/main/resources/application.properties` | Settings, such as the port and the database |
| `compose.yaml` | PostgreSQL in Docker |
| `stats-api/src/` | The stats API: `app.ts` has its routes, `stats.ts` does the counting, `todo-api.ts` calls Spring Boot |
| `.github/workflows/test.yml` | Runs the tests on every push |

## API

| Method | Path | Body |
| --- | --- | --- |
| GET | `/api/lists` | |
| POST | `/api/lists` | `{"name": "Home"}` |
| PUT | `/api/lists/{id}` | `{"name": "House"}` |
| DELETE | `/api/lists/{id}` | |
| GET | `/api/lists/{listId}/todos` | |
| POST | `/api/lists/{listId}/todos` | `{"title": "Buy milk"}` |
| PUT | `/api/todos/{id}` | `{"title": "Buy milk", "completed": true}` |
| DELETE | `/api/todos/{id}` | |

A new database starts with one list, whose id is 1:

```
curl -X POST localhost:8080/api/lists/1/todos -H 'Content-Type: application/json' -d '{"title":"Buy milk"}'
```

## If something goes wrong

- **Port 8080 is in use:** run `./mvnw spring-boot:run -Dspring-boot.run.arguments=--server.port=8081` and open port 8081. Start the stats API with `TODO_API_URL=http://localhost:8081 npm start`.
- **Port 3000 is in use:** start the stats API with `PORT=3001 npm start`.
- **The stats API says the todo API is not available:** start the Spring Boot app.
- **"Permission denied" on `mvnw`:** run `chmod +x mvnw`.
- **"release version 17 not supported":** your JDK is older than 17.
- **"Connection to localhost:5432 refused":** PostgreSQL isn't running. Start Docker, then run `docker compose up -d --wait`.
- **Port 5432 is in use:** you have another PostgreSQL running. Stop it, or change `127.0.0.1:5432:5432` in `compose.yaml` to `127.0.0.1:5433:5432` and `5432` in `application.properties` to `5433`.
