export type AvatarId = 'pen' | 'highlighter' | 'mug' | 'calculator' | 'book';

export type EventKind = 'deadline' | 'activity' | 'exam' | 'study';

export type TodoPriority = 'high' | 'medium' | 'low';

export type CommunityTopic =
  | 'Ask StuDeo'
  | 'Study Tips'
  | 'Experiences'
  | 'Motivation'
  | 'Resources';

export type ThemeMode = 'light' | 'dark' | 'light-lavender' | 'dark-violet';
export type AccentPalette = 'cobalt' | 'emerald' | 'amber' | 'slate';
export type LayoutDensity = 'comfortable' | 'compact';

export interface AppSettings {
  theme: ThemeMode;
  accent: AccentPalette;
  density: LayoutDensity;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  defaultReminderMinutes: number;
}

export interface UserAccount extends AppSettings {
  uid: string;
  alias: string;
  avatarId: AvatarId;
  motto: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  userId: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  kind: EventKind;
  course: string;
  notes: string;
  reminderMinutes: number;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TodoItem {
  id: string;
  userId: string;
  title: string;
  completed: boolean;
  priority: TodoPriority;
  category: string;
  dueLabel: string;
  createdAt: string;
  updatedAt: string;
}

export interface NoteDocument {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorAlias: string;
  authorAvatarId: AvatarId;
  topic: CommunityTopic;
  title: string;
  body: string;
  score: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  parentCommentId: string;
  authorId: string;
  authorAlias: string;
  authorAvatarId: AvatarId;
  body: string;
  score: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  eventId?: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  kind: EventKind | 'system';
}
