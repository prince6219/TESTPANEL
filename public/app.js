const taskList = document.getElementById("task-list");
const taskTemplate = document.getElementById("task-template");
const taskForm = document.querySelector(".task-form");
const taskCount = document.getElementById("task-count");

const formatDate = (isoString) => {
  const date = new Date(isoString);
  return date.toLocaleString();
};

const updateCount = (count) => {
  taskCount.textContent = `${count} task${count === 1 ? "" : "s"}`;
};

const buildTask = (task) => {
  const fragment = taskTemplate.content.cloneNode(true);
  const card = fragment.querySelector(".task");
  card.dataset.id = task.id;

  fragment.querySelector(".task-title").textContent = task.title;
  fragment.querySelector(".task-description").textContent =
    task.description || "No description yet.";
  fragment.querySelector("[data-field='status']").value = task.status;
  fragment.querySelector("[data-field='description']").value =
    task.description || "";
  fragment.querySelector(".task-updated").textContent = formatDate(task.updated_at);

  return fragment;
};

const loadTasks = async () => {
  const response = await fetch("/api/tasks");
  const tasks = await response.json();

  taskList.innerHTML = "";
  tasks.forEach((task) => {
    taskList.appendChild(buildTask(task));
  });

  updateCount(tasks.length);
};

const createTask = async (payload) => {
  const response = await fetch("/api/tasks", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    alert(error.error || "Failed to create task.");
    return;
  }

  taskForm.reset();
  await loadTasks();
};

const updateTask = async (id, payload) => {
  const response = await fetch(`/api/tasks/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    alert(error.error || "Failed to update task.");
    return;
  }

  await loadTasks();
};

const deleteTask = async (id) => {
  const response = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
  if (!response.ok) {
    const error = await response.json();
    alert(error.error || "Failed to delete task.");
    return;
  }

  await loadTasks();
};

taskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(taskForm);

  await createTask({
    title: formData.get("title"),
    description: formData.get("description"),
    status: formData.get("status"),
  });
});

taskList.addEventListener("change", async (event) => {
  const field = event.target.dataset.field;
  if (!field) {
    return;
  }

  const card = event.target.closest(".task");
  const id = card.dataset.id;
  const status = card.querySelector("[data-field='status']").value;
  const description = card.querySelector("[data-field='description']").value;
  const title = card.querySelector(".task-title").textContent;

  await updateTask(id, { title, description, status });
});

taskList.addEventListener("click", async (event) => {
  const action = event.target.dataset.action;
  if (action !== "delete") {
    return;
  }

  const card = event.target.closest(".task");
  const id = card.dataset.id;
  await deleteTask(id);
});

loadTasks();
