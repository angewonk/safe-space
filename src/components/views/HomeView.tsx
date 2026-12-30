import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Heart,
  Sparkles,
  CalendarClock,
  StickyNote,
  ArrowRight,
  MessageCircleHeart,
  Send,
  UserPlus,
  Mail,
} from 'lucide-react';
import { Avatar } from '../Avatar';
import { ASSETS } from '../../lib/media';
import {
  RANDOM_LOVE_MESSAGES,
  getDailyQuestionForDate,
  pickRandomItem,
} from '../../lib/curatedContent';
import {
  formatFriendlyDate,
  formatFriendlyTime,
  formatRelativeTime,
  getElapsedSince,
  getTodayKey,
  isReminderApproaching,
} from '../../lib/dateUtils';
import type {
  AppNotification,
  AppTab,
  CoupleNote,
  DailyAnswer,
  LoveLetter,
  LoveReason,
  Room,
  SharedReminder,
} from '../../types';
import { NOTE_COLORS } from '../../types';

interface HomeViewProps {
  room: Room;
  myInfo: { uid: string; name: string; photo: string; role: 'partner1' | 'partner2' };
  partnerInfo: { uid: string; name: string; fullName: string; photo: string } | null;
  notes: CoupleNote[];
  letters: LoveLetter[];
  reminders: SharedReminder[];
  reasons: LoveReason[];
  dailyAnswers: DailyAnswer[];
  notifications: AppNotification[];
  onNavigate: (tab: AppTab) => void;
  onSendHug: () => Promise<void>;
  onSubmitDailyAnswer: (dateKey: string, question: string, answer: string) => Promise<void>;
  onQuickLove: (text: string) => Promise<void>;
}

export function HomeView({
  room,
  myInfo,
  partnerInfo,
  notes,
  letters,
  reminders,
  reasons,
  dailyAnswers,
  notifications,
  onNavigate,
  onSendHug,
  onSubmitDailyAnswer,
  onQuickLove,
}: HomeViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [sendingHug, setSendingHug] = useState(false);

  const surprisePool = useMemo(() => {
    const customReasons = reasons.map((r) => `Reason ${r.createdByName} loves you: “${r.text}”`);
    const shortLetters = letters
      .filter((l) => l.kind === 'message' && l.content.length <= 180)
      .map((l) => `${l.content} — ${l.createdByName}`);
    return [...RANDOM_LOVE_MESSAGES, ...customReasons, ...shortLetters];
  }, [reasons, letters]);

  const [randomMessage, setRandomMessage] = useState(() =>
    pickRandomItem(RANDOM_LOVE_MESSAGES)
  );
  const [answerDraft, setAnswerDraft] = useState('');
  const [savingAnswer, setSavingAnswer] = useState(false);
  const [quickLoveDraft, setQuickLoveDraft] = useState('');
  const [sendingLove, setSendingLove] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const elapsed = useMemo(
    () => getElapsedSince(room.anniversaryDate, nowMs),
    [room.anniversaryDate, nowMs]
  );

  const greeting = useMemo(() => {
    const hr = new Date(nowMs).getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 18) return 'Good afternoon';
    return 'Good evening';
  }, [nowMs]);

  const todayKey = getTodayKey();
  const todayQuestion = useMemo(() => getDailyQuestionForDate(todayKey), [todayKey]);
  const todayAnswers = useMemo(
    () => dailyAnswers.filter((a) => a.dateKey === todayKey),
    [dailyAnswers, todayKey]
  );
  const myTodayAnswer = todayAnswers.find((a) => a.authorUid === myInfo.uid);
  const partnerTodayAnswer = todayAnswers.find((a) => a.authorUid !== myInfo.uid);

  useEffect(() => {
    if (myTodayAnswer && !answerDraft) {
      setAnswerDraft(myTodayAnswer.answer);
    }
  }, [myTodayAnswer?.answer]);

  const recentNotes = useMemo(() => {
    const sorted = [...notes].sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
    return sorted.slice(0, 4);
  }, [notes]);

  const upcomingReminders = useMemo(
    () =>
      reminders
        .filter((r) => !r.completed)
        .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
        .slice(0, 4),
    [reminders]
  );

  const favoriteMessages = useMemo(
    () => letters.filter((l) => l.isFavorite).slice(0, 3),
    [letters]
  );

  const handleHug = async () => {
    setSendingHug(true);
    try {
      await onSendHug();
    } finally {
      setSendingHug(false);
    }
  };

  const handleDailySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!answerDraft.trim()) return;
    setSavingAnswer(true);
    try {
      await onSubmitDailyAnswer(todayKey, todayQuestion, answerDraft);
    } finally {
      setSavingAnswer(false);
    }
  };

  const handleQuickLoveSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!quickLoveDraft.trim()) return;
    setSendingLove(true);
    try {
      await onQuickLove(quickLoveDraft);
      setQuickLoveDraft('');
    } finally {
      setSendingLove(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-soft">
      {/* Hero Banner with Both Partners + Live Counter */}
      <section className="relative rounded-3xl overflow-hidden border border-[#E9DFD7] dark:border-[#3A2F36] bg-[#2D2326]">
        <img
          src={ASSETS.heroCozyMorning}
          alt="Warm sunlit linen table with two ceramic coffee mugs and a sealed cream envelope"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/52 to-black/28" />

        <div className="relative p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 sm:gap-8 text-white">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="flex items-center -space-x-2.5 mb-3">
                <Avatar name={myInfo.name} src={myInfo.photo} size="md" tone="rose" />
                {partnerInfo ? (
                  <Avatar
                    name={partnerInfo.name}
                    src={partnerInfo.photo}
                    size="md"
                    tone="lavender"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('settings')}
                    className="h-11 w-11 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm border border-white/60 flex items-center justify-center transition-colors"
                    title="Invite your partner"
                  >
                    <UserPlus className="h-4 w-4 text-white" />
                  </button>
                )}
              </div>
              <p className="text-xs text-white/80 tracking-wide">
                {greeting} · {room.title}
              </p>
              <h1 className="font-display text-2xl sm:text-4xl leading-tight mt-1 text-balance">
                {partnerInfo ? `${myInfo.name} & ${partnerInfo.name}` : `Welcome home, ${myInfo.name}`}
              </h1>
              {!partnerInfo && (
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="mt-2 text-xs text-white/90 underline underline-offset-4 hover:text-white"
                >
                  Invite your partner by email to share this space
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleHug}
              disabled={sendingHug}
              className="self-start inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#C66178] active:scale-[0.98] disabled:opacity-70 text-white px-5 py-2.5 text-sm font-medium shadow-md transition-all whitespace-nowrap"
            >
              <Heart className={`h-4 w-4 fill-current ${sendingHug ? 'animate-hug-pulse' : ''}`} />
              Send a virtual hug
            </button>
          </div>

          <div className="pt-5 border-t border-white/20 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="text-xs text-white/75 mb-1.5">
                {elapsed.isFuture ? 'Counting down to' : 'Together since'}{' '}
                {formatFriendlyDate(room.anniversaryDate)}
              </p>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 tabular-nums">
                {elapsed.years > 0 && (
                  <span>
                    <strong className="font-display text-2xl sm:text-3xl font-medium">
                      {elapsed.years}
                    </strong>{' '}
                    <span className="text-xs text-white/80">
                      {elapsed.years === 1 ? 'year' : 'years'}
                    </span>
                  </span>
                )}
                <span>
                  <strong className="font-display text-2xl sm:text-3xl font-medium">
                    {elapsed.months}
                  </strong>{' '}
                  <span className="text-xs text-white/80">
                    {elapsed.months === 1 ? 'month' : 'months'}
                  </span>
                </span>
                <span>
                  <strong className="font-display text-2xl sm:text-3xl font-medium">
                    {elapsed.days}
                  </strong>{' '}
                  <span className="text-xs text-white/80">
                    {elapsed.days === 1 ? 'day' : 'days'}
                  </span>
                </span>
                <span className="text-sm text-white/85">
                  {String(elapsed.hours).padStart(2, '0')}:
                  {String(elapsed.minutes).padStart(2, '0')}:
                  {String(elapsed.seconds).padStart(2, '0')}
                </span>
              </div>
            </div>

            <div className="text-xs text-white/80 tabular-nums">
              {elapsed.totalDays.toLocaleString()} {elapsed.isFuture ? 'days away' : 'days together'}
              {room.lastHugCount > 0 && ` · ${room.lastHugCount} hugs shared`}
            </div>
          </div>
        </div>
      </section>

      {/* Random Love Message + Quick Send */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl bg-[#FBEFF2] dark:bg-[#2A1D23] border border-[#EED5DC] dark:border-[#492F39] p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-medium text-[#9D4559] dark:text-[#EE9AB0] mb-2">
              A little note for right now
            </p>
            <p className="font-display italic text-xl sm:text-2xl leading-snug text-[#2B2124] dark:text-[#F6EAEF]">
              “{randomMessage}”
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setRandomMessage(pickRandomItem(surprisePool, randomMessage))}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white dark:bg-[#3A2730] border border-[#E8CCD4] dark:border-[#593A47] px-4 py-2 text-sm font-medium text-[#8F3F52] dark:text-[#F3B6C5] hover:bg-[#FFF9FA] dark:hover:bg-[#462F3A] transition-colors"
            >
              <Sparkles className="h-4 w-4" />
              Surprise me
            </button>
            <button
              type="button"
              onClick={() => onNavigate('letters')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#8F3F52] dark:text-[#EE9AB0] hover:underline"
            >
              Open love letters
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleQuickLoveSubmit}
          className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div>
            <label
              htmlFor="quick-love"
              className="block font-display text-lg text-[#2B2124] dark:text-[#F4EBE6] mb-1"
            >
              Send a little love
            </label>
            <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mb-3">
              Leave a spontaneous thought they’ll find next time they open the app.
            </p>
            <textarea
              id="quick-love"
              rows={2}
              value={quickLoveDraft}
              onChange={(e) => setQuickLoveDraft(e.target.value)}
              maxLength={500}
              placeholder="Don't forget to drink water today, love…"
              className="w-full rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-3.5 py-2.5 text-sm text-[#2B2124] dark:text-[#F4EBE6] placeholder:text-[#9B8B90] resize-none"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sendingLove || !quickLoveDraft.trim()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] disabled:opacity-50 text-white px-5 py-2 text-sm font-medium transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              {sendingLove ? 'Sending…' : 'Send message'}
            </button>
          </div>
        </form>
      </section>

      {/* Main 2-column Dashboard Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Daily Question + Recent Notes */}
        <div className="lg:col-span-7 space-y-6">
          {/* Daily Question */}
          <div className="rounded-3xl bg-[#F2EEF9] dark:bg-[#241E2E] border border-[#DFD6EE] dark:border-[#3E334D] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5D4B7A] dark:text-[#D5C7EC]">
                <MessageCircleHeart className="h-3.5 w-3.5" />
                Daily question · {formatFriendlyDate(todayKey)}
              </p>
            </div>
            <h2 className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] leading-snug mb-4">
              {todayQuestion}
            </h2>

            {partnerTodayAnswer && (
              <div className="mb-4 rounded-2xl bg-white/80 dark:bg-[#2E273B] border border-[#E2DAEF] dark:border-[#463A58] p-3.5">
                <p className="text-xs font-medium text-[#5D4B7A] dark:text-[#D5C7EC] mb-1">
                  {partnerTodayAnswer.authorName}
                </p>
                <p className="text-sm text-[#2B2124] dark:text-[#F4EBE6] leading-relaxed">
                  {partnerTodayAnswer.answer}
                </p>
              </div>
            )}

            <form onSubmit={handleDailySubmit} className="space-y-3">
              <textarea
                rows={2}
                value={answerDraft}
                onChange={(e) => setAnswerDraft(e.target.value)}
                maxLength={1000}
                placeholder="Write your answer for today…"
                className="w-full rounded-2xl bg-white dark:bg-[#1B1623] border border-[#DDD4EB] dark:border-[#403452] px-3.5 py-2.5 text-sm text-[#2B2124] dark:text-[#F4EBE6] placeholder:text-[#8E81A2] resize-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#6C5B7A] dark:text-[#B9ACD0]">
                  {myTodayAnswer ? 'Shared — you can edit anytime today' : 'Waiting for your answer'}
                </span>
                <button
                  type="submit"
                  disabled={savingAnswer || !answerDraft.trim()}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-[#5D4B7A] hover:bg-[#4D3D66] disabled:opacity-50 text-white px-5 py-2 text-xs font-medium transition-colors"
                >
                  {savingAnswer ? 'Saving…' : myTodayAnswer ? 'Update answer' : 'Share answer'}
                </button>
              </div>
            </form>
          </div>

          {/* Recently Added Notes */}
          <div className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6]">
                Recent notes
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#B5546A] dark:text-[#E38A9E] hover:underline"
              >
                All notes
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {recentNotes.length === 0 ? (
              <div className="py-8 text-center">
                <StickyNote className="h-6 w-6 mx-auto text-[#B5A3A8] mb-2" />
                <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE]">
                  Your sticky board is quiet for now.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="mt-3 text-xs font-medium text-[#B5546A] dark:text-[#E38A9E] hover:underline"
                >
                  Leave the first note
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {recentNotes.map((note) => {
                  const colorDef =
                    NOTE_COLORS.find((c) => c.id === note.color) || NOTE_COLORS[0];
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => onNavigate('notes')}
                      className={`text-left rounded-2xl border p-4 transition-transform hover:-translate-y-0.5 ${colorDef.cardClass}`}
                    >
                      {note.title && (
                        <p className="font-medium text-sm text-[#2B2124] dark:text-[#F4EBE6] truncate mb-1">
                          {note.title}
                        </p>
                      )}
                      <p className="text-xs text-[#54464A] dark:text-[#D1C4C8] line-clamp-3 leading-relaxed">
                        {note.content}
                      </p>
                      <p className="text-[11px] text-[#7D6C71] dark:text-[#A99A9F] mt-2.5 truncate">
                        {note.isPinned ? 'Pinned · ' : ''}
                        {note.createdByName} · {formatRelativeTime(note.updatedAt || note.createdAt)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Upcoming Reminders, Favorite Messages & Activity */}
        <div className="lg:col-span-5 space-y-6">
          {/* Upcoming Reminders */}
          <div className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6]">
                Upcoming reminders
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('reminders')}
                className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#B5546A] dark:text-[#E38A9E] hover:underline"
              >
                Manage
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {upcomingReminders.length === 0 ? (
              <div className="py-6 text-center">
                <CalendarClock className="h-6 w-6 mx-auto text-[#B5A3A8] mb-2" />
                <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE]">
                  Nothing due right now.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#F0E8E1] dark:divide-[#2F262C]">
                {upcomingReminders.map((rem) => {
                  const soon = isReminderApproaching(rem.dueDate, rem.dueTime, rem.completed);
                  return (
                    <li key={rem.id} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => onNavigate('reminders')}
                        className="w-full text-left group"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-[#2B2124] dark:text-[#F4EBE6] group-hover:text-[#B5546A] dark:group-hover:text-[#E38A9E] transition-colors truncate">
                            {rem.title}
                          </span>
                          {soon && (
                            <span className="text-[11px] font-medium text-[#B5546A] dark:text-[#E38A9E] shrink-0">
                              Soon
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mt-0.5 tabular-nums">
                          {rem.dueDate ? formatFriendlyDate(rem.dueDate) : 'Anytime'}
                          {rem.dueTime ? ` · ${formatFriendlyTime(rem.dueTime)}` : ''}
                          {rem.recurrence !== 'none' ? ` · ${rem.recurrence}` : ''}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Favorite Messages */}
          {favoriteMessages.length > 0 && (
            <div className="rounded-3xl bg-[#FCF7EE] dark:bg-[#27211C] border border-[#EBDDC7] dark:border-[#40352B] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2 className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6]">
                  Saved favorites
                </h2>
                <Mail className="h-4 w-4 text-[#9E7B47] dark:text-[#DFBA80]" />
              </div>
              <div className="space-y-3">
                {favoriteMessages.map((msg) => (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => onNavigate('letters')}
                    className="w-full text-left pb-3 border-b border-[#EFE3D0] dark:border-[#3A3027] last:border-0 last:pb-0"
                  >
                    <p className="text-sm text-[#3B2E26] dark:text-[#EFE4DC] line-clamp-2 italic">
                      “{msg.content}”
                    </p>
                    <p className="text-[11px] text-[#7D6C5A] dark:text-[#BCA993] mt-1">
                      {msg.createdByName}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Recent Activity Feed */}
          <div className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-5 sm:p-6">
            <h2 className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mb-4">
              Recent activity
            </h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE]">
                Actions from both of you will appear here in real time.
              </p>
            ) : (
              <ul className="space-y-3">
                {notifications.slice(0, 5).map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="text-[#2B2124] dark:text-[#F4EBE6] font-medium">
                        {item.title}
                      </p>
                      {item.body && (
                        <p className="text-[#6C5B60] dark:text-[#B8A9AE] truncate mt-0.5">
                          {item.body}
                        </p>
                      )}
                    </div>
                    <span className="text-[#8A777D] dark:text-[#9D8D93] whitespace-nowrap shrink-0 tabular-nums">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
