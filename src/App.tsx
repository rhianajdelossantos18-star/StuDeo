import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Bell,
  BellOff,
  Calendar,
  CheckSquare,
  Menu,
  MessageSquare,
  Plus,
  Settings,
  User as UserIcon,
  X,
} from 'lucide-react';
import type {
  AppNotification,
  AppSettings,
  CalendarEvent,
  CommunityPost,
  EventKind,
  NoteDocument,
  TodoItem,
  TodoPriority,
  UserAccount,
} from './types/studeo.ts';
import { auth, googleProvider } from './lib/firebase.ts';
import {
  clearUserWorkspaceData,
  createCalendarEvent,
  createTodoItem,
  createUserAccount,
  deleteCalendarEvent,
  deleteTodoItem,
  saveNoteDocument,
  subscribeCommunityPosts,
  subscribeSavedPosts,
  subscribeUserAccount,
  subscribeUserEvents,
  subscribeUserNotes,
  subscribeUserTodos,
  subscribeUserVotes,
  toggleCalendarEventComplete,
  toggleTodoComplete,
  updateUserAnonymousProfile,
  updateUserSettings,
} from './lib/firestoreStore.ts';
import {
  formatDateShort,
  formatEventTime,
  playSoftNotificationChime,
  toLocalDateKey,
} from './lib/formatters.ts';
import { Avatar } from './components/Avatar.tsx';
import { LoadingScreen, StuDeoLogo } from './components/LoadingScreen.tsx';
import { AccountOnboarding, SignInScreen } from './components/AuthGate.tsx';
import {
  NotificationDrawer,
  ToastBannerStack,
} from './components/NotificationCenter.tsx';
import { CalendarView } from './components/CalendarView.tsx';
import { NotepadView } from './components/NotepadView.tsx';
import { CommunityView } from './components/CommunityView.tsx';
import { AccountView } from './components/AccountView.tsx';
import { SettingsView } from './components/SettingsView.tsx';

type SectionKey = 'calendar' | 'notepad' | 'community' | 'profile' | 'settings';

const NAV_ITEMS: { key: SectionKey; label: string; icon: typeof Calendar }[] = [
  { key: 'calendar', label: 'Calendar', icon: Calendar },
  { key: 'notepad', label: 'Notepad', icon: CheckSquare },
  { key: 'community', label: 'Community', icon: MessageSquare },
  { key: 'profile', label: 'Profile', icon: UserIcon },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [accountLoading, setAccountLoading] = useState(false);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [notes, setNotes] = useState<NoteDocument[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [userVotes, setUserVotes] = useState<Record<string, 1 | -1>>({});
  const [savedPostIds, setSavedPostIds] = useState<Set<string>>(new Set());
  const [dataError, setDataError] = useState<string | null>(null);

  const [section, setSection] = useState<SectionKey>('calendar');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [calendarComposerOpen, setCalendarComposerOpen] = useState(false);
  const [communityComposerOpen, setCommunityComposerOpen] = useState(false);

  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<AppNotification[]>([]);
  const notifiedEventKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setAccount(null);
        setEvents([]);
        setTodos([]);
        setNotes([]);
        setPosts([]);
        setUserVotes({});
        setSavedPostIds(new Set());
        setAccountLoading(false);
      } else {
        setAccountLoading(true);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    setDataError(null);
    const unsub = subscribeUserAccount(
      firebaseUser.uid,
      (acc) => {
        setAccount(acc);
        setAccountLoading(false);
      },
      (err) => {
        setDataError(err.message);
        setAccountLoading(false);
      }
    );
    return () => unsub();
  }, [authReady, firebaseUser?.uid]);

  useEffect(() => {
    if (!firebaseUser || !account) return;

    const unsubEvents = subscribeUserEvents(
      firebaseUser.uid,
      setEvents,
      (err) => setDataError(err.message)
    );
    const unsubTodos = subscribeUserTodos(
      firebaseUser.uid,
      setTodos,
      (err) => setDataError(err.message)
    );
    const unsubNotes = subscribeUserNotes(
      firebaseUser.uid,
      setNotes,
      (err) => setDataError(err.message)
    );
    const unsubPosts = subscribeCommunityPosts(
      setPosts,
      (err) => setDataError(err.message)
    );
    const unsubVotes = subscribeUserVotes(
      firebaseUser.uid,
      setUserVotes,
      (err) => setDataError(err.message)
    );
    const unsubSaved = subscribeSavedPosts(
      firebaseUser.uid,
      setSavedPostIds,
      (err) => setDataError(err.message)
    );

    return () => {
      unsubEvents();
      unsubTodos();
      unsubNotes();
      unsubPosts();
      unsubVotes();
      unsubSaved();
    };
  }, [firebaseUser?.uid, Boolean(account)]);

  // Apply light / light-lavender / dark / dark-violet background theme & accent
  useEffect(() => {
    const root = document.documentElement;
    const theme = account?.theme || 'light-lavender';
    const accent = account?.accent || 'cobalt';
    const isDark = theme === 'dark' || theme === 'dark-violet';
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-accent', accent);
  }, [account?.theme, account?.accent]);

  const notificationsEnabled = account?.notificationsEnabled ?? true;
  const soundEnabled = account?.soundEnabled ?? true;

  const pushNotification = useCallback(
    (item: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => {
      if (!notificationsEnabled) return;
      const entry: AppNotification = {
        ...item,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [entry, ...prev].slice(0, 25));
      setToasts((prev) => [entry, ...prev].slice(0, 3));
      if (soundEnabled) {
        playSoftNotificationChime();
      }
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== entry.id));
      }, 5500);
    },
    [notificationsEnabled, soundEnabled]
  );

  useEffect(() => {
    if (!account || !notificationsEnabled) return;

    const checkUpcomingEvents = () => {
      const now = new Date();
      const todayKey = toLocalDateKey(now);

      for (const evt of events) {
        if (evt.completed) continue;
        const key = `${evt.id}:${evt.date}:${evt.time}`;
        if (notifiedEventKeysRef.current.has(key)) continue;

        const targetTime = new Date(`${evt.date}T${evt.time}:00`).getTime();
        const diffMinutes = Math.round((targetTime - now.getTime()) / 60000);

        if (
          evt.date === todayKey ||
          (diffMinutes >= 0 && diffMinutes <= evt.reminderMinutes)
        ) {
          notifiedEventKeysRef.current.add(key);
          pushNotification({
            eventId: evt.id,
            kind: evt.kind,
            title: evt.title,
            message: `${evt.course} · ${formatDateShort(evt.date)} at ${formatEventTime(evt.time)}`,
          });
        }
      }
    };

    checkUpcomingEvents();
    const timer = window.setInterval(checkUpcomingEvents, 30000);
    return () => window.clearInterval(timer);
  }, [events, account?.uid, notificationsEnabled, pushNotification]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in. Please try again.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    notifiedEventKeysRef.current.clear();
    setNotifications([]);
    setToasts([]);
    await signOut(auth);
  };

  const handleTestNotification = (event?: CalendarEvent) => {
    if (!notificationsEnabled) return;
    if (event) {
      pushNotification({
        eventId: event.id,
        kind: event.kind,
        title: event.title,
        message: `${event.course} · ${formatDateShort(event.date)} at ${formatEventTime(event.time)}`,
      });
      return;
    }
    const nextEvt = events.find((e) => !e.completed);
    pushNotification({
      eventId: nextEvt?.id,
      kind: nextEvt?.kind || 'deadline',
      title: nextEvt ? `Upcoming: ${nextEvt.title}` : 'StuDeo Deadline Reminder',
      message: nextEvt
        ? `${nextEvt.course} · Scheduled for ${formatDateShort(nextEvt.date)} at ${formatEventTime(nextEvt.time)}`
        : 'Calendar notifications are active and ready to remind you ahead of deadlines.',
    });
  };

  // Clean, straightforward loading screen using the first picture logo
  if (!authReady || (firebaseUser && accountLoading)) {
    return (
      <LoadingScreen
        message={
          !authReady
            ? 'Setting up your account...'
            : 'Loading your account...'
        }
      />
    );
  }

  if (!firebaseUser) {
    return (
      <SignInScreen
        onSignIn={handleSignIn}
        signingIn={signingIn}
        error={authError}
      />
    );
  }

  if (!account) {
    return (
      <AccountOnboarding
        onCreateAccount={(profile) => createUserAccount(firebaseUser.uid, profile)}
        onSignOut={handleSignOut}
      />
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeNote = notes[0];
  const currentNav = NAV_ITEMS.find((n) => n.key === section)!;
  const isCompact = account.density === 'compact';

  const handleCreateEvent = async (payload: {
    title: string;
    date: string;
    time: string;
    kind: EventKind;
    course: string;
    notes: string;
    reminderMinutes: number;
  }) => {
    await createCalendarEvent(firebaseUser.uid, payload);
  };

  const handleCreateTodo = async (payload: {
    title: string;
    priority: TodoPriority;
    category: string;
    dueLabel: string;
  }) => {
    await createTodoItem(firebaseUser.uid, payload);
  };

  const handleUpdateSettings = async (updates: Partial<AppSettings>) => {
    setDataError(null);
    try {
      await updateUserSettings(firebaseUser.uid, updates);
      if (updates.notificationsEnabled === false) {
        setToasts([]);
      }
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Unable to update settings.'
      );
    }
  };

  const primaryAction =
    section === 'community'
      ? {
          label: 'New Post',
          onClick: () => setCommunityComposerOpen(true),
        }
      : {
          label: 'New Deadline',
          onClick: () => {
            setSection('calendar');
            setCalendarComposerOpen(true);
          },
        };

  return (
    <div className="min-h-screen studeo-canvas text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 studeo-surface border-r studeo-border z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b studeo-border">
          <StuDeoLogo size="sm" />
          <button
            type="button"
            onClick={() => setSection('calendar')}
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            StuDeo
          </button>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'accent-soft accent-text'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t studeo-border">
          <button
            type="button"
            onClick={() => setSection('profile')}
            className="w-full p-2.5 rounded-lg transition-colors flex items-center gap-3 text-left studeo-surface-muted"
          >
            <Avatar avatarId={account.avatarId} alias={account.alias} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {account.alias}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Anonymous profile
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/40"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-68 h-full studeo-surface border-r studeo-border flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-5 flex items-center justify-between border-b studeo-border">
              <div className="flex items-center gap-2.5">
                <StuDeoLogo size="sm" />
                <span className="font-display text-xl font-extrabold tracking-tight">
                  StuDeo
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-md text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSection(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'accent-soft accent-text'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t studeo-border">
              <button
                type="button"
                onClick={() => {
                  setSection('profile');
                  setMobileMenuOpen(false);
                }}
                className="w-full p-2.5 rounded-lg studeo-surface-muted flex items-center gap-3 text-left"
              >
                <Avatar avatarId={account.avatarId} alias={account.alias} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{account.alias}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    Anonymous profile
                  </p>
                </div>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 studeo-surface border-b studeo-border px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              <span className="font-display font-bold text-slate-900 dark:text-slate-100 lg:hidden">
                StuDeo
              </span>
              <span className="hidden lg:inline">Workspace</span>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setNotifDrawerOpen(true)}
              aria-label="Open notifications"
              className="relative p-2 rounded-lg border studeo-border text-slate-600 dark:text-slate-300 transition-colors"
            >
              {notificationsEnabled ? (
                <Bell className="h-4 w-4" />
              ) : (
                <BellOff className="h-4 w-4 text-slate-400" />
              )}
              {notificationsEnabled && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full accent-bg text-white text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={primaryAction.onClick}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg text-white accent-bg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{primaryAction.label}</span>
            </button>
          </div>
        </header>

        <main
          className={`flex-1 w-full max-w-[1280px] mx-auto ${
            isCompact ? 'p-4 sm:p-5' : 'p-5 sm:p-8'
          }`}
        >
          {dataError && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300"
            >
              {dataError}
            </div>
          )}

          {section === 'calendar' && (
            <CalendarView
              events={events}
              notificationsEnabled={notificationsEnabled}
              defaultReminderMinutes={account.defaultReminderMinutes}
              onCreateEvent={handleCreateEvent}
              onToggleComplete={(evt) =>
                toggleCalendarEventComplete(firebaseUser.uid, evt)
              }
              onDeleteEvent={(id) => deleteCalendarEvent(firebaseUser.uid, id)}
              onTestReminder={handleTestNotification}
              composerOpen={calendarComposerOpen}
              onComposerOpenChange={setCalendarComposerOpen}
            />
          )}

          {section === 'notepad' && (
            <NotepadView
              todos={todos}
              note={activeNote}
              onCreateTodo={handleCreateTodo}
              onToggleTodo={(todo) => toggleTodoComplete(firebaseUser.uid, todo)}
              onDeleteTodo={(id) => deleteTodoItem(firebaseUser.uid, id)}
              onSaveNote={(payload) => saveNoteDocument(firebaseUser.uid, payload)}
            />
          )}

          {section === 'community' && (
            <CommunityView
              posts={posts}
              account={account}
              userVotes={userVotes}
              savedPostIds={savedPostIds}
              composerOpen={communityComposerOpen}
              onComposerOpenChange={setCommunityComposerOpen}
            />
          )}

          {section === 'profile' && (
            <AccountView
              account={account}
              onUpdateProfile={(updates) =>
                updateUserAnonymousProfile(firebaseUser.uid, updates)
              }
              onSignOut={handleSignOut}
            />
          )}

          {section === 'settings' && (
            <SettingsView
              settings={{
                theme: account.theme,
                accent: account.accent,
                density: account.density,
                notificationsEnabled: account.notificationsEnabled,
                soundEnabled: account.soundEnabled,
                defaultReminderMinutes: account.defaultReminderMinutes,
              }}
              onUpdateSettings={handleUpdateSettings}
              onTriggerTestNotification={() => handleTestNotification()}
              onClearWorkspaceData={() =>
                clearUserWorkspaceData(firebaseUser.uid)
              }
            />
          )}
        </main>
      </div>

      <NotificationDrawer
        open={notifDrawerOpen}
        onClose={() => setNotifDrawerOpen(false)}
        notifications={notifications}
        notificationsEnabled={notificationsEnabled}
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onDismiss={(id) =>
          setNotifications((prev) => prev.filter((n) => n.id !== id))
        }
        onTriggerTest={() => handleTestNotification()}
        onOpenSettings={() => setSection('settings')}
      />

      <ToastBannerStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
