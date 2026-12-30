import type { Timestamp } from 'firebase/firestore';

export type AppTab =
  | 'home'
  | 'notes'
  | 'letters'
  | 'reminders'
  | 'memories'
  | 'bucket'
  | 'settings';

export type ThemeMode = 'light' | 'dark' | 'system';

export type NoteCategory =
  | 'remember'
  | 'important'
  | 'thoughts'
  | 'love'
  | 'personal'
  | 'together';

export type NoteColor = 'cream' | 'blush' | 'lavender' | 'sage' | 'butter' | 'sky';

export type LetterKind = 'message' | 'scheduled' | 'open_when';

export type ReminderAssignee = 'partner1' | 'partner2' | 'both';
export type ReminderPriority = 'low' | 'medium' | 'high';
export type ReminderRecurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export type BucketCategory = 'travel' | 'date' | 'milestone' | 'cozy' | 'adventure';

export type MemoryImageSource =
  | 'upload'
  | 'url'
  | 'cafe_preset'
  | 'picnic_preset'
  | 'morning_preset';

export type NotificationType =
  | 'note'
  | 'letter'
  | 'scheduled'
  | 'reminder'
  | 'hug'
  | 'bucket'
  | 'memory'
  | 'reason'
  | 'question'
  | 'system';

export interface UserProfile {
  uid: string;
  displayName: string;
  nickname: string;
  email: string;
  photoURL: string;
  activeRoomId: string;
  theme: ThemeMode;
  browserNotifications: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Room {
  id: string;
  title: string;
  ownerUid: string;
  memberUids: string[];
  partner1Uid: string;
  partner1Name: string;
  partner1Nickname: string;
  partner1Photo: string;
  partner2Uid: string;
  partner2Name: string;
  partner2Nickname: string;
  partner2Photo: string;
  acceptedInviteId: string;
  anniversaryDate: string;
  lastHugByUid: string;
  lastHugByName: string;
  lastHugCount: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Invite {
  id: string;
  roomId: string;
  roomTitle: string;
  inviterUid: string;
  inviterName: string;
  inviteeEmail: string;
  status: 'pending' | 'accepted' | 'declined' | 'revoked';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CoupleNote {
  id: string;
  roomId: string;
  title: string;
  content: string;
  category: NoteCategory;
  color: NoteColor;
  isPinned: boolean;
  isFavorite: boolean;
  createdByUid: string;
  createdByName: string;
  updatedByUid: string;
  updatedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LoveLetter {
  id: string;
  roomId: string;
  kind: LetterKind;
  title: string;
  content: string;
  openCondition: string;
  unlockAt: string;
  isOpened: boolean;
  isFavorite: boolean;
  reactions: string[];
  createdByUid: string;
  createdByName: string;
  updatedByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SharedReminder {
  id: string;
  roomId: string;
  title: string;
  description: string;
  dueDate: string;
  dueTime: string;
  assignedTo: ReminderAssignee;
  priority: ReminderPriority;
  recurrence: ReminderRecurrence;
  completed: boolean;
  completedByUid: string;
  completedByName: string;
  createdByUid: string;
  createdByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LoveReason {
  id: string;
  roomId: string;
  text: string;
  createdByUid: string;
  createdByName: string;
  createdAt?: Timestamp | null;
}

export interface BucketItem {
  id: string;
  roomId: string;
  title: string;
  description: string;
  category: BucketCategory;
  completed: boolean;
  completedByName: string;
  targetSeason: string;
  createdByUid: string;
  createdByName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface MemoryItem {
  id: string;
  roomId: string;
  title: string;
  caption: string;
  date: string;
  imageUrl: string;
  imageSource: MemoryImageSource;
  createdByUid: string;
  createdByName: string;
  createdAt?: Timestamp | null;
}

export interface DailyAnswer {
  id: string;
  roomId: string;
  dateKey: string;
  question: string;
  answer: string;
  authorUid: string;
  authorName: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type CustomImageSource =
  | 'default'
  | 'upload'
  | 'url'
  | 'cafe_preset'
  | 'picnic_preset'
  | 'morning_preset';

export interface CustomizationItem {
  id: string;
  roomId: string;
  kind: 'hero' | 'note' | 'avatar';
  text: string;
  imageUrl: string;
  imageSource: CustomImageSource;
  updatedByUid: string;
  updatedByName: string;
  updatedAt?: Timestamp | null;
}

export interface AppNotification {
  id: string;
  roomId: string;
  type: NotificationType;
  title: string;
  body: string;
  actorUid: string;
  actorName: string;
  targetTab: AppTab | '';
  readByUids: string[];
  createdAt?: Timestamp | null;
}

export const NOTE_CATEGORIES: { id: NoteCategory; label: string; shortLabel: string }[] = [
  { id: 'love', label: 'Love notes', shortLabel: 'Love' },
  { id: 'remember', label: 'Things to remember', shortLabel: 'Remember' },
  { id: 'important', label: 'Important messages', shortLabel: 'Important' },
  { id: 'thoughts', label: 'Random thoughts', shortLabel: 'Thoughts' },
  { id: 'personal', label: 'Personal reminders', shortLabel: 'Personal' },
  { id: 'together', label: 'Things to do together', shortLabel: 'Together' },
];

export const NOTE_COLORS: {
  id: NoteColor;
  label: string;
  swatch: string;
  cardClass: string;
}[] = [
  {
    id: 'cream',
    label: 'Cream',
    swatch: '#F6ECDA',
    cardClass:
      'bg-[#FCF7EE] border-[#EBDDC7] dark:bg-[#2A231E] dark:border-[#42362D]',
  },
  {
    id: 'blush',
    label: 'Blush',
    swatch: '#F5D8E0',
    cardClass:
      'bg-[#FBEFF2] border-[#EED5DC] dark:bg-[#2F1F25] dark:border-[#4A303A]',
  },
  {
    id: 'lavender',
    label: 'Lavender',
    swatch: '#E2DAEF',
    cardClass:
      'bg-[#F2EEF9] border-[#DFD6EE] dark:bg-[#262030] dark:border-[#3E334D]',
  },
  {
    id: 'sage',
    label: 'Sage',
    swatch: '#D5E5D8',
    cardClass:
      'bg-[#EDF4EE] border-[#D4E2D6] dark:bg-[#1E2922] dark:border-[#324338]',
  },
  {
    id: 'butter',
    label: 'Butter',
    swatch: '#F6E6B8',
    cardClass:
      'bg-[#FCF4DF] border-[#EAD9B0] dark:bg-[#2B251B] dark:border-[#453A28]',
  },
  {
    id: 'sky',
    label: 'Mist',
    swatch: '#D6E3EE',
    cardClass:
      'bg-[#EEF3F8] border-[#D3DFEA] dark:bg-[#1E252D] dark:border-[#323E4B]',
  },
];

export const BUCKET_CATEGORIES: { id: BucketCategory; label: string }[] = [
  { id: 'date', label: 'Dates' },
  { id: 'cozy', label: 'Cozy' },
  { id: 'travel', label: 'Travel' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'milestone', label: 'Milestones' },
];

export const REACTION_EMOJIS = ['❤️', '😘', '🤗', '🥹', '🌸', '✨'];
