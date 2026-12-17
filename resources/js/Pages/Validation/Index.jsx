import { Head, usePage } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useRef, useState } from 'react';
import Navbar from '@/Components/Navbar';
import Footer from '@/Components/Footer';
import FileDropzone from '@/Components/Validation/FileDropzone';
import ValidationResultCard from '@/Components/Validation/ValidationResultCard';
import CancelModal from '@/Components/Validation/CancelModal';
import ToastAlert from '@/Components/Validation/ToastAlert';

const EASE_OUT_CLASS = 'ease-[cubic-bezier(0.22,1,0.36,1)]';

function useInViewOnce(options = {}) {
    const { threshold = 0.08, rootMargin = '0px 0px -24px 0px' } = options;
    const ref = useRef(null);
    const [isInView, setIsInView] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (prefersReducedMotion || typeof window.IntersectionObserver === 'undefined') {
            setIsInView(true);
            return undefined;
        }

        const element = ref.current;
        if (!element) return undefined;

        const rect = element.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.98) {
            setIsInView(true);
            return undefined;
        }

        const observer = new window.IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsInView(true);
                    observer.unobserve(entry.target);
                }
            },
            { threshold, rootMargin }
        );

        observer.observe(element);

        return () => observer.disconnect();
    }, [threshold, rootMargin]);

    return [ref, isInView];
}

export default function ValidationIndex({ auth }) {
    const { props } = usePage();
    const [status, setStatus] = useState('idle'); // 'idle' | 'scanning' | 'done'
    const [selectedFile, setSelectedFile] = useState(null);
    const [validationResult, setValidationResult] = useState(null);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [toast, setToast] = useState(null);

    const [isEntered, setIsEntered] = useState(false);
    const [viewTransition, setViewTransition] = useState('initial'); // 'initial' | 'to-result' | 'to-dropzone'
    const [footerRef, footerInView] = useInViewOnce({ threshold: 0.02, rootMargin: '0px 0px -16px 0px' });

    const abortControllerRef = useRef(null);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            setIsEntered(true);
            return undefined;
        }

        let frameId1 = 0;
        let frameId2 = 0;

        frameId1 = window.requestAnimationFrame(() => {
            frameId2 = window.requestAnimationFrame(() => {
                setIsEntered(true);
            });
        });

        return () => {
            window.cancelAnimationFrame(frameId1);
            window.cancelAnimationFrame(frameId2);
        };
    }, []);

    useEffect(() => {
        if (props.flash?.error) {
            setToast({
                id: Date.now(),
                type: 'error',
                message: props.flash.error,
            });
        } else if (props.flash?.success) {
            setToast({
                id: Date.now(),
                type: 'success',
                message: props.flash.success,
            });
        }
    }, [props.flash?.error, props.flash?.success]);

    const handleValidationError = (errorMessage) => {
        setToast({
            id: Date.now(),
            type: 'error',
            message: errorMessage,
        });
    };

    const handleFileSelect = async (file) => {
        setSelectedFile(file);
        setValidationResult(null);
        setStatus('scanning');
        setToast({
            id: Date.now(),
            type: 'loading',
            message: `Memindai dan memverifikasi keaslian berkas ${file.name}...`,
        });

        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        const controller = new AbortController();
        abortControllerRef.current = controller;

        const formData = new FormData();
        formData.append('document', file);

        try {
            const response = await axios.post('/validasi', formData, {
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                signal: controller.signal,
            });

            const result = response.data?.result;
            setValidationResult(result);
            setViewTransition('to-result');
            setStatus('done');

            setToast({
                id: Date.now(),
                type: result?.status === 'valid' ? 'success' : 'error',
                message:
                    result?.status === 'valid'
                        ? 'Dokumen berhasil divalidasi dan terverifikasi asli.'
                        : result?.title || 'Keaslian dokumen tidak dapat diverifikasi.',
            });
        } catch (error) {
            if (axios.isCancel?.(error) || error?.code === 'ERR_CANCELED' || error?.name === 'AbortError') {
                return;
            }

            const statusCode = error?.response?.status;
            const data = error?.response?.data;
            const validationError =
                typeof data === 'object' && data !== null && data.errors
                    ? Object.values(data.errors).flat()[0]
                    : null;
            const serverMessage =
                typeof data === 'object' && data !== null && typeof data.message === 'string'
                    ? data.message
                    : null;

            const errorMsg =
                statusCode === 419
                    ? 'Token keamanan sesi kedaluwarsa (HTTP 419). Muat ulang halaman lalu coba kembali.'
                    : statusCode === 429
                      ? 'Terlalu banyak permintaan verifikasi (HTTP 429). Tunggu 1 menit lalu coba kembali.'
                      : validationError ||
                        serverMessage ||
                        (statusCode
                            ? `Permintaan verifikasi ditolak server (HTTP ${statusCode}).`
                            : `Gagal mengirim berkas: ${error?.message || 'Kesalahan tidak diketahui'}`);

            setStatus('idle');
            setSelectedFile(null);
            setToast({
                id: Date.now(),
                type: 'error',
                message: errorMsg,
            });
        }
    };

    const handleReset = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        if (status === 'done') {
            setViewTransition('to-dropzone');
        }
        setSelectedFile(null);
        setValidationResult(null);
        setStatus('idle');
        setToast((prev) => (prev?.type === 'loading' ? null : prev));
    };

    const handleConfirmCancel = () => {
        setShowCancelModal(false);
        handleReset();
        setToast({
            id: Date.now(),
            type: 'error',
            message: 'Proses validasi dokumen telah dibatalkan.',
        });
    };

    const hasComparison = status === 'done' && Boolean(validationResult?.comparison);
    const isResultView = status === 'done';

    const headerItemClass = `transform-gpu transition-[opacity,transform] duration-[580ms] ${EASE_OUT_CLASS} motion-reduce:transition-none motion-reduce:transform-none ${
        isEntered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
    }`;

    const contentAnimationClass =
        viewTransition === 'to-result'
            ? 'sivalden-val-enter'
            : viewTransition === 'to-dropzone'
              ? 'sivalden-val-reset'
              : isEntered
                ? 'sivalden-val-mount'
                : 'opacity-0 motion-reduce:opacity-100';

    return (
        <>
            <Head title="Validasi Dokumen" />

            <style>{`
                @media (prefers-reduced-motion: no-preference) {
                    html {
                        scroll-behavior: smooth;
                    }
                }
                @keyframes sivalden-val-mount {
                    from {
                        opacity: 0;
                        transform: translate3d(0, 16px, 0);
                    }
                    to {
                        opacity: 1;
                        transform: translate3d(0, 0, 0);
                    }
                }
                @keyframes sivalden-val-enter {
                    from {
                        opacity: 0;
                        transform: translate3d(0, 14px, 0) scale(0.988);
                    }
                    to {
                        opacity: 1;
                        transform: translate3d(0, 0, 0) scale(1);
                    }
                }
                @keyframes sivalden-val-reset {
                    from {
                        opacity: 0;
                        transform: translate3d(0, 10px, 0) scale(0.992);
                    }
                    to {
                        opacity: 1;
                        transform: translate3d(0, 0, 0) scale(1);
                    }
                }
                .sivalden-val-mount {
                    animation: sivalden-val-mount 560ms cubic-bezier(0.22, 1, 0.36, 1) 160ms backwards;
                }
                .sivalden-val-enter {
                    animation: sivalden-val-enter 460ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
                }
                .sivalden-val-reset {
                    animation: sivalden-val-reset 400ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
                }
                @media (prefers-reduced-motion: reduce) {
                    .sivalden-val-mount,
                    .sivalden-val-enter,
                    .sivalden-val-reset {
                        animation: none !important;
                    }
                }
            `}</style>

            <div className="min-h-screen overflow-x-clip bg-[#F5F5F5] font-dmsans text-[#262626] selection:bg-[#8B0F14] selection:text-white">
                <Navbar auth={auth} />

                <main
                    className={`mx-auto px-6 py-12 transition-[max-width] duration-[420ms] ${EASE_OUT_CLASS} motion-reduce:transition-none lg:px-8 ${
                        hasComparison ? 'max-w-[1600px]' : 'max-w-5xl'
                    }`}
                >
                    <div className="mb-8">
                        <div className="min-w-0">
                            <h1
                                style={{ transitionDelay: isEntered ? '0ms' : '0ms' }}
                                className={`mt-3 font-montserrat text-3xl font-extrabold text-[#262626] sm:text-4xl ${headerItemClass}`}
                            >
                                Validasi Dokumen Digital
                            </h1>
                            <p
                                style={{ transitionDelay: isEntered ? '90ms' : '0ms' }}
                                className={`mt-2 text-base text-[#7F8C8D] ${headerItemClass}`}
                            >
                                Unggah berkas PDF, Word (DOCX), Excel (XLSX), atau CSV resmi Pemerintah Kota Denpasar untuk memverifikasi keaslian Tanda Tangan Elektronik (TTE) dan keutuhan isi dokumen.
                            </p>
                        </div>
                        <ToastAlert toast={toast} onClose={() => setToast(null)} />
                    </div>

                    <div className="space-y-6">
                        <div
                            key={isResultView ? 'result-panel' : 'dropzone-panel'}
                            className={contentAnimationClass}
                        >
                            {!isResultView ? (
                                <FileDropzone
                                    selectedFile={selectedFile}
                                    status={status}
                                    onFileSelect={handleFileSelect}
                                    onError={handleValidationError}
                                    onCancel={() => setShowCancelModal(true)}
                                />
                            ) : (
                                <ValidationResultCard
                                    result={validationResult}
                                    onReset={handleReset}
                                />
                            )}
                        </div>
                    </div>
                </main>

                <div
                    ref={footerRef}
                    className={`transform-gpu transition-[opacity,transform] duration-[520ms] ${EASE_OUT_CLASS} motion-reduce:transition-none motion-reduce:transform-none ${
                        footerInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                    }`}
                >
                    <Footer />
                </div>

                <CancelModal
                    isOpen={showCancelModal}
                    onClose={() => setShowCancelModal(false)}
                    onConfirm={handleConfirmCancel}
                />
            </div>
        </>
    );
}