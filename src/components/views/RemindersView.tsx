import { useMemo, useState, type FormEvent } from 'react';
import {
  Plus,
  Check,
  Repeat,
  CalendarClock,
  Pencil,
  Trash2,
  BellRing,
} from 'lucide-react';
import { ModalSheet } from '../ModalSheet';
import {
  formatFriendlyDate,
  formatFriendlyTime,
  getTodayKey,
  isReminderApproaching,
} from '../../lib/dateUtils';
import type {
  ReminderAssignee,
  ReminderPriority,
  ReminderRecurrence,
  Room,
  SharedReminder,
} from '../../types';

interface RemindersViewProps {
  room: Room;
  reminders: SharedReminder[];
  onSaveReminder: (input: {
    id?: string;
    title: string;
    description: string;
    dueDate: string;
    dueTime: string;
    assignedTo: ReminderAssignee;
    priority: ReminderPriority;
    recurrence: ReminderRecurrence;
  }) => Promise<void>;
  onToggleComplete: (reminder: SharedReminder) => Promise<void>;
  onDeleteReminder: (reminderId: string) => Promise<void>;
}

const QUICK_PRESETS = [
  "Don't forget to eat!",
  'Take your vitamins',
  'Call me when you’re free',
  'Movie night together',
  'Our next date',
  'Monthly anniversary',
];

export function RemindersView({
  room,
  reminders,
  onSaveReminder,
  onToggleComplete,
  onDeleteReminder,
}: RemindersViewProps) {
  const [filter, setFilter] = useState<'upcoming' | 'completed' | 'all'>('upcoming');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<SharedReminder | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(getTodayKey());
  const [dueTime, setDueTime] = useState('19:00');
  const [assignedTo, setAssignedTo] = useState<ReminderAssignee>('both');
  const [priority, setPriority] = useState<ReminderPriority>('medium');
  const [recurrence, setRecurrence] = useState<ReminderRecurrence>('none');
  const [saving, setSaving] = useState(false);

  const p1Name = room.partner1Nickname || room.partner1Name || 'Partner 1';
  const p2Name = room.partner2Nickname || room.partner2Name || 'Partner 2';

  const assigneeLabel = (val: ReminderAssignee) => {
    if (val === 'partner1') return p1Name;
    if (val === 'partner2') return p2Name;
    return 'Both of us';
  };

  const approachingCount = useMemo(
    () =>
      reminders.filter((r) => isReminderApproaching(r.dueDate, r.dueTime, r.completed)).length,
    [reminders]
  );

  const filtered = useMemo(() => {
    const list = reminders.filter((r) => {
      if (filter === 'upcoming') return !r.completed;
      if (filter === 'completed') return r.completed;
      return true;
    });
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
      return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
    });
  }, [reminders, filter]);

  const openNew = (presetTitle = '') => {
    setEditing(null);
    setTitle(presetTitle);
    setDescription('');
    setDueDate(getTodayKey());
    setDueTime('19:00');
    setAssignedTo('both');
    setPriority('medium');
    setRecurrence('none');
    setSheetOpen(true);
  };

  const openEdit = (rem: SharedReminder) => {
    setEditing(rem);
    setTitle(rem.title);
    setDescription(rem.description);
    setDueDate(rem.dueDate);
    setDueTime(rem.dueTime);
    setAssignedTo(rem.assignedTo);
    setPriority(rem.priority);
    setRecurrence(rem.recurrence);
    setSheetOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSaveReminder({
        id: editing?.id,
        title,
        description,
        dueDate,
        dueTime,
        assignedTo,
        priority,
        recurrence,
      });
      setSheetOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-soft">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-[#2B2124] dark:text-[#F4EBE6] whitespace-nowrap truncate">
            Reminders
          </h1>
          <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE] mt-1">
            Gentle nudges, recurring rituals, and plans for two.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openNew('')}
          className="self-start sm:self-auto inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] text-white px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Add reminder
        </button>
      </div>

      {approachingCount > 0 && (
        <div className="rounded-2xl bg-[#FCF4DF] dark:bg-[#2B251B] border border-[#EAD9B0] dark:border-[#4A3D29] px-4 py-3 flex items-center gap-2.5 text-sm text-[#4B3A1B] dark:text-[#F2E0B6]">
          <BellRing className="h-4 w-4 shrink-0" />
          <span>
            {approachingCount} {approachingCount === 1 ? 'reminder is' : 'reminders are'} coming up
            soon.
          </span>
        </div>
      )}

      {/* Quick Presets (flex-wrap, zero horizontal scroll) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => openNew(preset)}
            className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#F4EEE8] hover:bg-[#ECE2D9] dark:bg-[#2A2227] dark:hover:bg-[#362B32] text-xs font-medium text-[#524348] dark:text-[#D9CAD0] transition-colors"
          >
            + {preset}
          </button>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            {
              id: 'upcoming',
              label: `Upcoming (${reminders.filter((r) => !r.completed).length})`,
            },
            {
              id: 'completed',
              label: `Done (${reminders.filter((r) => r.completed).length})`,
            },
            { id: 'all', label: `All (${reminders.length})` },
          ] as { id: 'upcoming' | 'completed' | 'all'; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] px-4 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-[#2B2124] text-white dark:bg-[#F4EBE6] dark:text-[#1F181B]'
                : 'bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] text-[#6C5B60] dark:text-[#C5B3B8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Reminder List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-12 text-center">
          <CalendarClock className="h-6 w-6 mx-auto text-[#B5A3A8] mb-2" />
          <p className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mb-1">
            All clear here
          </p>
          <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE]">
            Add a reminder above so neither of you forgets the little things.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] divide-y divide-[#F0E8E1] dark:divide-[#2F262C] overflow-hidden">
          {filtered.map((rem) => {
            const soon = isReminderApproaching(rem.dueDate, rem.dueTime, rem.completed);
            const confirming = confirmDeleteId === rem.id;
            return (
              <div
                key={rem.id}
                className="p-4 sm:p-5 flex items-start gap-3.5 hover:bg-[#FCF9F6] dark:hover:bg-[#272025] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onToggleComplete(rem)}
                  aria-label={rem.completed ? 'Mark as not done' : 'Mark as completed'}
                  className={`mt-0.5 h-7 w-7 min-h-[28px] min-w-[28px] rounded-full border-2 flex items-center justify-center transition-colors shrink-0 ${
                    rem.completed
                      ? 'bg-[#B5546A] border-[#B5546A] text-white'
                      : 'border-[#CBBBC0] dark:border-[#5D4E55] hover:border-[#B5546A]'
                  }`}
                >
                  {rem.completed && <Check className="h-3.5 w-3.5" />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <h2
                      className={`text-sm sm:text-base font-medium ${
                        rem.completed
                          ? 'line-through text-[#8D7D82] dark:text-[#8F7F85]'
                          : 'text-[#2B2124] dark:text-[#F4EBE6]'
                      }`}
                    >
                      {rem.title}
                    </h2>
                    {soon && (
                      <span className="text-[11px] font-medium text-[#B5546A] dark:text-[#EE9AB0]">
                        Upcoming
                      </span>
                    )}
                    {rem.priority === 'high' && !rem.completed && (
                      <span className="text-[11px] font-medium text-[#A4463C] dark:text-[#F09A91]">
                        High priority
                      </span>
                    )}
                  </div>

                  {rem.description && (
                    <p className="text-xs sm:text-sm text-[#6C5B60] dark:text-[#B8A9AE] mt-1 leading-relaxed">
                      {rem.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#7D6C71] dark:text-[#A99A9F] mt-2 tabular-nums">
                    {rem.dueDate && <span>{formatFriendlyDate(rem.dueDate)}</span>}
                    {rem.dueTime && <span>· {formatFriendlyTime(rem.dueTime)}</span>}
                    <span>· {assigneeLabel(rem.assignedTo)}</span>
                    {rem.recurrence !== 'none' && (
                      <span className="inline-flex items-center gap-1">
                        · <Repeat className="h-3 w-3" /> {rem.recurrence}
                      </span>
                    )}
                    {rem.completed && rem.completedByName && (
                      <span>· Done by {rem.completedByName}</span>
                    )}
                    {!rem.completed && <span>· Added by {rem.createdByName}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {confirming ? (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteReminder(rem.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[34px] px-3 rounded-full bg-[#B53D4F] text-white text-xs font-medium"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[34px] px-2 text-xs text-[#6C5B60] dark:text-[#B8A9AE]"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(rem)}
                        className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center text-[#7D6C71] hover:bg-[#F3ECE6] dark:text-[#B8A9AE] dark:hover:bg-[#332A30]"
                        aria-label="Edit reminder"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(rem.id)}
                        className="min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center text-[#7D6C71] hover:text-[#B53D4F] hover:bg-[#F3ECE6] dark:text-[#B8A9AE] dark:hover:bg-[#332A30]"
                        aria-label="Delete reminder"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reminder Modal Sheet */}
      <ModalSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Edit reminder' : 'New shared reminder'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
              Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Take your vitamins"
              className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
              Details (optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              placeholder="Any little note to go with it…"
              className="w-full rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 py-2.5 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-3 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Time
              </label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-3 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                For who
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value as ReminderAssignee)}
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-3 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              >
                <option value="both">Both of us</option>
                <option value="partner1">{p1Name}</option>
                <option value="partner2">{p2Name}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ReminderPriority)}
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-3 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Repeat
              </label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as ReminderRecurrence)}
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-3 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              >
                <option value="none">Once</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EFE6DF] dark:border-[#332930]">
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="min-h-[44px] px-5 rounded-full text-sm font-medium text-[#6C5B60] dark:text-[#C5B3B8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="min-h-[44px] px-6 rounded-full bg-[#B5546A] hover:bg-[#9D4559] disabled:opacity-50 text-white text-sm font-medium"
            >
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add reminder'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
