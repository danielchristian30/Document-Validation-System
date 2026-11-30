import React, { useEffect, useRef, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';

let lastSuperadminNavIndex = -1;

function Brand({ compact = false }) {
    return (
        <div className="group flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-white/10 transition-transform duration-200 group-hover:scale-105">
                <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            </div>
            <div className="min-w-0">
                <h2 className="truncate font-montserrat text-lg font-extrabold tracking-tight">SIVALDEN</h2>
                {!compact && <p className="text-[10px] text-white/70">Pemerintah Kota Denpasar</p>}
            </div>
        </div>
    );
}

function NavigationLinks({ url, onNavigate, isDrawer = false, drawerOpen = true }) {
    const items = [
        {
            label: 'Dashboard',
            href: route('dashboard'),
            active: url === '/dashboard' || url?.startsWith('/superadmin/dashboard'),
            icon: (active) => (
                <svg
                    className={`h-5 w-5 shrink-0 transition-transform duration-200 ${
                        active ? 'scale-105 text-white' : 'group-hover:scale-105'
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
            ),
        },
        {
            label: 'User Management',
            href: route('superadmin.users.index'),
            active: url?.startsWith('/superadmin/users'),
            icon: (active) => (
                <svg
                    className={`h-5 w-5 shrink-0 transition-transform duration-200 ${
                        active ? 'scale-105 text-white' : 'group-hover:scale-105'
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
            ),
        },
        {
            label: 'IP Blocklist',
            href: route('superadmin.ip-blocklist.index'),
            active: url?.startsWith('/superadmin/ip-blocklist'),
            icon: (active) => (
                <svg
                    className={`h-5 w-5 shrink-0 transition-transform duration-200 ${
                        active ? 'scale-105 text-white' : 'group-hover:scale-105'
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
            ),
        },
        {
            label: 'System Logs',
            href: route('superadmin.system-logs.index'),
            active: url?.startsWith('/superadmin/system-logs'),
            icon: (active) => (
                <svg
                    className={`h-5 w-5 shrink-0 transition-transform duration-200 ${
                        active ? 'scale-105 text-white' : 'group-hover:scale-105'
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 3h6v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V3zm0 9h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
            ),
        },
    ];

    const activeIndex = items.findIndex((item) => item.active);
    const linkRefs = useRef([]);
    const hasMountedRef = useRef(false);
    const [indicator, setIndicator] = useState({
        top: 0,
        height: 0,
        visible: false,
        animate: false,
    });

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        let frameId1 = 0;
        let frameId2 = 0;

        const updatePosition = (shouldAnimate) => {
            if (activeIndex < 0) {
                setIndicator((prev) => ({ ...prev, visible: false }));
                return;
            }

            const targetEl = linkRefs.current[activeIndex];
            if (!targetEl || targetEl.offsetHeight === 0) return;

            setIndicator({
                top: targetEl.offsetTop,
                height: targetEl.offsetHeight,
                visible: true,
                animate: shouldAnimate && !prefersReducedMotion,
            });
        };

        if (!hasMountedRef.current) {
            hasMountedRef.current = true;
            const prevIndex = lastSuperadminNavIndex;
            lastSuperadminNavIndex = activeIndex;

            if (
                !prefersReducedMotion &&
                prevIndex >= 0 &&
                prevIndex !== activeIndex &&
                linkRefs.current[prevIndex]?.offsetHeight > 0 &&
                linkRefs.current[activeIndex]?.offsetHeight > 0
            ) {
                const prevEl = linkRefs.current[prevIndex];
                setIndicator({
                    top: prevEl.offsetTop,
                    height: prevEl.offsetHeight,
                    visible: true,
                    animate: false,
                });

                frameId1 = window.requestAnimationFrame(() => {
                    frameId2 = window.requestAnimationFrame(() => {
                        updatePosition(true);
                    });
                });
            } else {
                updatePosition(false);
            }
        } else {
            lastSuperadminNavIndex = activeIndex;
            updatePosition(true);
        }

        const handleResize = () => updatePosition(false);
        window.addEventListener('resize', handleResize);

        return () => {
            window.cancelAnimationFrame(frameId1);
            window.cancelAnimationFrame(frameId2);
            window.removeEventListener('resize', handleResize);
        };
    }, [activeIndex, drawerOpen]);

    return (
        <div className="relative space-y-1">
            <span
                aria-hidden="true"
                style={{
                    transform: `translateY(${indicator.top}px)`,
                    height: `${indicator.height}px`,
                }}
                className={`pointer-events-none absolute inset-x-0 top-0 rounded-[8px] bg-white/15 shadow-sm transform-gpu motion-reduce:transition-none ${
                    indicator.animate
                        ? 'transition-[transform,height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                        : 'transition-opacity duration-200'
                } ${indicator.visible ? 'opacity-100' : 'opacity-0'}`}
            />

            {items.map((item, index) => (
                <Link
                    key={item.label}
                    ref={(el) => {
                        linkRefs.current[index] = el;
                    }}
                    href={item.href}
                    onClick={() => {
                        lastSuperadminNavIndex = index;
                        onNavigate?.();
                    }}
                    aria-current={item.active ? 'page' : undefined}
                    style={
                        isDrawer
                            ? { transitionDelay: drawerOpen ? `${Math.min(index * 35, 140)}ms` : '0ms' }
                            : undefined
                    }
                    className={`group relative z-10 flex min-w-0 items-center gap-3 rounded-[8px] px-4 py-3 text-sm transition-[color,background-color,transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] motion-reduce:transition-none ${
                        item.active
                            ? 'font-semibold text-white'
                            : 'font-medium text-white/80 hover:bg-white/10 hover:text-white'
                    } ${
                        isDrawer
                            ? drawerOpen
                                ? 'translate-x-0 opacity-100'
                                : '-translate-x-2 opacity-0'
                            : ''
                    }`}
                >
                    {item.icon(item.active)}
                    <span className="truncate transition-transform duration-200 group-hover:translate-x-0.5">
                        {item.label}
                    </span>
                </Link>
            ))}
        </div>
    );
}

function ProfileActions({ user, onNavigate, mobile = false }) {
    return (
        <div className={mobile ? 'space-y-1 border-t border-white/10 px-4 py-4' : 'py-1'}>
            {mobile && (
                <div className="mb-3 flex min-w-0 items-center gap-3 rounded-lg bg-black/15 p-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white font-montserrat font-bold text-[#8B0F14]">
                        {(user?.username || user?.email || 'S').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-xs font-bold uppercase text-white">{user?.username || 'Super Admin'}</p>
                        <p className="truncate text-[10px] text-white/70">{user?.email || 'superadmin@denpasarkota.go.id'}</p>
                    </div>
                </div>
            )}
            <Link
                href={route('profile.edit')}
                onClick={onNavigate}
                className={mobile
                    ? 'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium text-white/90 transition-colors duration-150 hover:bg-white/10 active:scale-[0.98]'
                    : 'flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#262626] transition-colors duration-150 hover:bg-[#F5F5F5] hover:text-[#8B0F14]'}
            >
                <svg className={`h-4 w-4 shrink-0 ${mobile ? 'text-white/70' : 'text-[#7F8C8D]'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Edit Profil
            </Link>
            <Link
                href={route('logout')}
                method="post"
                as="button"
                onClick={onNavigate}
                className={mobile
                    ? 'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-white transition-colors duration-150 hover:bg-white/10 active:scale-[0.98]'
                    : 'flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-semibold text-[#D92020] transition-colors duration-150 hover:bg-[#D92020]/10'}
            >
                <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Keluar
            </Link>
        </div>
    );
}

function AnimatedProfilePopover({ isOpen, user, onClose }) {
    const [shouldRender, setShouldRender] = useState(false);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        let frameId1 = 0;
        let frameId2 = 0;
        let exitTimer = 0;

        if (isOpen) {
            setShouldRender(true);

            if (prefersReducedMotion) {
                setIsVisible(true);
            } else {
                frameId1 = window.requestAnimationFrame(() => {
                    frameId2 = window.requestAnimationFrame(() => {
                        setIsVisible(true);
                    });
                });
            }
        } else {
            setIsVisible(false);
            exitTimer = window.setTimeout(
                () => {
                    setShouldRender(false);
                },
                prefersReducedMotion ? 0 : 170
            );
        }

        return () => {
            window.cancelAnimationFrame(frameId1);
            window.cancelAnimationFrame(frameId2);
            window.clearTimeout(exitTimer);
        };
    }, [isOpen]);

    if (!shouldRender) return null;

    return (
        <div
            inert={isVisible ? undefined : ''}
            className={`absolute bottom-full left-4 right-4 z-50 mb-2 origin-bottom overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-white shadow-xl transform-gpu transition-[transform,opacity] motion-reduce:transition-none ${
                isVisible
                    ? 'translate-y-0 scale-100 opacity-100 duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : 'pointer-events-none translate-y-2 scale-[0.96] opacity-0 duration-[160ms] ease-in'
            }`}
        >
            <div className="border-b border-[#E5E7EB] px-4 py-2.5">
                <p className="truncate text-xs font-bold uppercase text-[#262626]">{user?.name || 'Super Admin'}</p>
                <p className="truncate text-[10px] text-[#7F8C8D]">{user?.email || 'superadmin@denpasarkota.go.id'}</p>
            </div>
            <ProfileActions user={user} onNavigate={onClose} />
        </div>
    );
}

export default function SuperadminLayout({ children }) {
    const { props, url } = usePage();
    const user = props.auth?.user;
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
    const drawerRef = useRef(null);
    const profileRef = useRef(null);

    const closeMobileNav = () => {
        if (
            typeof document !== 'undefined' &&
            drawerRef.current?.contains(document.activeElement) &&
            document.activeElement instanceof HTMLElement
        ) {
            document.activeElement.blur();
        }
        setIsMobileNavOpen(false);
    };

    const closeMobileNav = () => {
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        setIsMobileNavOpen(false);
    };

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                closeMobileNav();
                setIsProfileOpen(false);
            }
        };

        const handleClickOutside = (event) => {
            if (profileRef.current && !profileRef.current.contains(event.target)) {
                setIsProfileOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    useEffect(() => {
        if (!isMobileNavOpen) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [isMobileNavOpen]);

    return (
        <div className="min-h-screen w-full overflow-x-clip bg-[#F5F5F5] font-dmsans text-[#262626] selection:bg-[#8B0F14] selection:text-white">
            <div className="sticky top-0 z-[60] h-1 w-full bg-[#E6001A]" />

            <div className="flex min-h-[calc(100vh-4px)] w-full">
                {/* DESKTOP SIDEBAR */}
                <aside className="sticky top-1 hidden h-[calc(100vh-4px)] w-64 shrink-0 flex-col justify-between bg-[#8B0F14] text-white lg:flex">
                    <div className="flex min-h-0 flex-col overflow-hidden">
                        <div className="flex h-20 shrink-0 items-center border-b border-white/10 px-6">
                            <Brand />
                        </div>

                        <div className="shrink-0 px-6 py-4 text-[11px] font-semibold uppercase tracking-wider text-white/55">
                            Menu
                        </div>

                        <nav className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-4">
                            <NavigationLinks url={url} />
                        </nav>
                    </div>

                    <div ref={profileRef} className="relative shrink-0 border-t border-white/10 p-4">
                        <AnimatedProfilePopover
                            isOpen={isProfileOpen}
                            user={user}
                            onClose={() => setIsProfileOpen(false)}
                        />

                        <button
                            type="button"
                            onClick={() => setIsProfileOpen((open) => !open)}
                            aria-expanded={isProfileOpen}
                            className={`flex w-full min-w-0 items-center justify-between gap-3 rounded-[8px] p-3 text-left transition-all duration-200 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-white/70 ${
                                isProfileOpen ? 'bg-black/30' : 'bg-black/20 hover:bg-black/30'
                            }`}
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white font-montserrat font-bold text-[#8B0F14]">
                                    {(user?.username || user?.email || 'S').charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-white">{user?.name || 'Super Admin'}</p>
                                    <p className="truncate text-[10px] text-white/70">{user?.email || 'superadmin@denpasarkota.go.id'}</p>
                                </div>
                            </div>
                            <svg
                                className={`h-4 w-4 shrink-0 text-white/80 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                    isProfileOpen ? 'rotate-180' : ''
                                }`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                            </svg>
                        </button>
                    </div>
                </aside>

                {/* CONTENT COLUMN */}
                <div className="min-w-0 flex-1">
                    {/* MOBILE TOPBAR */}
                    <header className="sticky top-1 z-40 flex h-16 items-center justify-between border-b border-[#E5E7EB] bg-white/95 px-4 shadow-sm backdrop-blur lg:hidden sm:px-5">
                        <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#8B0F14]">
                                <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <div className="min-w-0">
                                <p className="truncate font-montserrat text-sm font-extrabold tracking-tight text-[#262626]">SIVALDEN</p>
                                <p className="truncate text-[10px] text-[#7F8C8D]">Superadmin</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsMobileNavOpen(true)}
                            aria-label="Buka navigasi"
                            aria-expanded={isMobileNavOpen}
                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#8B0F14] transition hover:bg-[#FCEBEC] active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#8B0F14]"
                        >
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                    </header>

                    <main className="min-w-0 w-full p-4 sm:p-6 lg:p-8 xl:p-10">
                        {children}
                    </main>
                </div>
            </div>

            {/* MOBILE DRAWER */}
            <div
                ref={drawerRef}
                className={`fixed inset-x-0 bottom-0 top-1 z-[70] flex bg-black/50 backdrop-blur-[1px] transition-opacity duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:hidden ${
                    isMobileNavOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
                }`}
                inert={isMobileNavOpen ? undefined : ''}
                onMouseDown={(event) => {
                    if (event.target === event.currentTarget) closeMobileNav();
                }}
            >
                <aside
                    className={`flex h-full w-[min(86vw,320px)] max-w-full flex-col bg-[#8B0F14] text-white shadow-2xl transform-gpu transition-transform duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        isMobileNavOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
                    aria-label="Navigasi Superadmin"
                >
                    <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-5">
                        <Brand />
                        <button
                            type="button"
                            onClick={closeMobileNav}
                            aria-label="Tutup navigasi"
                            className="ml-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white active:scale-95"
                        >
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18 18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    <div className="shrink-0 px-5 py-4 text-[11px] font-semibold uppercase tracking-wider text-white/55">
                        Menu
                    </div>

                    <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
                        <NavigationLinks
                            url={url}
                            onNavigate={closeMobileNav}
                            isDrawer
                            drawerOpen={isMobileNavOpen}
                        />
                    </nav>

                    <div className="shrink-0 border-t border-white/10">
                        <ProfileActions user={user} onNavigate={closeMobileNav} mobile />
                    </div>
                </aside>
            </div>
        </div>
    );
}