package com.example.todo;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class TodoControllerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TodoRepository todos;

    @BeforeEach
    void clear() {
        todos.deleteAll();
    }

    @Test
    void createsAndListsInOrder() throws Exception {
        mvc.perform(post("/api/todos").contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"  Buy milk \"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Buy milk"))
                .andExpect(jsonPath("$.completed").value(false));
        todos.save(new Todo("Walk dog"));

        mvc.perform(get("/api/todos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].title").value("Buy milk"))
                .andExpect(jsonPath("$[1].title").value("Walk dog"));
    }

    @Test
    void rejectsBlankAndTooLongTitles() throws Exception {
        for (String title : new String[] {"   ", "x".repeat(201)}) {
            mvc.perform(post("/api/todos").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"title\":\"" + title + "\"}"))
                    .andExpect(status().isBadRequest());
        }
        assertEquals(0, todos.count());
    }

    @Test
    void updatesTitleAndCompleted() throws Exception {
        Long id = todos.save(new Todo("Old")).getId();

        mvc.perform(put("/api/todos/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"New\",\"completed\":true}"))
                .andExpect(status().isOk());

        Todo saved = todos.findById(id).orElseThrow();
        assertEquals("New", saved.getTitle());
        assertTrue(saved.isCompleted());
    }

    @Test
    void deletes() throws Exception {
        Long id = todos.save(new Todo("Temporary")).getId();

        mvc.perform(delete("/api/todos/" + id)).andExpect(status().isNoContent());

        assertEquals(0, todos.count());
    }

    @Test
    void unknownIdIsNotFound() throws Exception {
        mvc.perform(delete("/api/todos/999999")).andExpect(status().isNotFound());
        mvc.perform(put("/api/todos/999999").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"x\",\"completed\":false}"))
                .andExpect(status().isNotFound());
    }
}
