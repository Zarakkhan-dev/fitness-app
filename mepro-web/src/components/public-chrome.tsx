'use client';

/**
 * Shared chrome for the public marketing pages: a floating forest-accent header
 * with an auth-aware Dashboard button, and a structured editorial footer.
 */

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { useAuth } from '@/providers/auth-provider';
import { useTheme } from '@/providers/theme-provider';
import { Avatar, Button } from '@/components/ui';
import { BrandMark } from '@/components/shell';
import { usePageTitle } from '@/hooks/use-page-title';
import {
  ChevronRightIcon,
  CloseIcon,
  HomeIcon,
  MenuIcon,
  MoonIcon,
  SparkIcon,
  SunIcon,
} from '@/components/icons';

export const PUBLIC_LINKS = [
  { href: '/features', label: 'Features' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export function PublicHeader() {
  const pathname = usePathname();
  const { status, user } = useAuth();
  const { resolved, toggle } = useTheme();
  // Route-scoped state closes the mobile menu on navigation without an effect.
  const [openRoute, setOpenRoute] = useState<string | null>(null);
  const mobileOpen = openRoute === pathname;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenRoute(null);
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-mobile-nav]')) setOpenRoute(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer, true);
    };
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-[color-mix(in_srgb,var(--c-surface)_90%,transparent)] backdrop-blur-lg">
      {/* thin botanical accent rule */}
      <div className="h-[2px] w-full bg-[linear-gradient(90deg,var(--c-brand),var(--c-accent),var(--c-brand))] opacity-80" />
      <div className="mx-auto flex h-[58px] w-full max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <BrandMark size={30} />
          <span className="text-[15px] font-bold tracking-tight text-ink">MEPro</span>
          <span className="hidden rounded bg-accent-soft px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-accent-ink uppercase sm:inline">
            AI
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 md:flex" aria-label="Main">
          {PUBLIC_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors',
                  active ? 'bg-brand-soft text-brand-strong dark:text-brand' : 'text-sub hover:bg-alt hover:text-ink',
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggle}
            aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="grid h-8 w-8 place-items-center rounded-lg text-sub transition-colors hover:bg-alt hover:text-brand"
          >
            {resolved === 'dark' ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>

          {status === 'authenticated' ? (
            <div className="flex items-center gap-2">
              <Link href="/dashboard">
                <Button size="sm" className="!px-3.5">
                  <HomeIcon className="h-3.5 w-3.5" />
                  Dashboard
                </Button>
              </Link>
              <Link href="/profile" aria-label="Your profile" className="hidden sm:block">
                <Avatar name={user?.name} url={user?.avatarUrl} size={30} />
              </Link>
            </div>
          ) : status === 'anonymous' ? (
            <>
              <Link href="/login" className="hidden sm:block">
                <Button variant="ghost" size="sm">Sign in</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Get started</Button>
              </Link>
            </>
          ) : null}

          <button
            type="button"
            data-mobile-nav
            onClick={() => setOpenRoute((v) => (v === pathname ? null : pathname))}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="grid h-8 w-8 place-items-center rounded-lg text-sub transition-colors hover:bg-alt hover:text-ink md:hidden"
          >
            {mobileOpen ? <CloseIcon className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            data-mobile-nav
            className="overflow-hidden border-t border-line bg-surface md:hidden"
          >
            <nav className="mx-auto flex w-full max-w-[1160px] flex-col gap-1 px-4 py-3">
              {PUBLIC_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpenRoute(null)}
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-[13px] font-semibold text-ink hover:bg-alt"
                >
                  {link.label}
                  <ChevronRightIcon className="h-3.5 w-3.5 text-mute" />
                </Link>
              ))}
              <div className="mt-2 flex gap-2 border-t border-line pt-3">
                {status === 'authenticated' ? (
                  <Link href="/dashboard" className="flex-1" onClick={() => setOpenRoute(null)}>
                    <Button size="sm" className="w-full justify-center">
                      <HomeIcon className="h-3.5 w-3.5" />
                      Open Dashboard
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link href="/login" className="flex-1" onClick={() => setOpenRoute(null)}>
                      <Button variant="secondary" size="sm" className="w-full justify-center">Sign in</Button>
                    </Link>
                    <Link href="/register" className="flex-1" onClick={() => setOpenRoute(null)}>
                      <Button size="sm" className="w-full justify-center">Get started</Button>
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

export function PublicFooter() {
  const { status } = useAuth();

  return (
    <footer className="mt-auto border-t border-line bg-sidebar text-sidebar-ink">
      <div className="mx-auto w-full max-w-[1160px] px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <BrandMark size={30} />
              <span className="text-[15px] font-bold tracking-tight text-sidebar-ink">MEPro</span>
            </Link>
            <p className="mt-3 max-w-xs text-[12px] leading-relaxed text-sidebar-sub">
              An AI-assisted fitness and nutrition workspace that runs on your device — with no external API keys
              and no guesswork.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[10.5px] font-semibold text-accent">
              <SparkIcon className="h-3.5 w-3.5" />
              Local Xenova models
            </div>
          </div>

          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] text-sidebar-sub uppercase">Product</p>
            <ul className="mt-3 space-y-2 text-[12.5px]">
              <li><Link href="/features" className="text-sidebar-ink/85 hover:text-accent">Features</Link></li>
              <li><Link href="/how-it-works" className="text-sidebar-ink/85 hover:text-accent">How it works</Link></li>
              <li><Link href="/smart" className="text-sidebar-ink/85 hover:text-accent">AI Studio</Link></li>
              <li>
                <Link href={status === 'authenticated' ? '/dashboard' : '/login'} className="text-sidebar-ink/85 hover:text-accent">
                  Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] text-sidebar-sub uppercase">Company</p>
            <ul className="mt-3 space-y-2 text-[12.5px]">
              <li><Link href="/about" className="text-sidebar-ink/85 hover:text-accent">About us</Link></li>
              <li><Link href="/contact" className="text-sidebar-ink/85 hover:text-accent">Contact us</Link></li>
              <li><Link href="/community" className="text-sidebar-ink/85 hover:text-accent">Community</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] text-sidebar-sub uppercase">Trust</p>
            <ul className="mt-3 space-y-2 text-[12.5px]">
              <li><Link href="/privacy" className="text-sidebar-ink/85 hover:text-accent">Privacy policy</Link></li>
              <li><Link href="/terms" className="text-sidebar-ink/85 hover:text-accent">Terms of use</Link></li>
              <li><a href="mailto:hello@mepro.app" className="text-sidebar-ink/85 hover:text-accent">hello@mepro.app</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-sidebar-line pt-5 text-[11.5px] text-sidebar-sub sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} MEPro. All rights reserved.</p>
          <p>Nutrition estimates only — not medical advice, diagnosis or treatment.</p>
        </div>
      </div>
    </footer>
  );
}

/** Shared two-column editorial header for the secondary public pages. */
export function PublicPageHero({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <section className="relative overflow-hidden border-b border-line bg-[radial-gradient(ellipse_at_20%_0%,var(--c-brand-soft),transparent_55%)]">
      <div className="mx-auto w-full max-w-[1160px] px-4 py-12 sm:px-6 sm:py-14">
        <p className="text-[10px] font-bold tracking-[0.18em] text-accent-ink uppercase dark:text-accent">{eyebrow}</p>
        <h1 className="mt-2 max-w-2xl text-[30px] leading-[1.12] font-bold tracking-tight text-ink sm:text-[38px]">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-sub">{description}</p>
      </div>
    </section>
  );
}

export function PublicPage({ title, children }: { title?: string; children: ReactNode }) {
  usePageTitle(title ?? 'MEPro');
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}
