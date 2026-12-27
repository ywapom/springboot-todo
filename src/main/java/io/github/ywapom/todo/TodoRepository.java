package io.github.ywapom.todo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

/** Spring Data writes the SQL for these methods from their names. */
public interface TodoRepository extends JpaRepository<Todo, Long> {

    List<Todo> findByListIdOrderByIdAsc(Long listId);
}
