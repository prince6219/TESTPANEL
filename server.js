const express = require("express");
const path = require("path");

const database = require("./db");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/tasks", async (_req, res) => {
  try {
    const rows = await database.all(
      "SELECT id, title, description, status, created_at, updated_at FROM tasks ORDER BY created_at DESC"
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Failed to load tasks." });
  }
});

app.post("/api/tasks", async (req, res) => {
  const { title, description, status } = req.body;
  if (!title) {
    res.status(400).json({ error: "Title is required." });
    return;
  }

  const now = new Date().toISOString();
  const normalizedStatus = status || "todo";

  try {
    const result = await database.run(
      "INSERT INTO tasks (title, description, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      [title, description || "", normalizedStatus, now, now]
    );
    const [task] = await database.all(
      "SELECT id, title, description, status, created_at, updated_at FROM tasks WHERE id = ?",
      [result.id]
    );
    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ error: "Failed to create task." });
  }
});

app.put("/api/tasks/:id", async (req, res) => {
  const { id } = req.params;
  const { title, description, status } = req.body;
  const now = new Date().toISOString();

  try {
    const existing = await database.all(
      "SELECT id FROM tasks WHERE id = ?",
      [id]
    );
    if (!existing.length) {
      res.status(404).json({ error: "Task not found." });
      return;
    }

    await database.run(
      "UPDATE tasks SET title = ?, description = ?, status = ?, updated_at = ? WHERE id = ?",
      [title, description, status, now, id]
    );
    const [task] = await database.all(
      "SELECT id, title, description, status, created_at, updated_at FROM tasks WHERE id = ?",
      [id]
    );
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: "Failed to update task." });
  }
});

app.delete("/api/tasks/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await database.run("DELETE FROM tasks WHERE id = ?", [id]);
    if (result.changes === 0) {
      res.status(404).json({ error: "Task not found." });
      return;
    }
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Failed to delete task." });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: "Route not found." });
});

const start = async () => {
  await database.init();
  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
};

start();
