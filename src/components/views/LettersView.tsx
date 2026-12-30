import { useMemo, useState, type FormEvent } from 'react';
import {
  Mail,
  MailOpen,
  Lock,
  Heart,
  Plus,
  Sparkles,
  Trash2,
  Clock,
  Shuffle,
} from 'lucide-react';
import { ModalSheet } from '../ModalSheet';
import {
  OPEN_WHEN_SUGGESTIONS,
  RANDOM_LOVE_MESSAGES,
  pickRandomItem,
} from '../../lib/curatedContent';
import {
  formatShortDateTime,
  formatUnlockCountdown,
  isUnlockReady,
} from '../../lib/dateUtils';
import {
  REACTION_EMOJIS,
  type LetterKind,
  type LoveLetter,
  type LoveReason,
} from '../../types';

interface LettersViewProps {
  letters: LoveLetter[];
  reasons: LoveReason[];
  myUid: string;
  onCreateLetter: (input: {
    kind: LetterKind;
    title: string;
    content: string;
    openCondition?: string;
    unlockAt?: string;
  }) => Promise<void>;
  onToggleFavorite: (letter: LoveLetter) => Promise<void>;
  onMarkOpened: (letter: LoveLetter) => Promise<void>;
  onToggleReaction: (letter: LoveLetter, emoji: string) => Promise<void>;
  onDeleteLetter: (letterId: string) => Promise<void>;
  onAddReason: (text: string) => Promise<void>;
  onDeleteReason: (reasonId: string) => Promise<void>;
}

type LettersSubTab = 'messages' | 'scheduled' | 'open_when' | 'reasons';

export function LettersView({
  letters,
  reasons,
  myUid,
  onCreateLetter,
  onToggleFavorite,
  onMarkOpened,
  onToggleReaction,
  onDeleteLetter,
  onAddReason,
  onDeleteReason,
}: LettersViewProps) {
  const [subTab, setSubTab] = useState<LettersSubTab>('messages');
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerKind, setComposerKind] = useState<LetterKind>('message');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [openCondition, setOpenCondition] = useState(OPEN_WHEN_SUGGESTIONS[0]);
  const [unlockAt, setUnlockAt] = useState('');
  const [saving, setSaving] = useState(false);

  const [openedLetter, setOpenedLetter] = useState<LoveLetter | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [reasonDraft, setReasonDraft] = useState('');
  const [addingReason, setAddingReason] = useState(false);
  const [spotlightReason, setSpotlightReason] = useState<LoveReason | null>(null);

  const loveMessages = useMemo(
    () => letters.filter((l) => l.kind === 'message'),
    [letters]
  );
  const scheduledLetters = useMemo(
    () => letters.filter((l) => l.kind === 'scheduled'),
    [letters]
  );
  const openWhenLetters = useMemo(
    () => letters.filter((l) => l.kind === 'open_when'),
    [letters]
  );

  const openComposer = (kind: LetterKind) => {
    setComposerKind(kind);
    setTitle('');
    setContent('');
    setOpenCondition(OPEN_WHEN_SUGGESTIONS[0]);
    const tomorrow = new Date(Date.now() + 86400000);
    const localIso = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    setUnlockAt(localIso);
    setComposerOpen(true);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    try {
      await onCreateLetter({
        kind: composerKind,
        title,
        content,
        openCondition: composerKind === 'open_when' ? openCondition : '',
        unlockAt: composerKind === 'scheduled' ? unlockAt : '',
      });
      setComposerOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEnvelope = async (letter: LoveLetter) => {
    setOpenedLetter(letter);
    if (!letter.isOpened) {
      await onMarkOpened(letter);
    }
  };

  const handleReasonSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reasonDraft.trim()) return;
    setAddingReason(true);
    try {
      await onAddReason(reasonDraft);
      setReasonDraft('');
    } finally {
      setAddingReason(false);
    }
  };

  const renderReactions = (letter: LoveLetter) => (
    <div className="flex flex-wrap items-center gap-1">
      {REACTION_EMOJIS.map((emoji) => {
        const count = letter.reactions.filter((r) => r.endsWith(`:${emoji}`)).length;
        const mine = letter.reactions.includes(`${myUid}:${emoji}`);
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onToggleReaction(letter, emoji)}
            className={`min-h-[34px] px-2.5 rounded-full text-xs inline-flex items-center gap-1 transition-colors ${
              mine
                ? 'bg-[#F6DCE3] text-[#8F3F52] dark:bg-[#462934] dark:text-[#F4BAC9] border border-[#E6BDC9] dark:border-[#663A49]'
                : 'bg-[#FAF6F2] dark:bg-[#2A2227] text-[#6C5B60] dark:text-[#C5B3B8] hover:bg-[#F3ECE6] dark:hover:bg-[#362B32]'
            }`}
            aria-label={`React with ${emoji}`}
          >
            <span>{emoji}</span>
            {count > 0 && <span className="tabular-nums font-medium">{count}</span>}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-soft">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-[#2B2124] dark:text-[#F4EBE6] whitespace-nowrap truncate">
            Love Letters
          </h1>
          <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE] mt-1">
            Sweet messages, scheduled surprises, open-when envelopes, and reasons why.
          </p>
        </div>
        {subTab !== 'reasons' && (
          <button
            type="button"
            onClick={() =>
              openComposer(
                subTab === 'scheduled'
                  ? 'scheduled'
                  : subTab === 'open_when'
                    ? 'open_when'
                    : 'message'
              )
            }
            className="self-start sm:self-auto inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] text-white px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {subTab === 'scheduled'
              ? 'Schedule letter'
              : subTab === 'open_when'
                ? 'Seal open-when'
                : 'Write message'}
          </button>
        )}
      </div>

      {/* Sub-tabs (flex-wrap for zero horizontal scrolling) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'messages', label: `Love notes (${loveMessages.length})` },
            { id: 'scheduled', label: `Scheduled (${scheduledLetters.length})` },
            { id: 'open_when', label: `Open when (${openWhenLetters.length})` },
            { id: 'reasons', label: `Reasons (${reasons.length})` },
          ] as { id: LettersSubTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-[#2B2124] text-white dark:bg-[#F4EBE6] dark:text-[#1F181B]'
                : 'bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] text-[#6C5B60] dark:text-[#C5B3B8] hover:text-[#2B2124] dark:hover:text-[#F4EBE6]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Love Notes */}
      {subTab === 'messages' && (
        <div className="space-y-4">
          {loveMessages.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-12 text-center">
              <Mail className="h-6 w-6 mx-auto text-[#B5A3A8] mb-2" />
              <p className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mb-1">
                No love notes yet
              </p>
              <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE] mb-5">
                Leave a short line or a long letter to brighten their day.
              </p>
              <button
                type="button"
                onClick={() => openComposer('message')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] text-white px-5 py-2.5 text-sm font-medium"
              >
                <Heart className="h-4 w-4 fill-current" />
                Send a little love
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {loveMessages.map((letter) => (
                <article
                  key={letter.id}
                  className="rounded-3xl bg-[#FFFDFB] dark:bg-[#211B1F] border border-[#EEDCE1] dark:border-[#3F2F36] p-5 sm:p-6 flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-[#8A747B] dark:text-[#B5A0A7]">
                        From {letter.createdByName} · {formatShortDateTime(letter.createdAt)}
                      </p>
                      {letter.title && (
                        <h2 className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mt-1">
                          {letter.title}
                        </h2>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(letter)}
                      className={`min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center transition-colors ${
                        letter.isFavorite
                          ? 'text-[#B5546A] dark:text-[#EE9AB0] bg-[#FBEFF2] dark:bg-[#3A252E]'
                          : 'text-[#9A888E] hover:bg-[#F4EEE8] dark:hover:bg-[#2E252B]'
                      }`}
                      aria-label={letter.isFavorite ? 'Remove favorite' : 'Favorite message'}
                    >
                      <Heart className={`h-4 w-4 ${letter.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <p className="text-sm sm:text-[15px] text-[#3B2E32] dark:text-[#EAE0E3] whitespace-pre-wrap leading-relaxed break-words">
                    {letter.content}
                  </p>

                  <div className="pt-3 border-t border-[#F0E6E9] dark:border-[#33272D] flex flex-wrap items-center justify-between gap-2">
                    {renderReactions(letter)}
                    {confirmDeleteId === letter.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteLetter(letter.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[32px] px-3 rounded-full bg-[#B53D4F] text-white text-xs font-medium"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[32px] px-2 text-xs text-[#6C5B60] dark:text-[#B8A9AE]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(letter.id)}
                        className="min-h-[34px] min-w-[34px] rounded-full flex items-center justify-center text-[#9A888E] hover:text-[#B53D4F] transition-colors"
                        aria-label="Delete message"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Scheduled Letters */}
      {subTab === 'scheduled' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {scheduledLetters.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3 rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-12 text-center">
              <Clock className="h-6 w-6 mx-auto text-[#B5A3A8] mb-2" />
              <p className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mb-1">
                No scheduled letters yet
              </p>
              <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE]">
                Write a note now and choose the exact date and time it unlocks.
              </p>
            </div>
          ) : (
            scheduledLetters.map((letter) => {
              const ready = isUnlockReady(letter.unlockAt) || letter.createdByUid === myUid;
              const isLocked = !isUnlockReady(letter.unlockAt);
              return (
                <article
                  key={letter.id}
                  className="rounded-3xl bg-[#FCF7EE] dark:bg-[#27211C] border border-[#EBDDC7] dark:border-[#40352B] p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="h-11 w-11 rounded-2xl bg-white/85 dark:bg-[#382F26] text-[#9E7B47] dark:text-[#DFBA80] flex items-center justify-center mb-4">
                      {isLocked ? <Lock className="h-5 w-5" /> : <MailOpen className="h-5 w-5" />}
                    </div>
                    <h2 className="font-display text-lg text-[#2B2124] dark:text-[#F4EBE6]">
                      {letter.title || 'A scheduled letter'}
                    </h2>
                    <p className="text-xs text-[#7D6C5A] dark:text-[#C5B29A] mt-1 tabular-nums">
                      From {letter.createdByName} · {formatUnlockCountdown(letter.unlockAt)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#EFE3D0] dark:border-[#3A3027]">
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => handleOpenEnvelope(letter)}
                      className="min-h-[40px] px-4 rounded-full bg-[#9E7B47] hover:bg-[#87683B] disabled:opacity-45 text-white text-xs font-medium transition-colors"
                    >
                      {isLocked && letter.createdByUid !== myUid
                        ? 'Still sealed'
                        : isLocked
                          ? 'Preview letter'
                          : 'Open letter'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteLetter(letter.id)}
                      className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-[#8B7864] hover:text-[#B53D4F]"
                      aria-label="Delete scheduled letter"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Open When Envelopes */}
      {subTab === 'open_when' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {openWhenLetters.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3 rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-12 text-center">
              <Mail className="h-6 w-6 mx-auto text-[#B5A3A8] mb-2" />
              <p className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mb-1">
                No Open-When envelopes yet
              </p>
              <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE]">
                Seal comforting letters for moments like “Open when you miss me.”
              </p>
            </div>
          ) : (
            openWhenLetters.map((letter) => (
              <article
                key={letter.id}
                className="rounded-3xl bg-[#F2EEF9] dark:bg-[#251F30] border border-[#DFD6EE] dark:border-[#3E334D] p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="h-11 w-11 rounded-2xl bg-white/85 dark:bg-[#352C44] text-[#5D4B7A] dark:text-[#D5C7EC] flex items-center justify-center mb-4">
                    {letter.isOpened ? <MailOpen className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
                  </div>
                  <h2 className="font-display text-lg text-[#2B2124] dark:text-[#F4EBE6] leading-snug">
                    {letter.openCondition || letter.title || 'Open when you need me'}
                  </h2>
                  <p className="text-xs text-[#6B5A86] dark:text-[#BCAED4] mt-1">
                    From {letter.createdByName} · {letter.isOpened ? 'Opened' : 'Sealed'}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2DAEF] dark:border-[#3A304A]">
                  <button
                    type="button"
                    onClick={() => handleOpenEnvelope(letter)}
                    className="min-h-[40px] px-4 rounded-full bg-[#5D4B7A] hover:bg-[#4C3D64] text-white text-xs font-medium transition-colors"
                  >
                    {letter.isOpened ? 'Read again' : 'Break seal'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteLetter(letter.id)}
                    className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-[#7A6B91] hover:text-[#B53D4F]"
                    aria-label="Delete envelope"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Reasons Why I Love You */}
      {subTab === 'reasons' && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-[#FBEFF2] dark:bg-[#2B1D23] border border-[#EED5DC] dark:border-[#4A2F3A] p-5 sm:p-6">
            <form onSubmit={handleReasonSubmit} className="space-y-3">
              <label className="block font-display text-xl text-[#2B2124] dark:text-[#F4EBE6]">
                Add a reason why I love you
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={reasonDraft}
                  onChange={(e) => setReasonDraft(e.target.value)}
                  maxLength={500}
                  placeholder="Because you always save me the last bite…"
                  className="flex-1 min-h-[44px] rounded-full bg-white dark:bg-[#1D1519] border border-[#E6CFD6] dark:border-[#4F3540] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6] placeholder:text-[#9A8189]"
                />
                <button
                  type="submit"
                  disabled={addingReason || !reasonDraft.trim()}
                  className="min-h-[44px] px-6 rounded-full bg-[#B5546A] hover:bg-[#9D4559] disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap"
                >
                  {addingReason ? 'Adding…' : 'Add reason'}
                </button>
              </div>
            </form>

            {reasons.length > 0 && (
              <div className="mt-4 pt-4 border-t border-[#EED5DC] dark:border-[#462E37] flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#804856] dark:text-[#E5B8C4]">
                  {spotlightReason
                    ? `“${spotlightReason.text}” — ${spotlightReason.createdByName}`
                    : `${reasons.length} reasons saved in your jar`}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setSpotlightReason(pickRandomItem(reasons, spotlightReason || undefined))
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white/85 dark:bg-[#3A2730] px-3.5 text-xs font-medium text-[#8F3F52] dark:text-[#F2B7C6]"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Pick one
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {reasons.map((reason, idx) => (
              <article
                key={reason.id}
                className="rounded-2xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <span className="text-[11px] text-[#9A858C] tabular-nums">
                    No. {reasons.length - idx}
                  </span>
                  <p className="text-sm text-[#2B2124] dark:text-[#F4EBE6] leading-relaxed mt-1">
                    {reason.text}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#7D6C71] dark:text-[#A99A9F]">
                  <span>{reason.createdByName}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteReason(reason.id)}
                    className="p-1.5 rounded-full hover:text-[#B53D4F]"
                    aria-label="Delete reason"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Composer Sheet */}
      <ModalSheet
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        title={
          composerKind === 'scheduled'
            ? 'Schedule a love letter'
            : composerKind === 'open_when'
              ? 'Seal an Open-When letter'
              : 'Send a little love'
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'message', label: 'Send now' },
                { id: 'scheduled', label: 'Schedule' },
                { id: 'open_when', label: 'Open when' },
              ] as { id: LetterKind; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setComposerKind(opt.id)}
                className={`min-h-[38px] px-4 rounded-full text-xs font-medium ${
                  composerKind === opt.id
                    ? 'bg-[#B5546A] text-white'
                    : 'bg-[#F4EEE8] dark:bg-[#2E252B] text-[#524348] dark:text-[#D5C6CB]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {composerKind === 'open_when' && (
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                When should this be opened?
              </label>
              <input
                type="text"
                value={openCondition}
                onChange={(e) => setOpenCondition(e.target.value)}
                maxLength={120}
                required
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {OPEN_WHEN_SUGGESTIONS.slice(0, 4).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setOpenCondition(s)}
                    className="min-h-[32px] px-3 rounded-full bg-[#F2EEF9] dark:bg-[#2D253B] text-[11px] text-[#5D4B7A] dark:text-[#D5C7EC]"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {composerKind === 'scheduled' && (
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Unlock date & time
              </label>
              <input
                type="datetime-local"
                value={unlockAt}
                onChange={(e) => setUnlockAt(e.target.value)}
                required
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
              Title (optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="A tiny reminder for you"
              className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB]">
                Message
              </label>
              <button
                type="button"
                onClick={() => setContent(pickRandomItem(RANDOM_LOVE_MESSAGES, content))}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#B5546A] dark:text-[#E38A9E] hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Use sweet phrase
              </button>
            </div>
            <textarea
              rows={5}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={5000}
              placeholder="Write from the heart…"
              className="w-full rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 py-3 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EFE6DF] dark:border-[#332930]">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="min-h-[44px] px-5 rounded-full text-sm font-medium text-[#6C5B60] dark:text-[#C5B3B8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !content.trim()}
              className="min-h-[44px] px-6 rounded-full bg-[#B5546A] hover:bg-[#9D4559] disabled:opacity-50 text-white text-sm font-medium"
            >
              {saving ? 'Saving…' : 'Send letter'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Opened Envelope Reader Sheet */}
      <ModalSheet
        open={Boolean(openedLetter)}
        onClose={() => setOpenedLetter(null)}
        title={
          openedLetter?.openCondition || openedLetter?.title || 'A letter for you'
        }
        subtitle={
          openedLetter
            ? `From ${openedLetter.createdByName} · ${formatShortDateTime(openedLetter.createdAt)}`
            : undefined
        }
      >
        {openedLetter && (
          <div className="space-y-5">
            <p className="font-display text-base sm:text-lg leading-relaxed text-[#2B2124] dark:text-[#F4EBE6] whitespace-pre-wrap">
              {openedLetter.content}
            </p>
            <div className="pt-4 border-t border-[#EFE6DF] dark:border-[#332930]">
              {renderReactions(openedLetter)}
            </div>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
