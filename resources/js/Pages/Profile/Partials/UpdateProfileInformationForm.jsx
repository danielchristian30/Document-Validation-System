import InputError from '@/Components/InputError';
import { Transition } from '@headlessui/react';
import { Link, useForm, usePage } from '@inertiajs/react';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    isSuperAdmin = false,
    className = '',
}) {
    const user = usePage().props.auth.user;

    const { data, setData, patch, errors, processing, recentlySuccessful } = useForm({
        username: user.username,
        name: user.name,
        email: user.email,
    });

    const submit = (e) => {
        e.preventDefault();
        if (isSuperAdmin) return;
        patch(route('profile.update'));
    };

    return (
        <section className={className}>
            <header className="flex flex-col gap-3 border-b border-[#E5E7EB] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                    </span>
                    <div className="min-w-0">
                        <h2 className="font-montserrat text-base font-bold text-[#262626]">
                            Informasi Profil
                        </h2>
                        <p className="mt-0.5 text-xs leading-5 text-[#7F8C8D]">
                            {isSuperAdmin
                                ? 'Informasi nama dan email Superadmin dikunci oleh sistem dan tidak dapat diubah.'
                                : 'Perbarui informasi profil dan alamat email akun Anda.'}
                        </p>
                    </div>
                </div>

                {isSuperAdmin && (
                    <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-[#F5F5F5] px-3 py-1 text-[10px] font-semibold text-[#525252]">
                        <svg className="h-3.5 w-3.5 text-[#8B0F14]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </span>
                )}
            </header>

            <form onSubmit={submit} className="mt-5 space-y-4">
                <div>
                    <label htmlFor="name" className="block text-xs font-semibold text-[#262626]">
                        Username <span className="text-[#D92020]">*</span>
                    </label>
                    <input
                        id="name"
                        type="text"
                        className="mt-1.5 block w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14] disabled:cursor-not-allowed disabled:bg-[#F5F5F5] disabled:text-[#7F8C8D]"
                        value={data.username}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        autoFocus={!isSuperAdmin}
                        autoComplete="name"
                        disabled={isSuperAdmin}
                    />
                    <InputError className="mt-1.5 text-[11px] text-[#D92020]" message={errors.name} />
                </div>
                <div>
                    <label htmlFor="name" className="block text-xs font-semibold text-[#262626]">
                        Nama Lengkap <span className="text-[#D92020]">*</span>
                    </label>
                    <input
                        id="name"
                        type="text"
                        className="mt-1.5 block w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14] disabled:cursor-not-allowed disabled:bg-[#F5F5F5] disabled:text-[#7F8C8D]"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        autoFocus={!isSuperAdmin}
                        autoComplete="name"
                        disabled={isSuperAdmin}
                    />
                    <InputError className="mt-1.5 text-[11px] text-[#D92020]" message={errors.name} />
                </div>

                <div>
                    <label htmlFor="email" className="block text-xs font-semibold text-[#262626]">
                        Alamat Email <span className="text-[#D92020]">*</span>
                    </label>
                    <input
                        id="email"
                        type="email"
                        className="mt-1.5 block w-full rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs text-[#262626] placeholder-[#9CA3AF] transition focus:border-[#8B0F14] focus:outline-none focus:ring-1 focus:ring-[#8B0F14] disabled:cursor-not-allowed disabled:bg-[#F5F5F5] disabled:text-[#7F8C8D]"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                        autoComplete="username"
                    />
                    <InputError className="mt-1.5 text-[11px] text-[#D92020]" message={errors.email} />
                </div>

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div className="rounded-xl border border-[#A66A00]/20 bg-[#FFF4D6]/60 p-3.5 text-xs text-[#262626]">
                        <p className="leading-5">
                            Alamat email Anda belum diverifikasi.{' '}
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="font-semibold text-[#8B0F14] underline transition hover:text-[#6B0A0F] focus:outline-none"
                            >
                                Klik di sini untuk mengirim ulang email verifikasi.
                            </Link>
                        </p>

                        {status === 'verification-link-sent' && (
                            <div className="mt-2 font-semibold text-[#1E8E3E]">
                                Tautan verifikasi baru telah dikirimkan ke alamat email Anda.
                            </div>
                        )}
                    </div>
                )}

                {/* Tombol Simpan Hanya Ditampilkan Jika Bukan Superadmin */}
                {!isSuperAdmin && (
                    <div className="flex flex-wrap items-center gap-3 border-t border-[#E5E7EB] pt-4">
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center justify-center rounded-lg bg-[#8B0F14] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6B0A0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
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
                )}
            </form>
        </section>
    );
}