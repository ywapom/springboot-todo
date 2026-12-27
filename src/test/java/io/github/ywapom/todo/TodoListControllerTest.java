package io.github.ywapom.todo;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Import(PostgresContainer.class)
class TodoListControllerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TodoListRepository lists;

    @Autowired
    TodoRepository todos;

    @BeforeEach
    void clear() {
        lists.deleteAll();
    }

    @Test
    void createsAndListsInOrder() throws Exception {
        mvc.perform(post("/api/lists").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"  Home \"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Home"));
        lists.save(new TodoList("Work"));

        mvc.perform(get("/api/lists"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].name").value("Home"))
                .andExpect(jsonPath("$[1].name").value("Work"));
    }

    @Test
    void rejectsBlankAndTooLongNames() throws Exception {
        for (String name : new String[] {"   ", "x".repeat(101)}) {
            mvc.perform(post("/api/lists").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"name\":\"" + name + "\"}"))
                    .andExpect(status().isBadRequest());
        }
        assertEquals(0, lists.count());
    }

    @Test
    void renames() throws Exception {
        Long id = lists.save(new TodoList("Old")).getId();

        mvc.perform(put("/api/lists/" + id).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"New\"}"))
                .andExpect(status().isOk());

        assertEquals("New", lists.findById(id).orElseThrow().getName());
    }

    @Test
    void deletingAListDeletesOnlyItsTodos() throws Exception {
        TodoList home = lists.save(new TodoList("Home"));
        TodoList work = lists.save(new TodoList("Work"));
        todos.save(new Todo(home, "Buy milk"));
        todos.save(new Todo(work, "Send report"));

        mvc.perform(delete("/api/lists/" + home.getId())).andExpect(status().isNoContent());

        List<Todo> left = todos.findAll();
        assertEquals(1, left.size());
        assertEquals("Send report", left.get(0).getTitle());
    }

    @Test
    void unknownIdIsNotFound() throws Exception {
        mvc.perform(delete("/api/lists/999999")).andExpect(status().isNotFound());
        mvc.perform(put("/api/lists/999999").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"x\"}"))
                .andExpect(status().isNotFound());
    }
}
