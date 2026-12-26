const API = "/api/todos";
const $ = (id) => document.getElementById(id);

let todos = [];
let filter = "all";

async function request(method, path = "", body) {
  const response = await fetch(API + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Server answered ${response.status}`);
  return response.status === 204 ? null : response.json();
}

// Runs a change, then reloads the list so the page always shows what is saved.
async function run(change) {
  let ok = true;
  try {
    await change();
    $("error").hidden = true;
  } catch (error) {
    ok = false;
    showError(error);
  }
  try {
    todos = await request("GET");
  } catch (error) {
    ok = false;
    showError(error);
  }
  render();
  return ok;
}

function showError(error) {
  console.error(error);
  $("error").textContent = "That didn't work. Check that the app is still running, then try again.";
  $("error").hidden = false;
}

function render() {
  const visible = todos.filter((t) => filter === "all" || t.completed === (filter === "done"));
  const left = todos.filter((t) => !t.completed).length;

  $("list").replaceChildren(...visible.map(renderTodo));
  $("count").textContent = todos.length ? `${left} left` : "";
  $("empty").hidden = visible.length > 0;
  $("empty").textContent = todos.length ? `No ${filter} todos.` : "Nothing to do yet. Add your first todo above.";
  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  });
}

function renderTodo(todo) {
  const item = document.createElement("li");
  item.classList.toggle("done", todo.completed);

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = todo.completed;
  checkbox.setAttribute("aria-label", `Done: ${todo.title}`);
  checkbox.addEventListener("change", () =>
    run(() => request("PUT", `/${todo.id}`, { title: todo.title, completed: checkbox.checked })));

  // textContent, not innerHTML, so a title containing HTML is shown as plain text.
  const title = document.createElement("button");
  title.type = "button";
  title.className = "title";
  title.title = "Click to edit";
  title.textContent = todo.title;
  title.addEventListener("click", () => startEdit(todo, title));

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "delete";
  remove.textContent = "Delete";
  remove.setAttribute("aria-label", `Delete: ${todo.title}`);
  remove.addEventListener("click", () => run(() => request("DELETE", `/${todo.id}`)));

  item.append(checkbox, title, remove);
  return item;
}

// Enter or clicking away saves. Escape cancels.
function startEdit(todo, title) {
  const input = document.createElement("input");
  input.className = "edit";
  input.maxLength = 200;
  input.value = todo.title;
  input.setAttribute("aria-label", "Edit todo");

  let finished = false;
  const finish = (save) => {
    if (finished) return;
    finished = true;
    const value = input.value.trim();
    if (save && value && value !== todo.title) {
      run(() => request("PUT", `/${todo.id}`, { title: value, completed: todo.completed }));
    } else {
      input.replaceWith(title);
    }
  };
  input.addEventListener("blur", () => finish(true));
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") finish(true);
    if (event.key === "Escape") finish(false);
  });

  title.replaceWith(input);
  input.focus();
}

$("add").addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = $("title").value.trim();
  if (!title) return;
  if (await run(() => request("POST", "", { title }))) $("title").value = "";
});

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    render();
  });
});

run(async () => {});
