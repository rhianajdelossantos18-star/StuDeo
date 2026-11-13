import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { CalendarEvent, EventKind } from '../types/studeo.ts';
import { formatDateShort, formatEventTime, toLocalDateKey } from '../lib/formatters.ts';

interface CalendarViewProps {
  events: CalendarEvent[];
  notificationsEnabled: boolean;
  defaultReminderMinutes: number;
  onCreateEvent: (payload: {
    title: string;
    date: string;
    time: string;
    kind: EventKind;
    course: string;
    notes: string;
    reminderMinutes: number;
  }) => Promise<void>;
  onToggleComplete: (event: CalendarEvent) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onTestReminder: (event?: CalendarEvent) => void;
  composerOpen: boolean;
  onComposerOpenChange: (open: boolean) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const KIND_LABELS: Record<EventKind, string> = {
  deadline: 'Deadline',
  activity: 'Activity',
  exam: 'Exam',
  study: 'Study Block',
};

function KindIcon({ kind, className = 'h-3.5 w-3.5' }: { kind: EventKind; className?: string }) {
  switch (kind) {
    case 'deadline':
      return <AlertCircle className={`${className} text-red-600 dark:text-red-400`} />;
    case 'exam':
      return <BookOpen className={`${className} text-amber-600 dark:text-amber-400`} />;
    case 'study':
      return <Clock className={`${className} text-emerald-600 dark:text-emerald-400`} />;
    default:
      return <CalendarIcon className={`${className} accent-text`} />;
  }
}

export function CalendarView({
  events,
  notificationsEnabled,
  defaultReminderMinutes,
  onCreateEvent,
  onToggleComplete,
  onDeleteEvent,
  onTestReminder,
  composerOpen,
  onComposerOpenChange,
}: CalendarViewProps) {
  const todayKey = toLocalDateKey(new Date());
  const [cursorDate, setCursorDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [kindFilter, setKindFilter] = useState<'all' | EventKind>('all');

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayKey);
  const [time, setTime] = useState('17:00');
  const [kind, setKind] = useState<EventKind>('deadline');
  const [course, setCourse] = useState('');
  const [notes, setNotes] = useState('');
  const [reminderMinutes, setReminderMinutes] = useState(defaultReminderMinutes);
  const [submitting, setSubmitting] = useState(false);

  const visibleEvents = useMemo(() => {
    return events
      .filter((e) => (kindFilter === 'all' ? true : e.kind === kindFilter))
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  }, [events, kindFilter]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const evt of visibleEvents) {
      const list = map.get(evt.date) || [];
      list.push(evt);
      map.set(evt.date, list);
    }
    return map;
  }, [visibleEvents]);

  const calendarDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const cells: { dateKey: string; dayNum: number; inMonth: boolean }[] = [];

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const dt = new Date(year, month - 1, d);
      cells.push({ dateKey: toLocalDateKey(dt), dayNum: d, inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      cells.push({ dateKey: toLocalDateKey(dt), dayNum: d, inMonth: true });
    }
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const dt = new Date(year, month + 1, d);
      cells.push({ dateKey: toLocalDateKey(dt), dayNum: d, inMonth: false });
    }
    return cells;
  }, [cursorDate]);

  const selectedDayEvents = eventsByDate.get(selectedDate) || [];
  const upcomingEvents = useMemo(
    () => visibleEvents.filter((e) => !e.completed && e.date >= todayKey).slice(0, 6),
    [visibleEvents, todayKey]
  );

  const monthLabel = cursorDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handleOpenCreateForDate = (targetDate: string) => {
    setDate(targetDate);
    setReminderMinutes(defaultReminderMinutes);
    onComposerOpenChange(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCreateEvent({
        title: title.trim(),
        date,
        time,
        kind,
        course: course.trim() || 'General',
        notes: notes.trim(),
        reminderMinutes,
      });
      setSelectedDate(date);
      setTitle('');
      setCourse('');
      setNotes('');
      onComposerOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Schedule &amp; Deadlines
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Track your dates, activities, exams, and deadlines with proactive notifications.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-700/60 overflow-x-auto self-start lg:self-auto">
          {(['all', 'deadline', 'exam', 'activity', 'study'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setKindFilter(item)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                kindFilter === item
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item === 'all' ? 'All Types' : KIND_LABELS[item]}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Monthly Grid + Day Agenda */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Monthly Calendar */}
        <section className="xl:col-span-8 studeo-surface border studeo-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {monthLabel}
              </h2>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCursorDate(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDate(todayKey);
                }}
                className="px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Today
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setCursorDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                }
                className="p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() =>
                  setCursorDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                }
                className="p-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2.5 px-2 text-center text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 dark:divide-slate-800">
            {calendarDays.map((cell) => {
              const dayEvents = eventsByDate.get(cell.dateKey) || [];
              const isSelected = cell.dateKey === selectedDate;
              const isToday = cell.dateKey === todayKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateKey)}
                  className={`min-h-[88px] sm:min-h-[104px] p-2 text-left flex flex-col justify-between transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 ${
                    isSelected
                      ? 'bg-slate-100/90 dark:bg-slate-800/70'
                      : cell.inMonth
                      ? 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      : 'bg-slate-50/50 dark:bg-slate-950/50 text-slate-400 dark:text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-mono tabular-nums ${
                        isToday
                          ? 'accent-bg text-white font-semibold'
                          : isSelected
                          ? 'font-semibold text-slate-900 dark:text-slate-100'
                          : cell.inMonth
                          ? 'text-slate-700 dark:text-slate-300'
                          : 'text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {dayEvents.length}
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 space-y-1 w-full">
                    {dayEvents.slice(0, 2).map((evt) => (
                      <div
                        key={evt.id}
                        className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[11px] truncate bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 ${
                          evt.completed ? 'line-through opacity-55' : ''
                        }`}
                      >
                        <KindIcon kind={evt.kind} className="h-3 w-3 shrink-0" />
                        <span className="truncate">{evt.title}</span>
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 px-1 font-mono tabular-nums">
                        +{dayEvents.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Column: Selected Day + Upcoming Deadlines */}
        <aside className="xl:col-span-4 space-y-6">
          <div className="studeo-surface border studeo-border rounded-xl p-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {selectedDate === todayKey ? 'Today' : 'Selected Date'}
                </p>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {formatDateShort(selectedDate)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => handleOpenCreateForDate(selectedDate)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-white accent-bg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </button>
            </div>

            {selectedDayEvents.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Nothing scheduled
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Add a deadline, exam, or study block for this date.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 mt-1">
                {selectedDayEvents.map((evt) => (
                  <div key={evt.id} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleComplete(evt)}
                        aria-label={evt.completed ? 'Mark incomplete' : 'Mark complete'}
                        className="mt-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                      >
                        {evt.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="h-4 w-4" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <KindIcon kind={evt.kind} className="h-3.5 w-3.5 shrink-0" />
                          <span>{KIND_LABELS[evt.kind]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatEventTime(evt.time)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{evt.course}</span>
                        </div>
                        <p
                          className={`text-sm font-medium mt-1 ${
                            evt.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {evt.title}
                        </p>
                        {evt.notes && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                            {evt.notes}
                          </p>
                        )}
                        <div className="mt-2 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono tabular-nums">
                            Alert {evt.reminderMinutes}m prior
                          </span>
                          {notificationsEnabled && !evt.completed && (
                            <button
                              type="button"
                              onClick={() => onTestReminder(evt)}
                              className="accent-text font-medium hover:underline"
                            >
                              Preview alert
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteEvent(evt.id)}
                      aria-label={`Delete ${evt.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="studeo-surface border studeo-border rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Upcoming Deadlines
              </h3>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                {notificationsEnabled ? (
                  <>
                    <Bell className="h-3.5 w-3.5 accent-text" />
                    <span>Alerts On</span>
                  </>
                ) : (
                  <>
                    <BellOff className="h-3.5 w-3.5 text-slate-400" />
                    <span>Muted</span>
                  </>
                )}
              </span>
            </div>

            {upcomingEvents.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No upcoming items yet. Add your first deadline or activity to start tracking.
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenCreateForDate(todayKey)}
                  className="mt-3 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Schedule First Item
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800 mt-1">
                {upcomingEvents.map((evt) => (
                  <li key={evt.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedDate(evt.date)}
                      className="w-full py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {evt.title}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span>{KIND_LABELS[evt.kind]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{evt.course}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {evt.date.slice(5)}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatEventTime(evt.time)}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Add Calendar Item Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[1px] p-4"
          onClick={() => onComposerOpenChange(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="New Schedule Item"
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Add Calendar Activity or Deadline
              </h2>
              <button
                type="button"
                onClick={() => onComposerOpenChange(false)}
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Biology Lab Report Submission"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Time
                  </label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Type
                  </label>
                  <select
                    value={kind}
                    onChange={(e) => setKind(e.target.value as EventKind)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="deadline">Deadline</option>
                    <option value="exam">Exam</option>
                    <option value="activity">Activity</option>
                    <option value="study">Study Block</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Course / Label
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    placeholder="e.g., BIO 202"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Notification Lead Time
                </label>
                <select
                  value={reminderMinutes}
                  onChange={(e) => setReminderMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value={15}>15 minutes before</option>
                  <option value={30}>30 minutes before</option>
                  <option value={60}>1 hour before</option>
                  <option value={120}>2 hours before</option>
                  <option value={1440}>1 day before</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Notes
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional instructions, room number, or links..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onComposerOpenChange(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium rounded-lg text-white accent-bg disabled:opacity-50 transition-colors"
                >
                  {submitting ? 'Saving...' : 'Save to Calendar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
