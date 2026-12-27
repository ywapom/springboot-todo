import type { Todo, TodoList } from './todo-api.ts';

export interface Totals {
  total: number;
  completed: number;
  percentDone: number;
}

export interface ListStats extends Totals {
  id: number;
  name: string;
}

export interface Stats extends Totals {
  lists: ListStats[];
}

export function calculateStats(lists: { list: TodoList; todos: Todo[] }[]): Stats {
  return {
    ...totals(lists.flatMap(({ todos }) => todos)),
    lists: lists.map(({ list, todos }) => ({ id: list.id, name: list.name, ...totals(todos) })),
  };
}

function totals(todos: Todo[]): Totals {
  const total = todos.length;
  const completed = todos.filter((todo) => todo.completed).length;
  // Rounded down, so that 100 always means everything is done. An empty list is 0.
  const percentDone = total === 0 ? 0 : Math.floor((completed * 100) / total);
  return { total, completed, percentDone };
}
