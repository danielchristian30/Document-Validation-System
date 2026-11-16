import React from 'react';

export function PageHeader({
    eyebrow = 'Ruang Kerja Superadmin',
    title,
    description,
    action,
}) {
    return (
        <div className="mb-6 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
                {eyebrow && (
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[.18em] text-[#8B0F14]">
                        {eyebrow}
                    </p>
                )}
                <h1 className="break-words font-montserrat text-2xl font-extrabold text-[#262626] sm:text-3xl">
                    {title}
                </h1>
                {description && (
                    <p className="mt-2 max-w-3xl text-xs leading-5 text-[#7F8C8D] sm:text-sm sm:leading-6">
                        {description}
                    </p>
                )}
            </div>
            {action && (
                <div className="w-full shrink-0 sm:w-auto">
                    {action}
                </div>
            )}
        </div>
    );
}

export function PanelHeader({ title, subtitle, action }) {
    return (
        <div className="flex flex-col gap-2 border-b border-[#E5E7EB] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
                <h2 className="font-montserrat text-base font-bold text-[#262626]">
                    {title}
                </h2>
                {subtitle && (
                    <p className="mt-0.5 text-xs text-[#7F8C8D]">
                        {subtitle}
                    </p>
                )}
            </div>
            {action && (
                <div className="shrink-0">
                    {action}
                </div>
            )}
        </div>
    );
}

const tones = {
    maroon: {
        value: 'text-[#262626]',
        iconBg: 'bg-[#FCEBEC]',
        iconText: 'text-[#8B0F14]',
    },
    amber: {
        value: 'text-[#A66A00]',
        iconBg: 'bg-[#FFF4D6]',
        iconText: 'text-[#A66A00]',
    },
    green: {
        value: 'text-[#1E8E3E]',
        iconBg: 'bg-[#E6F4EA]',
        iconText: 'text-[#1E8E3E]',
    },
    red: {
        value: 'text-[#D92020]',
        iconBg: 'bg-[#FCEBEC]',
        iconText: 'text-[#D92020]',
    },
    neutral: {
        value: 'text-[#262626]',
        iconBg: 'bg-[#F3F4F6]',
        iconText: 'text-[#525252]',
    },
};

export function StatCard({ label, value, detail, icon, tone = 'maroon', children }) {
    const toneStyle = tones[tone] || tones.maroon;

    return (
        <div className="group relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md sm:p-6">
            <div>
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                            {label}
                        </p>
                        <h3 className={`mt-2 font-montserrat text-2xl font-extrabold sm:text-3xl ${toneStyle.value}`}>
                            {value}
                        </h3>
                    </div>
                    {icon && (
                        <div className={`shrink-0 rounded-xl p-2.5 transition-transform duration-200 group-hover:scale-110 sm:p-3 ${toneStyle.iconBg} ${toneStyle.iconText}`}>
                            {icon}
                        </div>
                    )}
                </div>
                {children}
            </div>

            {detail && (
                <div className="mt-3 border-t border-[#E5E7EB] pt-3 text-[11px] text-[#7F8C8D] sm:mt-4 sm:text-xs">
                    {detail}
                </div>
            )}
        </div>
    );
}

export function EmptyState({
    icon,
    title = 'Data tidak ditemukan',
    description = 'Coba ubah kata kunci atau filter yang digunakan.',
}) {
    return (
        <div className="px-4 py-12 text-center">
            {icon && (
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#FCEBEC] text-[#8B0F14]">
                    {icon}
                </div>
            )}
            <p className="mt-3 font-montserrat text-sm font-bold text-[#262626]">
                {title}
            </p>
            <p className="mt-1 text-xs text-[#7F8C8D]">
                {description}
            </p>
        </div>
    );
}