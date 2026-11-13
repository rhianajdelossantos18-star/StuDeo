import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AppSettings,
  AvatarId,
  CalendarEvent,
  CommunityComment,
  CommunityPost,
  CommunityTopic,
  NoteDocument,
  ThemeMode,
  TodoItem,
  UserAccount,
} from '../types/studeo.ts';
import { OperationType, db, handleFirestoreError } from './firebase.ts';

const VALID_AVATAR_IDS: AvatarId[] = ['pen', 'highlighter', 'mug', 'calculator', 'book'];
const VALID_THEMES: ThemeMode[] = ['light', 'dark', 'light-lavender', 'dark-violet'];

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function normalizeAvatarId(raw: unknown): AvatarId {
  return VALID_AVATAR_IDS.includes(raw as AvatarId) ? (raw as AvatarId) : 'pen';
}

export function normalizeTheme(raw: unknown): ThemeMode {
  return VALID_THEMES.includes(raw as ThemeMode) ? (raw as ThemeMode) : 'light-lavender';
}

export function makeDocId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`.replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  );
}

export function generateAnonymousAlias(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `StuDeo_${num}`;
}

export function sanitizeAlias(raw: string): string {
  const trimmed = raw.trim().slice(0, 32);
  return trimmed.length >= 2 ? trimmed : generateAnonymousAlias();
}

function isValidAnonymousAccountDoc(d: Record<string, unknown>): boolean {
  return (
    typeof d.alias === 'string' &&
    d.alias.length >= 2 &&
    VALID_AVATAR_IDS.includes(d.avatarId as AvatarId) &&
    !('name' in d) &&
    !('handle' in d) &&
    !('avatarUrl' in d) &&
    !('major' in d) &&
    !('year' in d) &&
    !('bio' in d)
  );
}

// Account Subscriptions & Mutations
export function subscribeUserAccount(
  uid: string,
  onData: (account: UserAccount | null) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      if (!isValidAnonymousAccountDoc(d)) {
        onData(null);
        return;
      }
      onData({
        uid: String(d.uid || uid),
        alias: String(d.alias),
        avatarId: normalizeAvatarId(d.avatarId),
        motto: String(d.motto || ''),
        theme: normalizeTheme(d.theme),
        accent: d.accent || 'cobalt',
        density: d.density === 'compact' ? 'compact' : 'comfortable',
        notificationsEnabled: Boolean(d.notificationsEnabled),
        soundEnabled: Boolean(d.soundEnabled),
        defaultReminderMinutes: Number(d.defaultReminderMinutes || 60),
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function createUserAccount(
  uid: string,
  profile: {
    alias: string;
    avatarId: AvatarId;
    motto: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return;
  }

  const existingData = existingSnap.exists() ? existingSnap.data() : null;
  const payload = {
    uid,
    alias: sanitizeAlias(profile.alias),
    avatarId: normalizeAvatarId(profile.avatarId),
    motto: profile.motto.trim().slice(0, 140),
    theme: existingData?.theme ? normalizeTheme(existingData.theme) : ('light-lavender' as const),
    accent: existingData?.accent || ('cobalt' as const),
    density: existingData?.density === 'compact' ? ('compact' as const) : ('comfortable' as const),
    notificationsEnabled:
      typeof existingData?.notificationsEnabled === 'boolean'
        ? existingData.notificationsEnabled
        : true,
    soundEnabled:
      typeof existingData?.soundEnabled === 'boolean' ? existingData.soundEnabled : true,
    defaultReminderMinutes:
      typeof existingData?.defaultReminderMinutes === 'number'
        ? Math.max(5, Math.min(10080, Math.round(existingData.defaultReminderMinutes)))
        : 60,
    createdAt: existingData?.createdAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function updateUserAnonymousProfile(
  uid: string,
  updates: {
    alias: string;
    avatarId: AvatarId;
    motto: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      alias: sanitizeAlias(updates.alias),
      avatarId: normalizeAvatarId(updates.avatarId),
      motto: updates.motto.trim().slice(0, 140),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserSettings(
  uid: string,
  updates: Partial<AppSettings>
): Promise<void> {
  const path = `users/${uid}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.theme !== undefined) clean.theme = normalizeTheme(updates.theme);
  if (updates.accent !== undefined) clean.accent = updates.accent;
  if (updates.density !== undefined) clean.density = updates.density;
  if (updates.notificationsEnabled !== undefined) {
    clean.notificationsEnabled = Boolean(updates.notificationsEnabled);
  }
  if (updates.soundEnabled !== undefined) {
    clean.soundEnabled = Boolean(updates.soundEnabled);
  }
  if (updates.defaultReminderMinutes !== undefined) {
    clean.defaultReminderMinutes = Math.max(
      5,
      Math.min(10080, Math.round(updates.defaultReminderMinutes))
    );
  }

  try {
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Calendar Events
export function subscribeUserEvents(
  uid: string,
  onData: (events: CalendarEvent[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/events`;
  const q = query(collection(db, 'users', uid, 'events'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: CalendarEvent[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          userId: String(d.userId || uid),
          title: String(d.title || ''),
          date: String(d.date || ''),
          time: String(d.time || '09:00'),
          kind: d.kind || 'deadline',
          course: String(d.course || ''),
          notes: String(d.notes || ''),
          reminderMinutes: Number(d.reminderMinutes || 60),
          completed: Boolean(d.completed),
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function createCalendarEvent(
  uid: string,
  payload: Omit<CalendarEvent, 'id' | 'userId' | 'completed' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const eventId = makeDocId('evt');
  const path = `users/${uid}/events/${eventId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'events', eventId), {
      id: eventId,
      userId: uid,
      title: payload.title.trim().slice(0, 140),
      date: payload.date.slice(0, 10),
      time: payload.time.slice(0, 5),
      kind: payload.kind,
      course: payload.course.trim().slice(0, 60),
      notes: payload.notes.trim().slice(0, 1000),
      reminderMinutes: Math.max(5, Math.min(10080, Math.round(payload.reminderMinutes))),
      completed: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCalendarEventComplete(
  uid: string,
  event: CalendarEvent
): Promise<void> {
  const path = `users/${uid}/events/${event.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'events', event.id), {
      completed: !event.completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCalendarEvent(uid: string, eventId: string): Promise<void> {
  const path = `users/${uid}/events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// To-Do Items
export function subscribeUserTodos(
  uid: string,
  onData: (todos: TodoItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/todos`;
  const q = query(collection(db, 'users', uid, 'todos'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: TodoItem[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: String(d.id || docSnap.id),
            userId: String(d.userId || uid),
            title: String(d.title || ''),
            completed: Boolean(d.completed),
            priority: d.priority || 'medium',
            category: String(d.category || ''),
            dueLabel: String(d.dueLabel || ''),
            createdAt: toIsoString(d.createdAt),
            updatedAt: toIsoString(d.updatedAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function createTodoItem(
  uid: string,
  payload: { title: string; priority: TodoItem['priority']; category: string; dueLabel: string }
): Promise<void> {
  const todoId = makeDocId('todo');
  const path = `users/${uid}/todos/${todoId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'todos', todoId), {
      id: todoId,
      userId: uid,
      title: payload.title.trim().slice(0, 200),
      completed: false,
      priority: payload.priority,
      category: payload.category.trim().slice(0, 60),
      dueLabel: payload.dueLabel.trim().slice(0, 60),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleTodoComplete(uid: string, todo: TodoItem): Promise<void> {
  const path = `users/${uid}/todos/${todo.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'todos', todo.id), {
      completed: !todo.completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTodoItem(uid: string, todoId: string): Promise<void> {
  const path = `users/${uid}/todos/${todoId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'todos', todoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Study Notes
export function subscribeUserNotes(
  uid: string,
  onData: (notes: NoteDocument[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/notes`;
  const q = query(collection(db, 'users', uid, 'notes'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: NoteDocument[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          userId: String(d.userId || uid),
          title: String(d.title || 'Study Scratchpad'),
          content: String(d.content || ''),
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function saveNoteDocument(
  uid: string,
  payload: { id?: string; title: string; content: string; exists: boolean }
): Promise<void> {
  const noteId = payload.id || 'primary_pad';
  const path = `users/${uid}/notes/${noteId}`;
  try {
    if (payload.exists) {
      await updateDoc(doc(db, 'users', uid, 'notes', noteId), {
        title: payload.title.slice(0, 120),
        content: payload.content.slice(0, 20000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid, 'notes', noteId), {
        id: noteId,
        userId: uid,
        title: payload.title.slice(0, 120),
        content: payload.content.slice(0, 20000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      payload.exists ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function clearUserWorkspaceData(uid: string): Promise<void> {
  const batch = writeBatch(db);
  for (const sub of ['events', 'todos', 'notes'] as const) {
    const q = query(collection(db, 'users', uid, sub), where('userId', '==', uid));
    try {
      const snap = await getDocs(q);
      snap.forEach((d) => batch.delete(d.ref));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/${sub}`);
    }
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

// Community Posts, Comments, Votes, Bookmarks (Real Verified Users Only, Anonymous Identity)
const VALID_TOPICS: CommunityTopic[] = [
  'Ask StuDeo',
  'Study Tips',
  'Experiences',
  'Motivation',
  'Resources',
];

export function subscribeCommunityPosts(
  onData: (posts: CommunityPost[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'posts';
  const q = query(collection(db, 'posts'), where('topic', 'in', VALID_TOPICS));
  return onSnapshot(
    q,
    (snap) => {
      const list: CommunityPost[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          authorId: String(d.authorId || ''),
          authorAlias: String(d.authorAlias || 'Anonymous'),
          authorAvatarId: normalizeAvatarId(d.authorAvatarId),
          topic: (d.topic as CommunityTopic) || 'Ask StuDeo',
          title: String(d.title || ''),
          body: String(d.body || ''),
          score: Number(d.score || 0),
          commentCount: Number(d.commentCount || 0),
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export function subscribePostComments(
  postId: string,
  onData: (comments: CommunityComment[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `posts/${postId}/comments`;
  const q = query(
    collection(db, 'posts', postId, 'comments'),
    where('postId', '==', postId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CommunityComment[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: String(d.id || docSnap.id),
            postId: String(d.postId || postId),
            parentCommentId: String(d.parentCommentId || ''),
            authorId: String(d.authorId || ''),
            authorAlias: String(d.authorAlias || 'Anonymous'),
            authorAvatarId: normalizeAvatarId(d.authorAvatarId),
            body: String(d.body || ''),
            score: Number(d.score || 0),
            createdAt: toIsoString(d.createdAt),
            updatedAt: toIsoString(d.updatedAt),
          };
        })
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export function subscribeUserVotes(
  uid: string,
  onData: (votes: Record<string, 1 | -1>) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/postVotes`;
  const q = query(collection(db, 'users', uid, 'postVotes'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, 1 | -1> = {};
      snap.forEach((d) => {
        const dir = d.data().direction;
        if (dir === 1 || dir === -1) map[d.id] = dir;
      });
      onData(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export function subscribeSavedPosts(
  uid: string,
  onData: (savedIds: Set<string>) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/savedPosts`;
  const q = query(collection(db, 'users', uid, 'savedPosts'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const next = new Set<string>();
      snap.forEach((d) => next.add(d.id));
      onData(next);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (e) {
        onError(e instanceof Error ? e : new Error(String(e)));
      }
    }
  );
}

export async function createCommunityPost(
  account: UserAccount,
  payload: { topic: CommunityTopic; title: string; body: string }
): Promise<void> {
  const postId = makeDocId('post');
  const batch = writeBatch(db);
  batch.set(doc(db, 'posts', postId), {
    id: postId,
    authorId: account.uid,
    authorAlias: sanitizeAlias(account.alias),
    authorAvatarId: normalizeAvatarId(account.avatarId),
    topic: payload.topic,
    title: payload.title.trim().slice(0, 160),
    body: payload.body.trim().slice(0, 4000),
    score: 1,
    commentCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'users', account.uid, 'postVotes', postId), {
    id: postId,
    userId: account.uid,
    direction: 1,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${postId}`);
  }
}

export async function voteCommunityPost(
  uid: string,
  postId: string,
  currentVote: 1 | -1 | 0,
  direction: 1 | -1
): Promise<void> {
  const nextVote: 1 | -1 | 0 = currentVote === direction ? 0 : direction;
  const delta = nextVote - currentVote;
  if (delta === 0) return;

  const batch = writeBatch(db);
  batch.update(doc(db, 'posts', postId), {
    score: increment(delta),
    updatedAt: serverTimestamp(),
  });
  const voteRef = doc(db, 'users', uid, 'postVotes', postId);
  if (nextVote === 0) {
    batch.delete(voteRef);
  } else {
    batch.set(voteRef, {
      id: postId,
      userId: uid,
      direction: nextVote,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function toggleSavedCommunityPost(
  uid: string,
  postId: string,
  currentlySaved: boolean
): Promise<void> {
  const path = `users/${uid}/savedPosts/${postId}`;
  try {
    if (currentlySaved) {
      await deleteDoc(doc(db, 'users', uid, 'savedPosts', postId));
    } else {
      await setDoc(doc(db, 'users', uid, 'savedPosts', postId), {
        id: postId,
        userId: uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      currentlySaved ? OperationType.DELETE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteCommunityPost(postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
  }
}

export async function addCommunityComment(
  account: UserAccount,
  postId: string,
  body: string,
  parentCommentId = ''
): Promise<void> {
  const commentId = makeDocId('cmt');
  const batch = writeBatch(db);
  batch.set(doc(db, 'posts', postId, 'comments', commentId), {
    id: commentId,
    postId,
    parentCommentId: parentCommentId.slice(0, 128),
    authorId: account.uid,
    authorAlias: sanitizeAlias(account.alias),
    authorAvatarId: normalizeAvatarId(account.avatarId),
    body: body.trim().slice(0, 2000),
    score: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'posts', postId), {
    commentCount: increment(1),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'users', account.uid, 'postVotes', commentId), {
    id: commentId,
    userId: account.uid,
    direction: 1,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `posts/${postId}/comments/${commentId}`
    );
  }
}

export async function voteCommunityComment(
  uid: string,
  postId: string,
  commentId: string,
  currentVote: 1 | -1 | 0,
  direction: 1 | -1
): Promise<void> {
  const nextVote: 1 | -1 | 0 = currentVote === direction ? 0 : direction;
  const delta = nextVote - currentVote;
  if (delta === 0) return;

  const batch = writeBatch(db);
  batch.update(doc(db, 'posts', postId, 'comments', commentId), {
    score: increment(delta),
    updatedAt: serverTimestamp(),
  });
  const voteRef = doc(db, 'users', uid, 'postVotes', commentId);
  if (nextVote === 0) {
    batch.delete(voteRef);
  } else {
    batch.set(voteRef, {
      id: commentId,
      userId: uid,
      direction: nextVote,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `posts/${postId}/comments/${commentId}`
    );
  }
}
