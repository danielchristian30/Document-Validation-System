import InputError from '@/Components/InputError';
import { Transition } from '@headlessui/react';
import { useForm } from '@inertiajs/react';
import { useRef } from 'react';

export default function UpdatePasswordForm({ className = '' }) {
    const passwordInput = useRef();
    const currentPasswordInput = useRef();

    const {
        data,
        setData,
        errors,
        put,
        reset,
        processing,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current.focus();
                }
            },
        });
    };

    return (
        <section className={className}>
            <header className="flex items-start gap-3 border-b border-[#E5E7EB] pb-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                </span>
                <div className="min-w-0">
                    <h2 className="font-montserrat text-base font-bold text-[#262626]">
                        Perbarui Kata Sandi
                    </h2>
                    <p className="mt-0.5 text-xs leading-5 text-[#7F8C8D]">
                        Pastikan akun Anda menggunakan kata sandi yang panjang dan acak agar tetap aman.
                    </p>
                </div>
            </header>

            <form onSubmit={updatePassword} className="mt-5 space-y-4">
                <div>
                    <label htmlFor="current_password" className="block text-xs font-semibold text-[#262626]">
                        Kata Sandi Saat Ini <span className="text-[#D92020]">*</span>
                    </label>

                    <input
                        id="current_password"
                        ref={currentPasswordInput}
                        value={data.current_password}
                        onChange={(e) => setData('current_password', e.target.value)}
                        type="password"
                        placeholder="Masukkan kata sandi saat ini"
                        className="mt-1.5 block w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                        autoComplete="current-password"
                    />

                    <InputError message={errors.current_password} className="mt-1.5 text-[11px] text-[#D92020]" />
                </div>

                <div>
                    <label htmlFor="password" className="block text-xs font-semibold text-[#262626]">
                        Kata Sandi Baru <span className="text-[#D92020]">*</span>
                    </label>

                    <input
                        id="password"
                        ref={passwordInput}
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        type="password"
                        placeholder="Masukkan kata sandi baru"
                        className="mt-1.5 block w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                        autoComplete="new-password"
                    />

                    <InputError message={errors.password} className="mt-1.5 text-[11px] text-[#D92020]" />
                </div>

                <div>
                    <label htmlFor="password_confirmation" className="block text-xs font-semibold text-[#262626]">
                        Konfirmasi Kata Sandi Baru <span className="text-[#D92020]">*</span>
                    </label>

                    <input
                        id="password_confirmation"
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        type="password"
                        placeholder="Ulangi kata sandi baru"
                        className="mt-1.5 block w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14]"
                        autoComplete="new-password"
                    />

                    <InputError message={errors.password_confirmation} className="mt-1.5 text-[11px] text-[#D92020]" />
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-[#E5E7EB] pt-4">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center justify-center rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {processing ? 'Menyimpan...' : 'Simpan Kata Sandi'}
                    </button>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out duration-200"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out duration-200"
                        leaveTo="opacity-0"
                    >
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EA] px-3 py-1 text-xs font-semibold text-[#1E8E3E]">
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                            Tersimpan
                        </span>
                    </Transition>
                </div>
            </form>
        </section>
    );
}