import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const FILTERS = ['all', 'active', 'done'];

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.list().then(setTasks).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);

  const visible = useMemo(
    () => tasks.filter((t) => (filter === 'all' ? true : filter === 'done' ? t.done : !t.done)),
    [tasks, filter]
  );
  const remaining = tasks.filter((t) => !t.done).length;

  async function run(fn) {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    }
  }

  const addTask = (e) =>
    run(async () => {
      e.preventDefault();
      if (!title.trim()) return;
      const created = await api.create({ title, priority, dueDate: dueDate || null });
      setTasks((prev) => [created, ...prev]);
      setTitle('');
      setDueDate('');
    });

  const toggle = (t) =>
    run(async () => {
      const updated = await api.update(t.id, { done: !t.done });
      setTasks((prev) => prev.map((x) => (x.id === t.id ? updated : x)));
    });

  const remove = (t) =>
    run(async () => {
      await api.remove(t.id);
      setTasks((prev) => prev.filter((x) => x.id !== t.id));
    });

  const saveEdit = (t) =>
    run(async () => {
      if (editText.trim() && editText.trim() !== t.title) {
        const updated = await api.update(t.id, { title: editText });
        setTasks((prev) => prev.map((x) => (x.id === t.id ? updated : x)));
      }
      setEditingId(null);
    });

  const clearDone = () =>
    run(async () => {
      const done = tasks.filter((t) => t.done);
      await Promise.all(done.map((t) => api.remove(t.id)));
      setTasks((prev) => prev.filter((t) => !t.done));
    });

  const isOverdue = (t) => t.dueDate && !t.done && new Date(t.dueDate) < new Date(new Date().toDateString());

  return (
    <main className="app">
      <header>
        <h1>TaskFlow</h1>
        <p className="sub">{remaining} task{remaining === 1 ? '' : 's'} remaining</p>
      </header>

      <form className="add" onSubmit={addTask}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs doing?"
          maxLength={200}
          aria-label="Task title"
        />
        <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority">
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Due date" />
        <button type="submit">Add</button>
      </form>

      {error && <div className="error" role="alert">{error}</div>}

      <nav className="filters">
        {FILTERS.map((f) => (
          <button key={f} className={f === filter ? 'active' : ''} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
        <button className="link" onClick={clearDone} disabled={!tasks.some((t) => t.done)}>
          Clear completed
        </button>
      </nav>

      {loading ? (
        <p className="empty">Loading…</p>
      ) : visible.length === 0 ? (
        <p className="empty">Nothing here yet.</p>
      ) : (
        <ul className="list">
          {visible.map((t) => (
            <li key={t.id} className={t.done ? 'done' : ''}>
              <input type="checkbox" checked={t.done} onChange={() => toggle(t)} aria-label="Mark done" />
              <div className="body">
                {editingId === t.id ? (
                  <input
                    autoFocus
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onBlur={() => saveEdit(t)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEdit(t);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                  />
                ) : (
                  <span
                    className="title"
                    onDoubleClick={() => {
                      setEditingId(t.id);
                      setEditText(t.title);
                    }}
                    title="Double-click to edit"
                  >
                    {t.title}
                  </span>
                )}
                <div className="meta">
                  <span className={`badge ${t.priority}`}>{t.priority}</span>
                  {t.dueDate && (
                    <span className={isOverdue(t) ? 'due overdue' : 'due'}>Due {t.dueDate}</span>
                  )}
                </div>
              </div>
              <button className="del" onClick={() => remove(t)} aria-label="Delete task">×</button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
