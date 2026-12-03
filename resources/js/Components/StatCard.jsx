import React, { useEffect, useRef, useState } from 'react';

function useCountUp(targetValue, duration = 550, delay = 0, triggerKey = 0) {
    const numericTarget = Number(targetValue);
    const isNumeric = Number.isFinite(numericTarget);
    const [displayValue, setDisplayValue] = useState(() => (isNumeric ? 0 : targetValue));
    const previousValueRef = useRef(0);
    const previousTriggerRef = useRef(triggerKey);

    useEffect(() => {
        if (!isNumeric) {
            setDisplayValue(targetValue);
            return undefined;
        }

        if (
            typeof window === 'undefined' ||
            window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        ) {
            previousValueRef.current = numericTarget;
            previousTriggerRef.current = triggerKey;
            setDisplayValue(numericTarget);
            return undefined;
        }

        const isManualReplay = previousTriggerRef.current !== triggerKey;
        previousTriggerRef.current = triggerKey;

        const startValue = isManualReplay ? 0 : previousValueRef.current;
        if (!isManualReplay && startValue === numericTarget) {
            setDisplayValue(numericTarget);
            return undefined;
        }

        let frameId = 0;
        let timeoutId = 0;

        const startAnimation = () => {
            const startTime = performance.now();

            const tick = (now) => {
                const elapsed = now - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                const current = Math.round(startValue + (numericTarget - startValue) * eased);

                setDisplayValue(current);

                if (progress < 1) {
                    frameId = window.requestAnimationFrame(tick);
                } else {
                    previousValueRef.current = numericTarget;
                }
            };

            frameId = window.requestAnimationFrame(tick);
        };

        if (delay > 0) {
            timeoutId = window.setTimeout(startAnimation, delay);
        } else {
            startAnimation();
        }

        return () => {
            window.clearTimeout(timeoutId);
            window.cancelAnimationFrame(frameId);
        };
    }, [numericTarget, isNumeric, targetValue, duration, delay, triggerKey]);

    return isNumeric ? displayValue.toLocaleString('id-ID') : displayValue;
}

export default function StatCard({
    label,
    value,
    detail,
    icon,
    tone = 'maroon',
    index = 0,
    baseDelay = 0,
    triggerKey = 0,
    variant = 'compact', // 'dashboard' | 'compact'
    rounded = '2xl', // 'xl' | '2xl'
    className = '',
    children,
}) {
    const [isVisible, setIsVisible] = useState(false);
    const staggerDelay = baseDelay + Math.min(index * 70, 280);
    const animatedValue = useCountUp(value, 550, staggerDelay, triggerKey);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            setIsVisible(true);
            return undefined;
        }

        let frameId1 = 0;
        let frameId2 = 0;

        frameId1 = window.requestAnimationFrame(() => {
            frameId2 = window.requestAnimationFrame(() => {
                setIsVisible(true);
            });
        });

        return () => {
            window.cancelAnimationFrame(frameId1);
            window.cancelAnimationFrame(frameId2);
        };
    }, []);

    const isDashboard = variant === 'dashboard';
    const radiusClass = rounded === 'xl' ? 'rounded-xl' : 'rounded-2xl';

    const tones = {
        maroon: {
            value: 'text-[#262626]',
            iconBg: 'bg-[#FCEBEC]',
            iconText: 'text-[#8B0F14]',
            accentBar: 'bg-[#8B0F14]',
        },
        amber: {
            value: isDashboard ? 'text-[#A66A00]' : 'text-[#262626]',
            iconBg: 'bg-[#FFF4D6]',
            iconText: 'text-[#A66A00]',
            accentBar: 'bg-[#A66A00]',
        },
        green: {
            value: isDashboard ? 'text-[#1E8E3E]' : 'text-[#262626]',
            iconBg: 'bg-[#E6F4EA]',
            iconText: 'text-[#1E8E3E]',
            accentBar: 'bg-[#1E8E3E]',
        },
        red: {
            value: isDashboard ? 'text-[#D92020]' : 'text-[#262626]',
            iconBg: 'bg-[#FCEBEC]',
            iconText: 'text-[#D92020]',
            accentBar: 'bg-[#D92020]',
        },
        neutral: {
            value: 'text-[#262626]',
            iconBg: 'bg-[#F3F4F6]',
            iconText: 'text-[#525252]',
            accentBar: 'bg-[#525252]',
        },
    };

    const toneStyle = tones[tone] || tones.maroon;

    return (
        <div
            style={{ transitionDelay: `${staggerDelay}ms` }}
            className={`group relative flex h-full min-w-0 flex-col justify-between overflow-hidden ${radiusClass} border border-[#E5E7EB] bg-white shadow-sm transform-gpu transition-[transform,opacity,box-shadow] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-md motion-reduce:transition-none ${
                isDashboard ? 'p-4 sm:p-6' : 'p-4 sm:p-5'
            } ${
                isVisible
                    ? 'translate-y-0 scale-100 opacity-100'
                    : 'translate-y-3 scale-[0.98] opacity-0'
            } ${className}`}
        >
            <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 ${toneStyle.accentBar}`}
            />

            {isDashboard ? (
                <>
                    <div>
                        <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                                    {label}
                                </p>
                                <h3
                                    className={`mt-2 font-montserrat text-2xl font-extrabold tabular-nums sm:text-3xl ${toneStyle.value}`}
                                >
                                    {animatedValue}
                                </h3>
                            </div>

                            <div
                                className={`shrink-0 rounded-xl p-2.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 group-hover:-rotate-3 sm:p-3 ${toneStyle.iconBg} ${toneStyle.iconText}`}
                            >
                                {icon}
                            </div>
                        </div>
                        {children}
                    </div>

                    <div className="mt-3 border-t border-[#E5E7EB] pt-3 text-[11px] text-[#7F8C8D] sm:mt-4 sm:text-xs">
                        {detail}
                    </div>
                </>
            ) : (
                <>
                    <div>
                        <div className="flex items-start justify-between gap-3">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#7F8C8D]">
                                {label}
                            </p>
                            <span
                                className={`shrink-0 rounded-xl p-2.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 group-hover:-rotate-3 ${toneStyle.iconBg} ${toneStyle.iconText}`}
                            >
                                {icon}
                            </span>
                        </div>

                        <p className="mt-2 font-montserrat text-2xl font-extrabold tabular-nums text-[#262626] sm:mt-3 sm:text-3xl">
                            {animatedValue}
                        </p>
                        {children}
                    </div>

                    <div className="mt-1 text-xs text-[#7F8C8D]">{detail}</div>
                </>
            )}
        </div>
    );
}

export function StatCardGrid({
    children,
    variant = 'compact',
    rounded = '2xl',
    baseDelay = 0,
    triggerKey = 0,
    className = 'grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3',
}) {
    const items = React.Children.toArray(children).filter(Boolean);

    return (
        <section className={`grid ${className}`}>
            {items.map((child, idx) =>
                React.isValidElement(child)
                    ? React.cloneElement(child, {
                          index: child.props.index ?? idx,
                          variant: child.props.variant ?? variant,
                          rounded: child.props.rounded ?? rounded,
                          baseDelay: child.props.baseDelay ?? baseDelay,
                          triggerKey: child.props.triggerKey ?? triggerKey,
                      })
                    : child
            )}
        </section>
    );
}