/** Reads lists and todos from the Spring Boot API. */

export interface TodoList {
  id: number;
  name: string;
}

export interface Todo {
  id: number;
  title: string;
  completed: boolean;
}

/** The Spring Boot API could not be reached, or gave an answer we can't use. */
export class TodoApiError extends Error {}

export class TodoApi {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  async lists(): Promise<TodoList[]> {
    const lists = await this.get<TodoList[]>('/api/lists');
    if (lists === undefined) {
      throw new TodoApiError(`No todo API found at ${this.baseUrl}`);
    }
    return lists;
  }

  /** Returns undefined if the list does not exist. */
  todos(listId: number): Promise<Todo[] | undefined> {
    return this.get<Todo[]>(`/api/lists/${listId}/todos`);
  }

  /** Returns undefined on a 404. */
  private async get<T>(path: string): Promise<T | undefined> {
    const url = this.baseUrl + path;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (response.status === 404) {
        return undefined;
      }
      if (!response.ok) {
        throw new Error(`status ${response.status}`);
      }
      return (await response.json()) as T;
    } catch (cause) {
      throw new TodoApiError(`Could not read ${url}`, { cause });
    }
  }
}
