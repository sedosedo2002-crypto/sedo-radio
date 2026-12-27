import { useState, type FC } from 'react';
import { Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            install();
          } else {
            setShowGuide(true);
          }
        }}
        className="btn-sculpted inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-amber-200 whitespace-nowrap"
      >
        <Smartphone className="h-4 w-4 text-emerald-300" />
        <span>تثبيت على الهاتف</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تثبيت sedo radio على الهاتف"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="brass-frame w-full max-w-md rounded-2xl p-[2px]">
            <div className="bakelite-panel rounded-[14px] p-5 text-right">
              <div className="flex items-center justify-between gap-3 border-b border-amber-200/15 pb-3">
                <h3 className="font-display text-xl font-bold text-[#f6e4bc]">
                  تثبيت sedo radio على هاتفك
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="إغلاق"
                  className="rounded-lg p-1 text-[#cbb68e] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#e6d6b9]">
                {isIOS ? (
                  <p>
                    1. اضغط على زر <strong>المشاركة (Share)</strong> أسفل متصفح Safari.
                    <br />
                    2. اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
                  </p>
                ) : (
                  <>
                    <p>
                      <strong className="text-emerald-300">تثبيت فوري على أندرويد (بدون ملف APK):</strong>
                      <br />
                      افتح رابط التطبيق المنشور في متصفح Chrome على هاتفك، ثم اضغط القائمة <strong>⋮</strong> واختر <strong>تثبيت التطبيق (Install app)</strong> ليظهر بأيقونته الخاصة على الشاشة الرئيسية.
                    </p>
                    <p className="border-t border-amber-200/10 pt-3 text-xs text-[#ccb792]">
                      <strong className="text-amber-300">لتحويله إلى ملف APK:</strong> بعد نشر التطبيق، انسخ رابطه المباشر والصقه في موقع <strong>pwabuilder.com</strong> واضغط Package for Stores لتنزيل ملف <strong>.apk</strong> جاهز للتثبيت على أندرويد.
                    </p>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="btn-brass-key mt-5 w-full rounded-xl py-2.5 text-sm font-bold"
              >
                حسناً
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
