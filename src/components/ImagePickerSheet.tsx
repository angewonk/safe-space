import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload, Link as LinkIcon, RotateCcw } from 'lucide-react';
import { ModalSheet } from './ModalSheet';
import { MEMORY_PRESETS, compressImageToDataUrl } from '../lib/media';
import type { CustomImageSource } from '../types';

interface ImagePickerSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  aspectClass?: string;
  maxDim?: number;
  allowPresets?: boolean;
  currentSrc?: string;
  hasCustomValue?: boolean;
  onSave: (source: CustomImageSource, url: string) => Promise<void>;
  onReset?: () => Promise<void>;
}

export function ImagePickerSheet({
  open,
  onClose,
  title,
  subtitle,
  aspectClass = 'aspect-[16/9]',
  maxDim = 720,
  allowPresets = true,
  currentSrc,
  hasCustomValue = false,
  onSave,
  onReset,
}: ImagePickerSheetProps) {
  const [mode, setMode] = useState<'upload' | 'preset' | 'url'>('upload');
  const [imageUrl, setImageUrl] = useState('');
  const [presetId, setPresetId] = useState<
    Extract<CustomImageSource, 'morning_preset' | 'cafe_preset' | 'picnic_preset'>
  >('morning_preset');
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const fileInputId = useId();

  useEffect(() => {
    if (!open) return;
    setMode('upload');
    setImageUrl('');
    setError(null);
  }, [open]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, maxDim);
      setImageUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not prepare that photo.');
    } finally {
      setProcessing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const canSave =
    mode === 'preset' ? true : Boolean(imageUrl.trim());

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      if (mode === 'preset') {
        await onSave(presetId, '');
      } else {
        await onSave(mode, imageUrl.trim());
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save image.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!onReset) return;
    setSaving(true);
    try {
      await onReset();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet open={open} onClose={onClose} title={title} subtitle={subtitle}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('upload');
              setError(null);
            }}
            className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium transition-colors ${
              mode === 'upload'
                ? 'bg-[#B5546A] text-white'
                : 'bg-[#F4EEE8] dark:bg-[#2E252B] text-[#524348] dark:text-[#D5C6CB]'
            }`}
          >
            Upload photo
          </button>
          {allowPresets && (
            <button
              type="button"
              onClick={() => {
                setMode('preset');
                setError(null);
              }}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium transition-colors ${
                mode === 'preset'
                  ? 'bg-[#B5546A] text-white'
                  : 'bg-[#F4EEE8] dark:bg-[#2E252B] text-[#524348] dark:text-[#D5C6CB]'
              }`}
            >
              Cozy presets
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMode('url');
              setError(null);
            }}
            className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium transition-colors ${
              mode === 'url'
                ? 'bg-[#B5546A] text-white'
                : 'bg-[#F4EEE8] dark:bg-[#2E252B] text-[#524348] dark:text-[#D5C6CB]'
            }`}
          >
            Image link
          </button>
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
                Automatically resized for fast sync
              </span>
            </label>
            {(imageUrl || currentSrc) && (
              <div
                className={`mt-3 rounded-2xl overflow-hidden bg-[#EDE4DC] dark:bg-[#2C2429] ${aspectClass} max-h-56 mx-auto`}
              >
                <img
                  src={imageUrl || currentSrc}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
        )}

        {mode === 'preset' && allowPresets && (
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
                  className="w-full aspect-[4/3] object-cover"
                />
                <span className="block px-2 py-1.5 text-[11px] font-medium bg-white dark:bg-[#2A2227] text-[#2B2124] dark:text-[#F4EBE6] truncate">
                  {p.label}
                </span>
              </button>
            ))}
          </div>
        )}

        {mode === 'url' && (
          <div className="space-y-3">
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
            {imageUrl.trim() && (
              <div
                className={`rounded-2xl overflow-hidden bg-[#EDE4DC] dark:bg-[#2C2429] ${aspectClass} max-h-56 mx-auto`}
              >
                <img
                  src={imageUrl.trim()}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
        )}

        {error && (
          <p className="text-xs text-[#A33648] dark:text-[#F3A5B2]">{error}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFE6DF] dark:border-[#332930]">
          <div>
            {hasCustomValue && onReset && (
              <button
                type="button"
                disabled={saving}
                onClick={handleReset}
                className="inline-flex min-h-[42px] items-center gap-1.5 px-3.5 rounded-full text-xs font-medium text-[#6C5B60] hover:bg-[#F4EEE8] dark:text-[#C5B3B8] dark:hover:bg-[#2E252B]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Use default
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-full text-sm font-medium text-[#6C5B60] dark:text-[#C5B3B8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || processing || !canSave}
              className="min-h-[42px] px-6 rounded-full bg-[#B5546A] hover:bg-[#9D4559] disabled:opacity-50 text-white text-sm font-medium"
            >
              {saving ? 'Saving…' : 'Save photo'}
            </button>
          </div>
        </div>
      </form>
    </ModalSheet>
  );
}
