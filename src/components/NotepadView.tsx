import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  FileText,
  Plus,
  Trash2,
} from 'lucide-react';
import type { NoteDocument, TodoItem, TodoPriority } from '../types/studeo.ts';
import { formatRelativeTime } from '../lib/formatters.ts';

interface NotepadViewProps {
  todos: TodoItem[];
  note: NoteDocument | undefined;
  onCreateTodo: (payload: {
    title: string;
    priority: TodoPriority;
    category: string;
    dueLabel: string;
  }) => Promise<void>;
  onToggleTodo: (todo: TodoItem) => Promise<void>;
  onDeleteTodo: (id: string) => Promise<void>;
  onSaveNote: (payload: {
    id?: string;
    title: string;
    content: string;
    exists: boolean;
  }) => Promise<void>;
}

const PRIORITY_TEXT: Record<TodoPriority, { label: string; className: string }> = {
  high: { label: 'High Priority', className: 'text-red-600 dark:text-red-400' },
  medium: { label: 'Medium', className: 'text-amber-600 dark:text-amber-400' },
  low: { label: 'Low', className: 'text-slate-500 dark:text-slate-400' },
};

export function NotepadView({
  todos,
  note,
  onCreateTodo,
  onToggleTodo,
  onDeleteTodo,
  onSaveNote,
}: NotepadViewProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TodoPriority>('medium');
  const [newCategory, setNewCategory] = useState('Study');
  const [newDue, setNewDue] = useState('Today');
  const [adding, setAdding] = useState(false);

  const [noteTitle, setNoteTitle] = useState(note?.title || 'Study Scratchpad');
  const [noteContent, setNoteContent] = useState(note?.content || '');
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const debounceRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (note) {
      setNoteTitle(note.title);
      setNoteContent(note.content);
      setSaveState('saved');
    } else {
      setNoteTitle('Study Scratchpad');
      setNoteContent('');
      setSaveState('saved');
    }
  }, [note?.id]);

  const filteredTodos = useMemo(() => {
    if (filter === 'active') return todos.filter((t) => !t.completed);
    if (filter === 'completed') return todos.filter((t) => t.completed);
    return todos;
  }, [todos, filter]);

  const completedCount = todos.filter((t) => t.completed).length;

  const scheduleNoteSave = (nextTitle: string, nextContent: string) => {
    setSaveState('saving');
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      await onSaveNote({
        id: note?.id,
        title: nextTitle,
        content: nextContent,
        exists: Boolean(note),
      });
      setSaveState('saved');
    }, 500);
  };

  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || adding) return;
    setAdding(true);
    try {
      await onCreateTodo({
        title: newTitle.trim(),
        priority: newPriority,
        category: newCategory.trim() || 'General',
        dueLabel: newDue.trim() || 'Today',
      });
      setNewTitle('');
      inputRef.current?.focus();
    } finally {
      setAdding(false);
    }
  };

  const handleClearCompleted = async () => {
    const done = todos.filter((t) => t.completed);
    await Promise.all(done.map((item) => onDeleteTodo(item.id)));
  };

  const handlePromoteSelectedLine = async () => {
    const firstNonEmpty = noteContent
      .split('\n')
      .map((line) => line.replace(/^[-*\d.)\s]+/, '').trim())
      .find(Boolean);
    if (!firstNonEmpty) return;
    await onCreateTodo({
      title: firstNonEmpty.slice(0, 120),
      priority: 'medium',
      category: 'From Notes',
      dueLabel: 'Today',
    });
  };

  const wordCount = noteContent.trim()
    ? noteContent.trim().split(/\s+/).length
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Notepad &amp; To-Do Lists
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Capture actionable tasks alongside your personal study scratchpad.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          <span>
            {completedCount} / {todos.length} completed
          </span>
          {completedCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleClearCompleted}
                className="font-sans font-medium text-slate-700 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                Clear completed
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* To-Do List Column */}
        <section className="lg:col-span-7 studeo-surface border studeo-border rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              To-Do Checklist
            </h2>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-700/60">
              {(['all', 'active', 'completed'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                    filter === tab
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleAddTodo}
            className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 space-y-3"
          >
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                maxLength={200}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Write a to-do item (e.g., Finish calculus problem set 4)..."
                className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
              <button
                type="submit"
                disabled={adding || !newTitle.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg text-white accent-bg disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                aria-label="Task priority"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TodoPriority)}
                className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
              <input
                type="text"
                maxLength={60}
                aria-label="Course or category"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Course / Tag"
                className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300"
              />
              <input
                type="text"
                maxLength={60}
                aria-label="Due label"
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                placeholder="Due (e.g., Today)"
                className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300"
              />
            </div>
          </form>

          {filteredTodos.length === 0 ? (
            <div className="py-14 px-5 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {filter === 'completed'
                  ? 'No completed tasks yet'
                  : 'Your to-do list is empty'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Add your first task above to organize your study session.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredTodos.map((item) => (
                <li
                  key={item.id}
                  className="px-5 py-3.5 flex items-start justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleTodo(item)}
                      aria-label={item.completed ? 'Mark as active' : 'Mark as completed'}
                      className="mt-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                    >
                      {item.completed ? (
                        <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="h-4.5 w-4.5" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium leading-snug ${
                          item.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {item.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span className={PRIORITY_TEXT[item.priority].className}>
                          {PRIORITY_TEXT[item.priority].label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.dueLabel}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteTodo(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Scratchpad Column */}
        <section className="lg:col-span-5 studeo-surface border studeo-border rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-4 w-4 accent-text shrink-0" />
              <input
                type="text"
                maxLength={120}
                aria-label="Scratchpad title"
                value={noteTitle}
                onChange={(e) => {
                  const val = e.target.value;
                  setNoteTitle(val);
                  scheduleNoteSave(val, noteContent);
                }}
                className="text-base font-semibold bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none truncate w-full"
              />
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
              {saveState === 'saving' ? 'Saving...' : 'Saved'}
            </span>
          </div>

          <div className="p-5 flex-1">
            <textarea
              aria-label="Study scratchpad content"
              maxLength={20000}
              value={noteContent}
              onChange={(e) => {
                const val = e.target.value;
                setNoteContent(val);
                scheduleNoteSave(noteTitle, val);
              }}
              rows={14}
              placeholder="Write rough lecture notes, outlines, formulas, or daily checklists here..."
              className="w-full resize-y min-h-[300px] bg-transparent text-sm leading-relaxed text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none"
            />
          </div>

          <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <span>{wordCount} words</span>
              {note?.updatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Updated {formatRelativeTime(note.updatedAt)}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={handlePromoteSelectedLine}
              disabled={!noteContent.trim()}
              className="inline-flex items-center gap-1 font-medium accent-text hover:underline disabled:opacity-40 whitespace-nowrap"
            >
              <span>Send top line to To-Do</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
