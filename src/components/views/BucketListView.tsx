import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Check, Trash2, Compass } from 'lucide-react';
import { ModalSheet } from '../ModalSheet';
import { BUCKET_CATEGORIES, type BucketCategory, type BucketItem } from '../../types';

interface BucketListViewProps {
  items: BucketItem[];
  onSaveItem: (input: {
    id?: string;
    title: string;
    description: string;
    category: BucketCategory;
    targetSeason: string;
  }) => Promise<void>;
  onToggleItem: (item: BucketItem) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
}

export function BucketListView({
  items,
  onSaveItem,
  onToggleItem,
  onDeleteItem,
}: BucketListViewProps) {
  const [filterCat, setFilterCat] = useState<BucketCategory | 'all' | 'done'>('all');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<BucketCategory>('date');
  const [targetSeason, setTargetSeason] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const completedCount = useMemo(() => items.filter((i) => i.completed).length, [items]);
  const progressPct = items.length === 0 ? 0 : Math.round((completedCount / items.length) * 100);

  const filtered = useMemo(() => {
    return items
      .filter((item) => {
        if (filterCat === 'done') return item.completed;
        if (filterCat !== 'all') return item.category === filterCat;
        return true;
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [items, filterCat]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSaveItem({ title, description, category, targetSeason });
      setSheetOpen(false);
      setTitle('');
      setDescription('');
      setTargetSeason('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-soft">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl text-[#2B2124] dark:text-[#F4EBE6] whitespace-nowrap truncate">
            Our Bucket List
          </h1>
          <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE] mt-1">
            Places to see, cozy nights to plan, and milestones to check off together.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="self-start sm:self-auto inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] text-white px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Add dream
        </button>
      </div>

      {/* Progress summary */}
      <div className="rounded-3xl bg-[#EDF4EE] dark:bg-[#1E2822] border border-[#D4E2D6] dark:border-[#304237] p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-3 mb-2">
          <p className="font-display text-lg text-[#243829] dark:text-[#DCECE0]">
            {completedCount} of {items.length} dreams lived together
          </p>
          <span className="text-sm font-medium text-[#3F6347] dark:text-[#A4CEAD] tabular-nums">
            {progressPct}%
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-white/80 dark:bg-[#2B3B31] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#5C8765] dark:bg-[#84B58E] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Flex-wrap filter chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setFilterCat('all')}
          className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium ${
            filterCat === 'all'
              ? 'bg-[#2B2124] text-white dark:bg-[#F4EBE6] dark:text-[#1F181B]'
              : 'bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] text-[#6C5B60] dark:text-[#C5B3B8]'
          }`}
        >
          All
        </button>
        {BUCKET_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setFilterCat(c.id)}
            className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium ${
              filterCat === c.id
                ? 'bg-[#2B2124] text-white dark:bg-[#F4EBE6] dark:text-[#1F181B]'
                : 'bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] text-[#6C5B60] dark:text-[#C5B3B8]'
            }`}
          >
            {c.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFilterCat('done')}
          className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium ${
            filterCat === 'done'
              ? 'bg-[#2B2124] text-white dark:bg-[#F4EBE6] dark:text-[#1F181B]'
              : 'bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] text-[#6C5B60] dark:text-[#C5B3B8]'
          }`}
        >
          Completed
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-12 text-center">
          <Compass className="h-6 w-6 mx-auto text-[#B5A3A8] mb-2" />
          <p className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mb-1">
            Nothing listed yet
          </p>
          <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE]">
            Drop your first weekend trip, restaurant, or tiny adventure here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((item) => {
            const catLabel = BUCKET_CATEGORIES.find((c) => c.id === item.category)?.label;
            const confirming = confirmDeleteId === item.id;
            return (
              <article
                key={item.id}
                className={`rounded-3xl border p-5 flex items-start gap-3.5 transition-colors ${
                  item.completed
                    ? 'bg-[#F3F8F4] border-[#D6E5D9] dark:bg-[#1E2721] dark:border-[#314036]'
                    : 'bg-white border-[#E9DFD7] dark:bg-[#211B1F] dark:border-[#3A2F36]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleItem(item)}
                  aria-label={item.completed ? 'Uncheck bucket item' : 'Mark bucket item completed'}
                  className={`mt-0.5 h-7 w-7 min-h-[28px] min-w-[28px] rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                    item.completed
                      ? 'bg-[#5C8765] border-[#5C8765] text-white'
                      : 'border-[#CBBBC0] dark:border-[#5D4E55] hover:border-[#5C8765]'
                  }`}
                >
                  {item.completed && <Check className="h-3.5 w-3.5" />}
                </button>
                <div className="min-w-0 flex-1">
                  <h2
                    className={`font-medium text-sm sm:text-base ${
                      item.completed
                        ? 'line-through text-[#6E8072] dark:text-[#9CB0A0]'
                        : 'text-[#2B2124] dark:text-[#F4EBE6]'
                    }`}
                  >
                    {item.title}
                  </h2>
                  {item.description && (
                    <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                  <p className="text-[11px] text-[#7D6C71] dark:text-[#A99A9F] mt-2">
                    {catLabel}
                    {item.targetSeason ? ` · ${item.targetSeason}` : ''}
                    {item.completed && item.completedByName
                      ? ` · Checked off by ${item.completedByName}`
                      : ` · Added by ${item.createdByName}`}
                  </p>
                </div>
                {confirming ? (
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteItem(item.id);
                        setConfirmDeleteId(null);
                      }}
                      className="min-h-[30px] px-2.5 rounded-full bg-[#B53D4F] text-white text-[11px] font-medium"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-[11px] text-[#6C5B60] dark:text-[#B8A9AE]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-[#9A888E] hover:text-[#B53D4F]"
                    aria-label="Delete bucket item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      <ModalSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Add a bucket list dream"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
              Dream or activity
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={140}
              placeholder="Watch the sunrise by the beach"
              className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
              Notes (optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={600}
              placeholder="Bring warm blankets and iced coffee…"
              className="w-full rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 py-2.5 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BucketCategory)}
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-3 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              >
                {BUCKET_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                When (optional)
              </label>
              <input
                type="text"
                value={targetSeason}
                onChange={(e) => setTargetSeason(e.target.value)}
                maxLength={40}
                placeholder="Summer 2027"
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              />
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
              {saving ? 'Adding…' : 'Add dream'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
