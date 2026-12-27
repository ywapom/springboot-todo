package io.github.ywapom.todo;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** The REST API for todos. A todo is created and listed through the list it belongs to. */
@RestController
@RequestMapping("/api")
public class TodoController {

    record CreateTodo(@NotBlank @Size(max = 200) String title) {
    }

    record UpdateTodo(@NotBlank @Size(max = 200) String title, @NotNull Boolean completed) {
    }

    private final TodoRepository todos;
    private final TodoListRepository lists;

    public TodoController(TodoRepository todos, TodoListRepository lists) {
        this.todos = todos;
        this.lists = lists;
    }

    @GetMapping("/lists/{listId}/todos")
    public List<Todo> list(@PathVariable Long listId) {
        return todos.findByListIdOrderByIdAsc(findList(listId).getId());
    }

    @PostMapping("/lists/{listId}/todos")
    @ResponseStatus(HttpStatus.CREATED)
    public Todo create(@PathVariable Long listId, @Valid @RequestBody CreateTodo request) {
        return todos.save(new Todo(findList(listId), request.title().strip()));
    }

    @PutMapping("/todos/{id}")
    public Todo update(@PathVariable Long id, @Valid @RequestBody UpdateTodo request) {
        Todo todo = find(id);
        todo.setTitle(request.title().strip());
        todo.setCompleted(request.completed());
        return todos.save(todo);
    }

    @DeleteMapping("/todos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        todos.delete(find(id));
    }

    private Todo find(Long id) {
        return todos.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No todo with id " + id));
    }

    private TodoList findList(Long id) {
        return lists.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No list with id " + id));
    }
}
