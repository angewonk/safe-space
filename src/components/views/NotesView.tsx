import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Pin, Star, Trash2, Pencil, Search } from 'lucide-react';
import { ModalSheet } from '../ModalSheet';
import { Avatar } from '../Avatar';
import { formatShortDateTime } from '../../lib/dateUtils';
import {
  NOTE_CATEGORIES,
  NOTE_COLORS,
  type CoupleNote,
  type NoteCategory,
  type NoteColor,
} from '../../types';

interface NotesViewProps {
  notes: CoupleNote[];
  myPhoto: string;
  partnerPhoto: string;
  myUid: string;
  onSaveNote: (input: {
    id?: string;
    title: string;
    content: string;
    category: NoteCategory;
    color: NoteColor;
  }) => Promise<void>;
  onToggleFlag: (note: CoupleNote, field: 'isPinned' | 'isFavorite') => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
}

export function NotesView({
  notes,
  myPhoto,
  partnerPhoto,
  myUid,
  onSaveNote,
  onToggleFlag,
  onDeleteNote,
}: NotesViewProps) {
  const [filterCat, setFilterCat] = useState<NoteCategory | 'all' | 'favorites'>('all');
  const [search, setSearch] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<CoupleNote | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoteCategory>('love');
  const [color, setColor] = useState<NoteColor>('blush');
  const [saving, setSaving] = useState(false);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((note) => {
        if (filterCat === 'favorites' && !note.isFavorite) return false;
        if (filterCat !== 'all' && filterCat !== 'favorites' && note.category !== filterCat) {
          return false;
        }
        if (q) {
          return (
            note.title.toLowerCase().includes(q) ||
            note.content.toLowerCase().includes(q) ||
            note.createdByName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
  }, [notes, filterCat, search]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setCategory('love');
    setColor('blush');
    setSheetOpen(true);
  };

  const openEdit = (note: CoupleNote) => {
    setEditing(note);
    setTitle(note.title);
    setContent(note.content);
    setCategory(note.category);
    setColor(note.color);
    setSheetOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    try {
      await onSaveNote({
        id: editing?.id,
        title,
        content,
        category,
        color,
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
            Our Notes
          </h1>
          <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE] mt-1">
            Shared sticky notes for thoughts, reminders, and sweet scraps.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="self-start sm:self-auto inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] text-white px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Add note
        </button>
      </div>

      {/* Search + Flex-wrap Filter Bar (zero horizontal scrolling) */}
      <div className="space-y-3">
        <div className="relative max-w-sm">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E7B81]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes…"
            className="w-full min-h-[42px] rounded-full bg-white dark:bg-[#211B1F] border border-[#E6DCD3] dark:border-[#3A2F36] pl-10 pr-4 text-sm text-[#2B2124] dark:text-[#F4EBE6] placeholder:text-[#9A898E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterCat('all')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              filterCat === 'all'
                ? 'bg-[#2B2124] text-white dark:bg-[#F4EBE6] dark:text-[#1F181B]'
                : 'bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] text-[#6C5B60] dark:text-[#C5B3B8] hover:text-[#2B2124] dark:hover:text-[#F4EBE6]'
            }`}
          >
            All ({notes.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterCat('favorites')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              filterCat === 'favorites'
                ? 'bg-[#2B2124] text-white dark:bg-[#F4EBE6] dark:text-[#1F181B]'
                : 'bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] text-[#6C5B60] dark:text-[#C5B3B8]'
            }`}
          >
            Favorites
          </button>
          {NOTE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilterCat(cat.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                filterCat === cat.id
                  ? 'bg-[#2B2124] text-white dark:bg-[#F4EBE6] dark:text-[#1F181B]'
                  : 'bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] text-[#6C5B60] dark:text-[#C5B3B8] hover:text-[#2B2124] dark:hover:text-[#F4EBE6]'
              }`}
            >
              <span className="sm:hidden">{cat.shortLabel}</span>
              <span className="hidden sm:inline">{cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Sticky Notes Grid */}
      {filteredNotes.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-12 text-center">
          <p className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mb-1">
            No notes here yet
          </p>
          <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE] mb-5">
            Pin a gentle thought, grocery reminder, or sweet little message.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] text-white px-5 py-2.5 text-sm font-medium transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create first note
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {filteredNotes.map((note) => {
            const colorDef = NOTE_COLORS.find((c) => c.id === note.color) || NOTE_COLORS[0];
            const catDef = NOTE_CATEGORIES.find((c) => c.id === note.category);
            const avatarSrc = note.createdByUid === myUid ? myPhoto : partnerPhoto;
            const confirming = confirmDeleteId === note.id;

            return (
              <article
                key={note.id}
                className={`rounded-3xl border p-5 flex flex-col gap-3 transition-transform hover:-translate-y-0.5 ${colorDef.cardClass}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11px] font-medium text-[#7A676D] dark:text-[#B5A5AA]">
                    {note.isPinned ? 'Pinned · ' : ''}
                    {catDef?.label || note.category}
                  </p>
                  <div className="flex items-center gap-0.5 -mr-1.5 -mt-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleFlag(note, 'isPinned')}
                      className={`min-h-[34px] min-w-[34px] rounded-full flex items-center justify-center transition-colors ${
                        note.isPinned
                          ? 'text-[#B5546A] dark:text-[#E38A9E]'
                          : 'text-[#8C797F] hover:text-[#2B2124] dark:text-[#9D8D93] dark:hover:text-[#F4EBE6]'
                      }`}
                      aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
                    >
                      <Pin className={`h-3.5 w-3.5 ${note.isPinned ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFlag(note, 'isFavorite')}
                      className={`min-h-[34px] min-w-[34px] rounded-full flex items-center justify-center transition-colors ${
                        note.isFavorite
                          ? 'text-[#B8832E] dark:text-[#E5C175]'
                          : 'text-[#8C797F] hover:text-[#2B2124] dark:text-[#9D8D93] dark:hover:text-[#F4EBE6]'
                      }`}
                      aria-label={note.isFavorite ? 'Remove favorite' : 'Favorite note'}
                    >
                      <Star className={`h-3.5 w-3.5 ${note.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                <div>
                  {note.title && (
                    <h2 className="font-display text-lg text-[#2B2124] dark:text-[#F4EBE6] mb-1.5">
                      {note.title}
                    </h2>
                  )}
                  <p className="text-sm text-[#423438] dark:text-[#DED2D6] whitespace-pre-wrap leading-relaxed break-words">
                    {note.content}
                  </p>
                </div>

                <div className="pt-3 mt-1 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar
                      name={note.createdByName}
                      src={avatarSrc}
                      size="xs"
                      tone={note.createdByUid === myUid ? 'rose' : 'lavender'}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#3F3135] dark:text-[#E5D7DC] truncate">
                        {note.createdByName}
                      </p>
                      <p className="text-[11px] text-[#7D6C71] dark:text-[#A99A9F] truncate tabular-nums">
                        {formatShortDateTime(note.updatedAt || note.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {confirming ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteNote(note.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[34px] px-3 rounded-full bg-[#B53D4F] text-white text-xs font-medium"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[34px] px-2.5 rounded-full text-xs text-[#6C5B60] dark:text-[#C5B3B8]"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(note)}
                          className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-[#6C5B60] hover:bg-black/5 dark:text-[#B8A9AE] dark:hover:bg-white/10 transition-colors"
                          aria-label="Edit note"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(note.id)}
                          className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-[#6C5B60] hover:text-[#B53D4F] hover:bg-black/5 dark:text-[#B8A9AE] dark:hover:text-[#F1A3AF] dark:hover:bg-white/10 transition-colors"
                          aria-label="Delete note"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Note Sheet */}
      <ModalSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Edit note' : 'New sticky note'}
        subtitle="Visible to both of you right away"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
              Title (optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Weekend coffee plan"
              className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
              Message
            </label>
            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={3000}
              placeholder="Write something sweet or worth remembering…"
              className="w-full rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 py-3 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
              Category
            </label>
            <div className="flex flex-wrap gap-1.5">
              {NOTE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    category === cat.id
                      ? 'bg-[#B5546A] text-white'
                      : 'bg-[#F4EEE8] dark:bg-[#2E252B] text-[#524348] dark:text-[#D5C6CB]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
              Paper color
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {NOTE_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColor(c.id)}
                  aria-label={`Choose ${c.label} note color`}
                  style={{ backgroundColor: c.swatch }}
                  className={`h-9 w-9 rounded-full border-2 transition-transform ${
                    color === c.id
                      ? 'border-[#B5546A] scale-110'
                      : 'border-[#DDD2C9] hover:scale-105'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EFE6DF] dark:border-[#332930]">
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="min-h-[44px] px-5 rounded-full text-sm font-medium text-[#6C5B60] hover:bg-[#F4EEE8] dark:text-[#C5B3B8] dark:hover:bg-[#2E252B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !content.trim()}
              className="min-h-[44px] px-6 rounded-full bg-[#B5546A] hover:bg-[#9D4559] disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Pin note'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
