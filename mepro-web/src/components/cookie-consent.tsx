'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { ShieldIcon } from '@/components/icons';

const KEY = 'mepro.cookie-consent.v1';

type Consent = { necessary: true; analytics: boolean; personalization: boolean; decidedAt: string };

function readConsent(): Consent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Consent;
    if (parsed && parsed.necessary) return parsed;
  } catch {}
  return null;
}

/** Shown on the public landing page only — never inside the authenticated app. */
export function CookieConsent() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [personalization, setPersonalization] = useState(true);

  useEffect(() => {
    if (pathname !== '/' || readConsent()) return;
    const t = window.setTimeout(() => setOpen(true), 500);
    return () => window.clearTimeout(t);
  }, [pathname]);

  function save(next: { analytics: boolean; personalization: boolean }) {
    const value: Consent = {
      necessary: true,
      analytics: next.analytics,
      personalization: next.personalization,
      decidedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(KEY, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent('mepro:cookie-consent', { detail: value }));
    setOpen(false);
  }

  if (pathname !== '/' || !open) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[80] p-3 sm:p-5">
      <div className="mx-auto max-w-4xl rounded-xl border border-brand/30 bg-surface p-4 shadow-[0_24px_60px_-26px_rgba(6,22,12,0.5)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[10.5px] font-bold tracking-wide text-brand uppercase">
              <ShieldIcon className="h-3.5 w-3.5" />
              Cookie preferences
            </p>
            <h3 className="mt-2 text-[14.5px] font-bold text-ink">We use cookies to make MEPro work better.</h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-sub">
              Essential cookies keep you signed in and save your preferences. Optional cookies remember your
              experience settings and improve recommendations.
            </p>

            {showPrefs && (
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <PrefRow label="Essential" description="Required for login & security" checked disabled />
                <PrefRow label="Analytics" description="Understand app usage" checked={analytics} onChange={setAnalytics} />
                <PrefRow
                  label="Personalization"
                  description="Remember your choices"
                  checked={personalization}
                  onChange={setPersonalization}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowPrefs((v) => !v)} className="justify-center !border-brand/35 !text-ink">
              {showPrefs ? 'Hide options' : 'Customize'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => save({ analytics: false, personalization: false })}
              className="justify-center !border-brand/35 !text-ink"
            >
              Essential only
            </Button>
            <Button
              size="sm"
              onClick={() => save({ analytics: showPrefs ? analytics : true, personalization: showPrefs ? personalization : true })}
              className="justify-center !px-4"
            >
              Accept all
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PrefRow({
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  description: string;
  checked?: boolean;
  disabled?: boolean;
  onChange?: (v: boolean) => void;
}) {
  return (
    <label className={cn('flex items-start gap-2.5 rounded-lg border border-line bg-alt/60 p-2.5', disabled && 'opacity-80')}>
      <input
        type="checkbox"
        checked={!!checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-[var(--c-brand)]"
      />
      <span>
        <span className="block text-[12px] font-semibold text-ink">{label}</span>
        <span className="block text-[10.5px] text-mute">{description}</span>
      </span>
    </label>
  );
}
