import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

function LoadingSpinner({ className = 'h-4 w-4 text-[#8B0F14]' }) {
    return (
        <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
    );
}

export default function ToastAlert({ toast, type = 'success', message = '', onClose }) {
    const [mounted, setMounted] = useState(false);

    const activeToast = toast ?? (message ? { id: 'default', type, message } : null);
    const normalizedType = activeToast?.type === 'danger' ? 'error' : activeToast?.type;

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!activeToast || normalizedType === 'loading') return undefined;
        const timer = window.setTimeout(() => {
            onClose?.();
        }, 4500);
        return () => window.clearTimeout(timer);
    }, [activeToast, normalizedType, onClose]);

    if (!mounted || !activeToast || typeof document === 'undefined') return null;

    return createPortal(
        <>
            <style>{`
                @keyframes sivalden-toast-progress {
                    from { width: 100%; }
                    to { width: 0%; }
                }
                @keyframes sivalden-toast-loading {
                    from { transform: translateX(-110%); }
                    to { transform: translateX(280%); }
                }
            `}</style>

            <div
                key={activeToast.id}
                role={normalizedType === 'error' ? 'alert' : 'status'}
                aria-live={normalizedType === 'error' ? 'assertive' : 'polite'}
                className={`fixed left-1/2 top-4 z-[10000] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 overflow-hidden rounded-lg border border-[#E5E7EB] border-l-4 bg-white shadow-md ${
                    normalizedType === 'error'
                        ? 'border-l-[#D92020]'
                        : normalizedType === 'loading'
                          ? 'border-l-[#8B0F14]'
                          : 'border-l-[#1E8E3E]'
                }`}
            >
                <div className="flex items-center gap-2.5 px-3.5 py-3">
                    <div
                        className={`shrink-0 ${
                            normalizedType === 'error'
                                ? 'text-[#D92020]'
                                : normalizedType === 'loading'
                                  ? 'text-[#8B0F14]'
                                  : 'text-[#1E8E3E]'
                        }`}
                    >
                        {normalizedType === 'loading' ? (
                            <LoadingSpinner className="h-4 w-4 text-[#8B0F14]" />
                        ) : normalizedType === 'error' ? (
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                        ) : (
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 13l4 4L19 7"
                                />
                            </svg>
                        )}
                    </div>

                    <div className="min-w-0 flex-1 text-sm leading-snug text-[#262626]">
                        <span className="font-semibold break-words text-[#525252]">{activeToast.message}</span>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup notifikasi"
                        className="shrink-0 rounded p-1 text-[#9CA3AF] transition hover:bg-[#F3F4F6] hover:text-[#262626]"
                    >
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                            />
                        </svg>
                    </button>
                </div>

                <div className="h-0.5 w-full overflow-hidden bg-[#F3F4F6]">
                    {normalizedType === 'loading' ? (
                        <div
                            className="h-full w-2/5 bg-[#8B0F14]"
                            style={{ animation: 'sivalden-toast-loading 1.2s ease-in-out infinite' }}
                        />
                    ) : (
                        <div
                            className={`h-full ${normalizedType === 'error' ? 'bg-[#D92020]' : 'bg-[#1E8E3E]'}`}
                            style={{ animation: 'sivalden-toast-progress 4500ms linear forwards' }}
                        />
                    )}
                </div>
            </div>
        </>,
        document.body
    );
}