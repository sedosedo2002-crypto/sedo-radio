import { useEffect, useState, type FC } from 'react';
import { formatBytes, formatDuration } from '../services/recordingsStore';
import type { RecordingItem } from '../types/radio';
import { Download3DIcon, Tape3DIcon, Trash3DIcon } from './SculptedIcons';

interface RecordingsPanelProps {
  recordings: RecordingItem[];
  onDelete: (id: string) => void;
}

const RecordingRow: FC<{ item: RecordingItem; onDelete: (id: string) => void }> = ({
  item,
  onDelete,
}) => {
  const [objectUrl, setObjectUrl] = useState<string>('');

  useEffect(() => {
    const url = URL.createObjectURL(item.blob);
    setObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [item.blob]);

  const formattedDate = new Intl.DateTimeFormat('ar-EG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(item.createdAt));

  const safeFileName = `${item.stationName.replace(/[^\p{L}\p{N}\s_-]/gu, '').trim() || 'recording'}-${item.id}.${item.extension}`;

  return (
    <div className="rounded-xl border border-amber-200/15 bg-[#1b140e]/90 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold leading-snug break-words text-[#f5e7cb]">{item.stationName}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[#b59f7c]">
            {item.stationCountry && <span>{item.stationCountry}</span>}
            {item.frequency && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-amber-300/90">{item.frequency}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{formatDuration(item.durationSec)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{formatBytes(item.sizeBytes)}</span>
            <span aria-hidden="true">·</span>
            <span>{formattedDate}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {objectUrl && (
            <a
              href={objectUrl}
              download={safeFileName}
              className="btn-sculpted flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-emerald-200 whitespace-nowrap"
              title="تحميل التسجيل"
            >
              <Download3DIcon className="h-5 w-5" />
              <span>تحميل</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            className="btn-sculpted flex h-10 w-10 items-center justify-center rounded-lg"
            title="حذف التسجيل"
            aria-label="حذف التسجيل"
          >
            <Trash3DIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {objectUrl && (
        <audio
          controls
          src={objectUrl}
          className="mt-3 h-9 w-full accent-amber-500"
          preload="metadata"
        />
      )}
    </div>
  );
};

export const RecordingsPanel: FC<RecordingsPanelProps> = ({ recordings, onDelete }) => {
  return (
    <div className="brass-frame rounded-[20px] p-[2px]">
      <div className="bakelite-panel rounded-[18px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-amber-200/12 pb-4">
          <div className="flex items-center gap-3">
            <Tape3DIcon className="h-9 w-9 shrink-0" />
            <div>
              <h3 className="font-display text-2xl font-bold text-[#f6e7c8]">
                مكتبة التسجيلات الصوتية
              </h3>
              <p className="text-xs text-[#bfa984]">
                تُحفظ تسجيلاتك محلياً في متصفحك مع إمكانية الاستماع والتحميل في أي وقت.
              </p>
            </div>
          </div>

          <span className="font-mono-num text-xs text-[#cbb692]">
            {recordings.length} تسجيل
          </span>
        </div>

        <div className="mt-5">
          {recordings.length === 0 ? (
            <div className="rounded-2xl border border-amber-200/12 bg-black/30 px-6 py-12 text-center">
              <div className="mx-auto mb-3 flex justify-center">
                <Tape3DIcon className="h-12 w-12 opacity-60" />
              </div>
              <p className="text-sm font-semibold text-[#e6d5b8]">لا توجد تسجيلات محفوظة بعد.</p>
              <p className="mt-1 text-xs text-[#a18b6a]">
                شغّل أي محطة ثم اضغط زر «تسجيل» الأحمر المجسم في واجهة الراديو لحفظ البث المباشر.
              </p>
            </div>
          ) : (
            <div className="max-h-[320px] space-y-2.5 overflow-y-auto rounded-xl border border-amber-200/15 bg-black/35 p-2.5 shadow-inner">
              {recordings.map((item) => (
                <RecordingRow key={item.id} item={item} onDelete={onDelete} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
