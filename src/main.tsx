import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Clean up any leftover dev service workers that could serve stale or broken responses in preview.
if (import.meta.env.DEV && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      for (const reg of registrations) {
        reg.unregister().catch(() => {});
      }
    })
    .catch(() => {});
  if (typeof caches !== 'undefined') {
    caches
      .keys()
      .then((keys) => {
        for (const key of keys) {
          caches.delete(key).catch(() => {});
        }
      })
      .catch(() => {});
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error handled gracefully by fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="flex min-h-screen flex-col items-center justify-center bg-[#120d0a] px-6 text-center text-[#f4eadb]"
        >
          <div className="max-w-md rounded-2xl border border-amber-300/25 bg-[#1d140e] p-6 shadow-2xl">
            <h1 className="font-display text-2xl font-bold text-[#f6e4bc]">sedo radio</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#e2d1b2]">
              حدث خطأ غير متوقع أثناء تحميل الصفحة. اضغط الزر بالأسفل لإعادة التحميل.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-brass-key mt-5 rounded-xl px-6 py-2.5 text-sm font-bold"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
