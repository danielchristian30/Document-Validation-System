import { Head } from '@inertiajs/react';
import axios from 'axios';
import { useRef, useState } from 'react';
import Navbar from '@/Components/Navbar';
import Footer from '@/Components/Footer';
import FileDropzone from '@/Components/Validation/FileDropzone';
import ValidationResultCard from '@/Components/Validation/ValidationResultCard';
import CancelModal from '@/Components/Validation/CancelModal';
import ToastAlert from '@/Components/Validation/ToastAlert';

export default function ValidationIndex({ auth }) {
    const [status, setStatus] = useState('idle'); // 'idle' | 'scanning' | 'done'
    const [selectedFile, setSelectedFile] = useState(null);
    const [validationResult, setValidationResult] = useState(null);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [toast, setToast] = useState({ show: false, type: 'success', message: '' });

    const abortControllerRef = useRef(null);

    const handleFileSelect = async (file) => {
        setSelectedFile(file);
        setValidationResult(null);
        setStatus('scanning');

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
            setStatus('done');

            setToast({
                show: true,
                type: result?.status === 'valid' ? 'success' : 'danger',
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
                show: true,
                type: 'danger',
                message: errorMsg,
            });
        }
    };

    const handleReset = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        setSelectedFile(null);
        setValidationResult(null);
        setStatus('idle');
    };

    const handleConfirmCancel = () => {
        setShowCancelModal(false);
        handleReset();
        setToast({
            show: true,
            type: 'danger',
            message: 'Proses validasi dokumen telah dibatalkan.',
        });
    };

    return (
        <>
            <Head title="Validasi Dokumen" />

            <div className="min-h-screen bg-[#F5F5F5] font-dmsans text-[#262626] selection:bg-[#8B0F14] selection:text-white">
                <Navbar auth={auth} />

                {toast.show && (
                    <ToastAlert
                        type={toast.type}
                        message={toast.message}
                        onClose={() => setToast({ ...toast, show: false })}
                    />
                )}

                <main className="mx-auto max-w-5xl px-6 py-12 lg:px-8">
                    <div className="mb-8">
                        <h1 className="mt-3 font-montserrat text-3xl font-extrabold text-[#262626] sm:text-4xl">
                            Validasi Dokumen Digital
                        </h1>
                        <p className="mt-2 text-base text-[#7F8C8D]">
                            Unggah berkas PDF, Word (DOCX), Excel (XLSX), atau CSV resmi Pemerintah Kota Denpasar untuk memverifikasi keaslian Tanda Tangan Elektronik (TTE) dan keutuhan isi dokumen.
                        </p>
                    </div>

                    <div className="space-y-6">
                        {status === 'idle' || status === 'scanning' ? (
                            <FileDropzone
                                selectedFile={selectedFile}
                                status={status}
                                onFileSelect={handleFileSelect}
                                onCancel={() => setShowCancelModal(true)}
                            />
                        ) : (
                            <ValidationResultCard
                                result={validationResult}
                                onReset={handleReset}
                            />
                        )}
                    </div>
                </main>

                <Footer />

                <CancelModal
                    isOpen={showCancelModal}
                    onClose={() => setShowCancelModal(false)}
                    onConfirm={handleConfirmCancel}
                />
            </div>
        </>
    );
}