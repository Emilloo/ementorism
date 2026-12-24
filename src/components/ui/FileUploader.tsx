import React, { useRef, useState } from 'react';
import { Upload, FileText, Image as ImageIcon, Trash2, Download } from 'lucide-react';
import type { MaterialCategory, UploadedFileItem, UserRole } from '../../types/domain';
import { formatFileSize } from '../../utils/calculations';
import { SelectMenu } from './SelectMenu';

interface FileUploaderProps {
  files: UploadedFileItem[];
  onAddFiles: (newFiles: UploadedFileItem[]) => void;
  onRemoveFile?: (fileId: string) => void;
  defaultCategory?: MaterialCategory;
  allowCategorySelect?: boolean;
  uploadedBy: string;
  uploadedByRole: UserRole;
  label?: string;
}

export const CATEGORY_LABELS: Record<MaterialCategory, string> = {
  lesson_materials: 'Dərs materialları',
  notes: 'Qeydlər',
  homework: 'Ev tapşırıqları',
  additional_resources: 'Əlavə resurslar',
};

export function FileUploader({
  files,
  onAddFiles,
  onRemoveFile,
  defaultCategory = 'lesson_materials',
  allowCategorySelect = false,
  uploadedBy,
  uploadedByRole,
  label = 'Fayl əlavə et',
}: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<MaterialCategory>(defaultCategory);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setErrorMsg('');

    const items: UploadedFileItem[] = [];
    for (let i = 0; i < fileList.length; i += 1) {
      const file = fileList[i];
      if (file.size > 4 * 1024 * 1024) {
        setErrorMsg(`"${file.name}" 4 MB limitini aşır.`);
        continue;
      }

      let dataUrl: string | undefined;
      try {
        dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Fayl oxuna bilmədi'));
          reader.readAsDataURL(file);
        });
      } catch {
        dataUrl = undefined;
      }

      items.push({
        id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        category: selectedCategory,
        uploadedBy,
        uploadedByRole,
        uploadedAt: new Date().toISOString(),
        dataUrl,
      });
    }

    if (items.length > 0) {
      onAddFiles(items);
    }
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-[#0F172A] dark:text-slate-200">{label}</span>
        {allowCategorySelect && (
          <SelectMenu
            ariaLabel="Kateqoriya"
            value={selectedCategory}
            onChange={(val) => setSelectedCategory(val as MaterialCategory)}
            options={Object.entries(CATEGORY_LABELS).map(([key, text]) => ({
              value: key,
              label: text,
            }))}
          />
        )}
      </div>

      <div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.txt,.ppt,.pptx,.xlsx"
          onChange={handleFileChange}
          className="sr-only"
          id={`file-upload-${defaultCategory}`}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-dashed border-sky-300 bg-sky-50/70 px-4 py-3 text-sm font-semibold text-[#1E4B75] transition-colors hover:bg-sky-100/70 dark:border-sky-500/35 dark:bg-sky-950/30 dark:text-sky-300 dark:hover:bg-sky-950/50"
        >
          <Upload className="h-4 w-4 shrink-0" />
          <span>Fayl seç</span>
        </button>
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {errorMsg}
        </p>
      )}

      {files.length > 0 && (
        <ul className="divide-y divide-slate-200/70 rounded-lg border border-slate-200 bg-slate-50/80 dark:divide-white/10 dark:border-white/10 dark:bg-[#1E232E]">
          {files.map((item) => {
            const isImg = item.mimeType.startsWith('image/');
            return (
              <li key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white text-[#265C8F] dark:bg-[#141820] dark:text-sky-300">
                    {isImg ? <ImageIcon className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 dark:text-slate-100">{item.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {CATEGORY_LABELS[item.category]} · {formatFileSize(item.size)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {item.dataUrl && (
                    <a
                      href={item.dataUrl}
                      download={item.name}
                      aria-label={`${item.name} yüklə`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-white hover:text-[#265C8F] dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                  )}
                  {onRemoveFile && (
                    <button
                      type="button"
                      onClick={() => onRemoveFile(item.id)}
                      aria-label={`${item.name} sil`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
