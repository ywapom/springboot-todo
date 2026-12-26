const API = "/api";
const $ = (id) => document.getElementById(id);

let lists = [];
let currentId = Number(localStorage.getItem("list")); // The open list, remembered between visits.
let todos = [];
let filter = "all";

async function request(method, path, body) {
  const response = await fetch(API + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Server answered ${response.status}`);
  return response.status === 204 ? null : response.json();
}

// Runs a change, then reloads everything so the page always shows what is saved.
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
    lists = await request("GET", "/lists");
    if (!lists.some((list) => list.id === currentId)) currentId = lists[0]?.id;
    todos = currentId ? await request("GET", `/lists/${currentId}/todos`) : [];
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

function openList(id) {
  currentId = id;
  localStorage.setItem("list", id);
}

function render() {
  const current = lists.find((list) => list.id === currentId);
  $("lists").replaceChildren(...lists.map(renderListButton));
  $("name").textContent = current ? current.name : "Todos";
  $("current").hidden = !current;

  const visible = todos.filter((t) => filter === "all" || t.completed === (filter === "done"));
  const left = todos.filter((t) => !t.completed).length;

  $("list").replaceChildren(...visible.map(renderTodo));
  $("count").textContent = todos.length ? `${left} left` : "";
  $("empty").hidden = visible.length > 0;
  $("empty").textContent = !current ? "No lists yet. Add your first list above."
    : todos.length ? `No ${filter} todos.` : "Nothing to do yet. Add your first todo above.";
  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  });
}

function renderListButton(list) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = list.name;
  button.setAttribute("aria-pressed", String(list.id === currentId));
  button.addEventListener("click", () => run(async () => openList(list.id)));
  return button;
}

function renderTodo(todo) {
  const item = document.createElement("li");
  item.classList.toggle("done", todo.completed);

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = todo.completed;
  checkbox.setAttribute("aria-label", `Done: ${todo.title}`);
  checkbox.addEventListener("change", () =>
    run(() => request("PUT", `/todos/${todo.id}`, { title: todo.title, completed: checkbox.checked })));

  // textContent, not innerHTML, so a title containing HTML is shown as plain text.
  const title = document.createElement("button");
  title.type = "button";
  title.className = "title";
  title.title = "Click to edit";
  title.textContent = todo.title;
  title.addEventListener("click", () =>
    startEdit(title, "Edit todo", 200, (value) =>
      request("PUT", `/todos/${todo.id}`, { title: value, completed: todo.completed })));

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "delete";
  remove.textContent = "Delete";
  remove.setAttribute("aria-label", `Delete: ${todo.title}`);
  remove.addEventListener("click", () => run(() => request("DELETE", `/todos/${todo.id}`)));

  item.append(checkbox, title, remove);
  return item;
}

// Enter or clicking away saves. Escape cancels.
function startEdit(element, label, maxLength, save) {
  const input = document.createElement("input");
  input.className = "edit";
  input.maxLength = maxLength;
  input.value = element.textContent;
  input.setAttribute("aria-label", label);

  let finished = false;
  const finish = (keep) => {
    if (finished) return;
    finished = true;
    const value = input.value.trim();
    const changed = keep && value && value !== element.textContent;
    input.replaceWith(element);
    if (changed) run(() => save(value));
  };
  input.addEventListener("blur", () => finish(true));
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") finish(true);
    if (event.key === "Escape") finish(false);
  });

  element.replaceWith(input);
  input.focus();
}

$("add").addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = $("title").value.trim();
  if (!title) return;
  if (await run(() => request("POST", `/lists/${currentId}/todos`, { title }))) $("title").value = "";
});

$("add-list").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("list-name").value.trim();
  if (!name) return;
  const added = await run(async () => openList((await request("POST", "/lists", { name })).id));
  if (added) $("list-name").value = "";
});

$("name").addEventListener("click", () => {
  const id = currentId;
  if (id) startEdit($("name"), "Rename list", 100, (name) => request("PUT", `/lists/${id}`, { name }));
});

$("delete-list").addEventListener("click", () => {
  const id = currentId;
  if (todos.length && !confirm(`Delete "${$("name").textContent}" and its ${todos.length} todo(s)?`)) return;
  run(() => request("DELETE", `/lists/${id}`));
});

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    render();
  });
});

run(async () => {});
