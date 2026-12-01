import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, 'data', 'db.json');
const PORT = process.env.PORT || 3001;
const PRIORITIES = ['low', 'medium', 'high'];

// ---- tiny JSON "database" ----
function loadTasks() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return [];
  }
}
function saveTasks(tasks) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(tasks, null, 2));
}

const app = express();
app.use(cors());
app.use(express.json());

// ---- validation ----
function validate(body, { partial = false } = {}) {
  const errors = [];
  if (!partial || 'title' in body) {
    if (typeof body.title !== 'string' || !body.title.trim()) errors.push('title is required');
    else if (body.title.length > 200) errors.push('title must be at most 200 characters');
  }
  if ('priority' in body && !PRIORITIES.includes(body.priority)) {
    errors.push(`priority must be one of: ${PRIORITIES.join(', ')}`);
  }
  if ('done' in body && typeof body.done !== 'boolean') errors.push('done must be a boolean');
  if ('dueDate' in body && body.dueDate !== null && body.dueDate !== '' && isNaN(Date.parse(body.dueDate))) {
    errors.push('dueDate must be a valid date');
  }
  return errors;
}

// ---- routes ----
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/tasks', (_req, res) => {
  res.json(loadTasks());
});

app.post('/api/tasks', (req, res) => {
  const errors = validate(req.body);
  if (errors.length) return res.status(400).json({ errors });

  const task = {
    id: crypto.randomUUID(),
    title: req.body.title.trim(),
    priority: req.body.priority || 'medium',
    dueDate: req.body.dueDate || null,
    done: false,
    createdAt: new Date().toISOString(),
  };
  const tasks = loadTasks();
  tasks.unshift(task);
  saveTasks(tasks);
  res.status(201).json(task);
});

app.put('/api/tasks/:id', (req, res) => {
  const errors = validate(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ errors });

  const tasks = loadTasks();
  const idx = tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ errors: ['task not found'] });

  const { title, priority, dueDate, done } = req.body;
  const updated = { ...tasks[idx] };
  if (title !== undefined) updated.title = title.trim();
  if (priority !== undefined) updated.priority = priority;
  if (dueDate !== undefined) updated.dueDate = dueDate || null;
  if (done !== undefined) updated.done = done;
  tasks[idx] = updated;
  saveTasks(tasks);
  res.json(updated);
});

app.delete('/api/tasks/:id', (req, res) => {
  const tasks = loadTasks();
  const next = tasks.filter((t) => t.id !== req.params.id);
  if (next.length === tasks.length) return res.status(404).json({ errors: ['task not found'] });
  saveTasks(next);
  res.status(204).end();
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
