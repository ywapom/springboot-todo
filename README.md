# Todo app

A small todo app: a Spring Boot REST API, a web page that uses it, and a database file that keeps your todos between restarts.

## Run it

You need a JDK, version 17 or newer. Check with `java -version`. If you don't have one, install [Eclipse Temurin](https://adoptium.net), which is free.

```
git clone https://github.com/ywapom/springboot-todo.git
cd springboot-todo
./mvnw spring-boot:run
```

Open http://localhost:8080. Press Ctrl+C in the terminal to stop.

The first run downloads Maven and the libraries, so it needs internet and takes longer than later runs.

## Run the tests

```
./mvnw test
```

## Where things are

| File | What it does |
| --- | --- |
| `src/main/java/com/example/todo/Todo.java` | The todo and its database table |
| `src/main/java/com/example/todo/TodoRepository.java` | Reads and writes the database |
| `src/main/java/com/example/todo/TodoController.java` | The REST API |
| `src/main/resources/static/` | The web page |
| `src/main/resources/application.properties` | Settings, such as the port |
| `data/` | Your saved todos, created on first run. Delete it to start over |

## API

| Method | Path | Body |
| --- | --- | --- |
| GET | `/api/todos` | |
| POST | `/api/todos` | `{"title": "Buy milk"}` |
| PUT | `/api/todos/{id}` | `{"title": "Buy milk", "completed": true}` |
| DELETE | `/api/todos/{id}` | |

```
curl -X POST localhost:8080/api/todos -H 'Content-Type: application/json' -d '{"title":"Buy milk"}'
```

## If something goes wrong

- **Port 8080 is in use:** run `./mvnw spring-boot:run -Dspring-boot.run.arguments=--server.port=8081` and open port 8081.
- **"Permission denied" on `mvnw`:** run `chmod +x mvnw`.
- **"release version 17 not supported":** your JDK is older than 17.
