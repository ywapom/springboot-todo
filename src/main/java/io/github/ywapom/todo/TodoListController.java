package io.github.ywapom.todo;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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

/** The REST API for the lists that hold todos. */
@RestController
@RequestMapping("/api/lists")
public class TodoListController {

    record SaveList(@NotBlank @Size(max = 100) String name) {
    }

    private final TodoListRepository lists;

    public TodoListController(TodoListRepository lists) {
        this.lists = lists;
    }

    @GetMapping
    public List<TodoList> list() {
        return lists.findAllByOrderByIdAsc();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TodoList create(@Valid @RequestBody SaveList request) {
        return lists.save(new TodoList(request.name().strip()));
    }

    @PutMapping("/{id}")
    public TodoList rename(@PathVariable Long id, @Valid @RequestBody SaveList request) {
        TodoList list = find(id);
        list.setName(request.name().strip());
        return lists.save(list);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        lists.delete(find(id));
    }

    private TodoList find(Long id) {
        return lists.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No list with id " + id));
    }
}
