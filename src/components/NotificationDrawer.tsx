import {
  Bell,
  CheckCheck,
  Heart,
  Mail,
  StickyNote,
  CalendarClock,
  Camera,
  ListChecks,
  MessageCircleHeart,
  Sparkles,
} from 'lucide-react';
import { ModalSheet } from './ModalSheet';
import { formatRelativeTime } from '../lib/dateUtils';
import type { AppNotification, AppTab, NotificationType } from '../types';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  currentUid: string;
  browserNotificationsEnabled: boolean;
  onToggleBrowserNotifications: () => void;
  onMarkAllRead: () => void;
  onOpenNotification: (item: AppNotification) => void;
}

function getNotifIcon(type: NotificationType) {
  switch (type) {
    case 'hug':
      return Heart;
    case 'letter':
    case 'scheduled':
      return Mail;
    case 'note':
      return StickyNote;
    case 'reminder':
      return CalendarClock;
    case 'memory':
      return Camera;
    case 'bucket':
      return ListChecks;
    case 'question':
      return MessageCircleHeart;
    default:
      return Sparkles;
  }
}

export function NotificationDrawer({
  open,
  onClose,
  notifications,
  currentUid,
  browserNotificationsEnabled,
  onToggleBrowserNotifications,
  onMarkAllRead,
  onOpenNotification,
}: NotificationDrawerProps) {
  const unreadCount = notifications.filter((n) => !n.readByUids.includes(currentUid)).length;

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Notifications"
      subtitle={unreadCount > 0 ? `${unreadCount} unread updates` : 'Everything is caught up'}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFE6DF] dark:border-[#332930]">
          <button
            type="button"
            onClick={onToggleBrowserNotifications}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#F4EEE8] dark:bg-[#2E252B] hover:bg-[#ECE2D9] dark:hover:bg-[#3A2F36] px-4 py-1.5 text-xs font-medium text-[#2B2124] dark:text-[#F4EBE6] transition-colors"
          >
            <Bell className="h-3.5 w-3.5" />
            {browserNotificationsEnabled ? 'Browser alerts on' : 'Enable browser alerts'}
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex min-h-[40px] items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B5546A] dark:text-[#E38A9E] hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE]">
              No activity yet. Leave a note or send a virtual hug to get started.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F0E8E1] dark:divide-[#2F262C]">
            {notifications.map((item) => {
              const Icon = getNotifIcon(item.type);
              const isUnread = !item.readByUids.includes(currentUid);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onOpenNotification(item);
                    if (item.targetTab) onClose();
                  }}
                  className={`w-full text-left flex items-start gap-3 py-3.5 px-2 rounded-xl transition-colors ${
                    isUnread
                      ? 'bg-[#FBEFF2]/60 dark:bg-[#2F1F25]/60 hover:bg-[#FBEFF2] dark:hover:bg-[#39262E]'
                      : 'hover:bg-[#FAF6F2] dark:hover:bg-[#2A2227]'
                  }`}
                >
                  <div
                    className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      item.type === 'hug'
                        ? 'bg-[#F7DFE5] text-[#B5546A] dark:bg-[#462934] dark:text-[#EE9AB0]'
                        : 'bg-[#F3ECE6] text-[#6C5B60] dark:bg-[#31282E] dark:text-[#C5B5BA]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p
                        className={`text-sm truncate ${
                          isUnread
                            ? 'font-semibold text-[#2B2124] dark:text-[#F4EBE6]'
                            : 'font-medium text-[#46383D] dark:text-[#D9CBCF]'
                        }`}
                      >
                        {item.title}
                      </p>
                      <span className="text-[11px] text-[#8A777D] dark:text-[#9D8D93] whitespace-nowrap shrink-0 tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    {item.body && (
                      <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mt-0.5 line-clamp-2">
                        {item.body}
                      </p>
                    )}
                    <p className="text-[11px] text-[#8A777D] dark:text-[#9D8D93] mt-1">
                      {item.actorName}
                      {item.targetTab ? ` · Open ${item.targetTab as AppTab}` : ''}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
