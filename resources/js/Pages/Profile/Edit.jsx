import { useEffect, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import SuperadminLayout from '@/Layouts/SuperadminLayout';
import AdminLayout from '@/Layouts/AdminLayout';
import EmployeeLayout from '@/Layouts/EmployeeLayout';
import { PageHeader as SuperadminPageHeader } from '@/Components/SuperadminUI';
import { PageHeader as AdminPageHeader } from '@/Components/AdminUI';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({ mustVerifyEmail, status }) {
    const { auth } = usePage().props;
    const role = auth?.user?.role;
    const isSuperAdmin = role === 'superadmin';
    const isAdmin = role === 'admin';

    const [isEntered, setIsEntered] = useState(false);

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

    const glideTransitionClass = `transform-gpu transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isEntered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
    }`;

    const roleLabel = isSuperAdmin
        ? 'Superadmin'
        : isAdmin
          ? 'Admin'
          : 'Pegawai';

    const HeaderComponent = isAdmin ? AdminPageHeader : SuperadminPageHeader;

    return (
        <>
            <Head title="Edit Profil" />

            <div className="w-full min-w-0">
                <div className={glideTransitionClass}>
                    <HeaderComponent
                        {...(!isSuperAdmin && !isAdmin ? { eyebrow: 'Ruang Kerja Pegawai' } : {})}
                        title="Edit Profil Pengguna"
                        description="Perbarui informasi personal, alamat email, dan keamanan kata sandi akun Anda."
                        action={
                            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#8B0F14]/15 bg-[#FCEBEC] px-3.5 py-1.5 text-xs font-semibold text-[#8B0F14]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#8B0F14]" />
                                Role: {roleLabel}
                            </span>
                        }
                    />
                </div>

                <div className={glideTransitionClass}>
                    <div className="mt-6 grid grid-cols-1 items-start gap-5 sm:gap-6 lg:grid-cols-2">
                        {/* Form Informasi Profil */}
                        <div className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
                            <UpdateProfileInformationForm
                                mustVerifyEmail={mustVerifyEmail}
                                status={status}
                                isSuperAdmin={isSuperAdmin}
                                className="w-full"
                            />
                        </div>

                        {/* Form Ubah Password */}
                        <div className="min-w-0 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6">
                            <UpdatePasswordForm className="w-full" />
                        </div>
                    </div>

                    {/* Form Hapus Akun (Hanya untuk Admin & Pegawai) */}
                    {!isSuperAdmin && (
                        <div className="mt-5 min-w-0 rounded-2xl border border-[#D92020]/25 bg-white p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:mt-6 sm:p-6">
                            <DeleteUserForm className="w-full" />
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

Edit.layout = (page) => {
    const role = page.props.auth?.user?.role;

    if (role === 'superadmin') {
        return <SuperadminLayout>{page}</SuperadminLayout>;
    }
    if (role === 'admin') {
        return <AdminLayout>{page}</AdminLayout>;
    }
    return <EmployeeLayout>{page}</EmployeeLayout>;
};