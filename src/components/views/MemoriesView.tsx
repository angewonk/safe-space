import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Plus, Trash2, Upload, Link as LinkIcon, Pencil } from 'lucide-react';
import { ModalSheet } from '../ModalSheet';
import {
  MEMORY_PRESETS,
  compressImageToDataUrl,
  resolveMemoryImage,
} from '../../lib/media';
import { formatFriendlyDate, getTodayKey } from '../../lib/dateUtils';
import type { MemoryImageSource, MemoryItem } from '../../types';

interface MemoriesViewProps {
  memories: MemoryItem[];
  onAddMemory: (input: {
    title: string;
    caption: string;
    date: string;
    imageUrl: string;
    imageSource: MemoryImageSource;
  }) => Promise<void>;
  onUpdateMemory: (input: {
    id: string;
    title: string;
    caption: string;
    date: string;
    imageUrl: string;
    imageSource: MemoryImageSource;
  }) => Promise<void>;
  onDeleteMemory: (memoryId: string) => Promise<void>;
}

export function MemoriesView({
  memories,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
}: MemoriesViewProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState<MemoryItem | null>(null);
  const [activeMemory, setActiveMemory] = useState<MemoryItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [date, setDate] = useState(getTodayKey());
  const [mode, setMode] = useState<'upload' | 'preset' | 'url'>('upload');
  const [imageUrl, setImageUrl] = useState('');
  const [presetId, setPresetId] = useState<
    Extract<MemoryImageSource, 'cafe_preset' | 'picnic_preset' | 'morning_preset'>
  >('cafe_preset');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const fileInputId = useId();

  const openNew = () => {
    setEditingMemory(null);
    setTitle('');
    setCaption('');
    setDate(getTodayKey());
    setMode('upload');
    setImageUrl('');
    setPresetId('cafe_preset');
    setUploadError(null);
    setSheetOpen(true);
  };

  const openEdit = (mem: MemoryItem) => {
    setActiveMemory(null);
    setConfirmDeleteId(null);
    setEditingMemory(mem);
    setTitle(mem.title);
    setCaption(mem.caption);
    setDate(mem.date || getTodayKey());
    if (
      mem.imageSource === 'cafe_preset' ||
      mem.imageSource === 'picnic_preset' ||
      mem.imageSource === 'morning_preset'
    ) {
      setMode('preset');
      setPresetId(mem.imageSource);
      setImageUrl('');
    } else if (mem.imageSource === 'url') {
      setMode('url');
      setImageUrl(mem.imageUrl);
    } else {
      setMode('upload');
      setImageUrl(mem.imageUrl);
    }
    setUploadError(null);
    setSheetOpen(true);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setProcessing(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not process that photo.');
    } finally {
      setProcessing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const source: MemoryImageSource = mode === 'preset' ? presetId : mode;
      const finalUrl = mode === 'preset' ? '' : imageUrl.trim();
      if (editingMemory) {
        await onUpdateMemory({
          id: editingMemory.id,
          title,
          caption,
          date,
          imageUrl: finalUrl,
          imageSource: source,
        });
      } else {
        await onAddMemory({
          title,
          caption,
          date,
          imageUrl: finalUrl,
          imageSource: source,
        });
      }
      setEditingMemory(null);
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
            Memory Wall
          </h1>
          <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE] mt-1">
            Snapshots, dates, and captions from our favorite days.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="self-start sm:self-auto inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] text-white px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Add memory
        </button>
      </div>

      {memories.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-12 text-center">
          <Camera className="h-6 w-6 mx-auto text-[#B5A3A8] mb-2" />
          <p className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mb-1">
            Your scrapbook starts here
          </p>
          <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE] mb-5">
            Upload a photo from your phone or save a cozy snapshot moment together.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] text-white px-5 py-2.5 text-sm font-medium"
          >
            <Plus className="h-4 w-4" />
            Save first memory
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {memories.map((mem) => {
            const resolvedSrc = resolveMemoryImage(mem.imageSource, mem.imageUrl);
            return (
              <button
                key={mem.id}
                type="button"
                onClick={() => {
                  setActiveMemory(mem);
                  setConfirmDeleteId(null);
                }}
                className="text-left group rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] overflow-hidden shadow-xs hover:shadow-md transition-all"
              >
                <div className="aspect-[4/3] w-full bg-[#EFE6DF] dark:bg-[#2C2429] overflow-hidden relative">
                  {resolvedSrc ? (
                    <img
                      src={resolvedSrc}
                      alt={mem.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[#9A858C] gap-1.5">
                      <Camera className="h-6 w-6" />
                      <span className="text-xs">{mem.title}</span>
                    </div>
                  )}
                </div>
                <div className="p-4 sm:p-5">
                  <p className="text-[11px] text-[#7D6C71] dark:text-[#A99A9F] tabular-nums">
                    {mem.date ? formatFriendlyDate(mem.date) : 'Special day'} · {mem.createdByName}
                  </p>
                  <h2 className="font-display text-lg text-[#2B2124] dark:text-[#F4EBE6] mt-0.5 truncate">
                    {mem.title}
                  </h2>
                  {mem.caption && (
                    <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mt-1 line-clamp-2 leading-relaxed">
                      {mem.caption}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Add / Edit Memory Sheet */}
      <ModalSheet
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setEditingMemory(null);
        }}
        title={editingMemory ? 'Edit memory' : 'Add a memory'}
        subtitle="Photos are compressed neatly for fast sync on mobile and desktop"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'upload', label: 'Upload photo' },
                { id: 'preset', label: 'Cozy mood cover' },
                { id: 'url', label: 'Image link' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMode(opt.id);
                  setUploadError(null);
                }}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium ${
                  mode === opt.id
                    ? 'bg-[#B5546A] text-white'
                    : 'bg-[#F4EEE8] dark:bg-[#2E252B] text-[#524348] dark:text-[#D5C6CB]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {mode === 'upload' && (
            <div>
              <input
                id={fileInputId}
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
              <label
                htmlFor={fileInputId}
                className="w-full cursor-pointer rounded-2xl border-2 border-dashed border-[#DFD2C8] dark:border-[#493B43] bg-[#FAF7F4] dark:bg-[#191418] p-6 flex flex-col items-center justify-center gap-2 text-center hover:border-[#B5546A] active:scale-[0.99] transition-all"
              >
                <Upload className="h-5 w-5 text-[#B5546A] dark:text-[#E38A9E]" />
                <span className="text-sm font-medium text-[#2B2124] dark:text-[#F4EBE6]">
                  {processing ? 'Preparing photo…' : 'Choose a photo from your device'}
                </span>
                <span className="text-xs text-[#7D6C71] dark:text-[#A99A9F]">
                  JPG, PNG, or WebP
                </span>
              </label>
              {uploadError && (
                <p className="text-xs text-[#A33648] dark:text-[#F3A5B2] mt-2">{uploadError}</p>
              )}
              {imageUrl && (
                <div className="mt-3 rounded-2xl overflow-hidden aspect-[4/3] bg-[#EDE4DC]">
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          )}

          {mode === 'preset' && (
            <div className="grid grid-cols-3 gap-2.5">
              {MEMORY_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPresetId(p.id)}
                  className={`rounded-2xl overflow-hidden border-2 text-left transition-all ${
                    presetId === p.id
                      ? 'border-[#B5546A] scale-[1.02]'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={p.src}
                    alt={p.label}
                    className="w-full aspect-square object-cover"
                  />
                  <span className="block px-2 py-1.5 text-[11px] font-medium bg-white dark:bg-[#2A2227] text-[#2B2124] dark:text-[#F4EBE6] truncate">
                    {p.label}
                  </span>
                </button>
              ))}
            </div>
          )}

          {mode === 'url' && (
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Photo URL
              </label>
              <div className="relative">
                <LinkIcon className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E7B81]" />
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://…"
                  className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] pl-10 pr-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                placeholder="Sunday café afternoon"
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-3 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
              Caption
            </label>
            <textarea
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={600}
              placeholder="Write down the tiny detail you never want to forget…"
              className="w-full rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 py-2.5 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EFE6DF] dark:border-[#332930]">
            <button
              type="button"
              onClick={() => {
                setSheetOpen(false);
                setEditingMemory(null);
              }}
              className="min-h-[44px] px-5 rounded-full text-sm font-medium text-[#6C5B60] dark:text-[#C5B3B8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || processing || !title.trim()}
              className="min-h-[44px] px-6 rounded-full bg-[#B5546A] hover:bg-[#9D4559] disabled:opacity-50 text-white text-sm font-medium"
            >
              {saving ? 'Saving…' : editingMemory ? 'Save changes' : 'Save memory'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Memory Reader / Lightbox Sheet */}
      <ModalSheet
        open={Boolean(activeMemory)}
        onClose={() => setActiveMemory(null)}
        title={activeMemory?.title || 'Memory'}
        subtitle={
          activeMemory
            ? `${activeMemory.date ? formatFriendlyDate(activeMemory.date) : 'Special day'} · Added by ${activeMemory.createdByName}`
            : undefined
        }
        maxWidthClass="sm:max-w-xl"
      >
        {activeMemory && (
          <div className="space-y-4">
            {resolveMemoryImage(activeMemory.imageSource, activeMemory.imageUrl) && (
              <div className="rounded-2xl overflow-hidden bg-[#EDE4DC] dark:bg-[#2C2429]">
                <img
                  src={resolveMemoryImage(activeMemory.imageSource, activeMemory.imageUrl)}
                  alt={activeMemory.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[52vh] object-contain"
                />
              </div>
            )}
            {activeMemory.caption && (
              <p className="text-sm sm:text-[15px] text-[#3B2E32] dark:text-[#EAE0E3] leading-relaxed whitespace-pre-wrap">
                {activeMemory.caption}
              </p>
            )}
            <div className="pt-3 border-t border-[#EFE6DF] dark:border-[#332930] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => openEdit(activeMemory)}
                className="inline-flex min-h-[40px] items-center gap-1.5 px-4 rounded-full text-xs font-medium bg-[#F4EEE8] hover:bg-[#ECE2D9] dark:bg-[#2E252B] dark:hover:bg-[#3A2F36] text-[#2B2124] dark:text-[#F4EBE6]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit memory
              </button>

              {confirmDeleteId === activeMemory.id ? (
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteMemory(activeMemory.id);
                      setActiveMemory(null);
                      setConfirmDeleteId(null);
                    }}
                    className="min-h-[40px] px-4 rounded-full bg-[#B53D4F] text-white text-xs font-medium"
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="min-h-[40px] px-3 text-xs text-[#6C5B60] dark:text-[#C5B3B8]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(activeMemory.id)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 px-4 rounded-full text-xs font-medium text-[#A33648] dark:text-[#F3A5B2] hover:bg-[#FFF0F2] dark:hover:bg-[#3A2228] ml-auto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete memory
                </button>
              )}
            </div>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
