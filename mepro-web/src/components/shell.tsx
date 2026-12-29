'use client';

/**
 * MEPro 2.0 chrome: a deep forest navigation rail, a crisp minimal topbar with
 * a live notification dropdown, and a compact mobile bottom bar + drawer.
 */

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { useAuth } from '@/providers/auth-provider';
import { useTheme } from '@/providers/theme-provider';
import { notificationApi } from '@/lib/endpoints';
import { useApiQuery } from '@/hooks/use-api-query';
import type { AppNotification, NotificationPage } from '@/lib/types';
import { Avatar, Pill } from '@/components/ui';
import {
  BellIcon,
  CameraIcon,
  ChartIcon,
  CheckIcon,
  ChevronRightIcon,
  CloseIcon,
  DropIcon,
  DumbbellIcon,
  FireIcon,
  GlobeIcon,
  HomeIcon,
  InfoIcon,
  LogoutIcon,
  MenuIcon,
  MoonIcon,
  NutritionIcon,
  SparkIcon,
  SunIcon,
  TargetIcon,
  TrophyIcon,
  UserIcon,
  UsersIcon,
} from '@/components/icons';

export interface NavItem {
  href: string;
  label: string;
  icon: (props: { className?: string }) => ReactNode;
}

export const NAV_GROUPS: { title?: string; items: NavItem[] }[] = [
  {
    title: 'Workspace',
    items: [
      { href: '/dashboard', label: 'Overview', icon: HomeIcon },
      { href: '/smart', label: 'AI Studio', icon: CameraIcon },
      { href: '/train', label: 'Training', icon: DumbbellIcon },
      { href: '/nutrition', label: 'Nutrition', icon: NutritionIcon },
      { href: '/progress', label: 'Progress', icon: ChartIcon },
    ],
  },
  {
    title: 'Insights',
    items: [
      { href: '/goals', label: 'Goals', icon: TargetIcon },
      { href: '/achievements', label: 'Achievements', icon: TrophyIcon },
      { href: '/community', label: 'Community', icon: UsersIcon },
      { href: '/coach', label: 'AI Coach', icon: SparkIcon },
    ],
  },
  {
    title: 'Account',
    items: [{ href: '/profile', label: 'Profile', icon: UserIcon }],
  },
  {
    title: 'Explore',
    items: [
      { href: '/', label: 'Visit website', icon: GlobeIcon },
      { href: '/contact', label: 'Contact support', icon: InfoIcon },
    ],
  },
];

const PAGE_TITLES: { pattern: RegExp; title: string }[] = [
  { pattern: /^\/dashboard$/, title: 'Overview' },
  { pattern: /^\/smart$/, title: 'AI Studio' },
  { pattern: /^\/train$/, title: 'Training' },
  { pattern: /^\/train\/workout\//, title: 'Workout' },
  { pattern: /^\/train\/yoga\//, title: 'Yoga routine' },
  { pattern: /^\/train\/session/, title: 'Session' },
  { pattern: /^\/nutrition$/, title: 'Nutrition' },
  { pattern: /^\/nutrition\/search/, title: 'Log food' },
  { pattern: /^\/progress$/, title: 'Progress' },
  { pattern: /^\/goals/, title: 'Goals' },
  { pattern: /^\/achievements/, title: 'Achievements' },
  { pattern: /^\/community/, title: 'Community' },
  { pattern: /^\/coach/, title: 'AI Coach' },
  { pattern: /^\/notifications/, title: 'Notifications' },
  { pattern: /^\/profile/, title: 'Profile' },
];

export function pageTitle(pathname: string): string {
  return PAGE_TITLES.find((entry) => entry.pattern.test(pathname))?.title ?? 'MEPro';
}

function isActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/* ------------------------------------------------------------------ brand */

export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-[9px] bg-[linear-gradient(135deg,var(--c-accent),#3f9d72)] text-[#0e2415] shadow-[0_6px_16px_-8px_color-mix(in_srgb,var(--c-accent)_80%,transparent)] ring-1 ring-white/25"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg width={size * 0.54} height={size * 0.54} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11" />
      </svg>
    </span>
  );
}

/* ------------------------------------------------------------- nav helpers */

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 py-3 scrollbar-slim">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 px-2.5 text-[9.5px] font-bold tracking-[0.16em] text-sidebar-sub/70 uppercase">
            {group.title}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-semibold transition-colors',
                      active ? 'bg-sidebar-soft text-sidebar-ink' : 'text-sidebar-sub hover:bg-sidebar-soft/60 hover:text-sidebar-ink',
                    )}
                  >
                    {active ? (
                      <span className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full bg-accent" />
                    ) : null}
                    <Icon className={cn('relative h-4 w-4 shrink-0', active ? 'text-accent' : 'text-sidebar-sub')} />
                    <span className="relative">{item.label}</span>
                    {item.href === '/smart' ? (
                      <span className="relative ml-auto rounded bg-accent/20 px-1.5 py-0.5 text-[9px] font-bold text-accent uppercase">
                        New
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/* ---------------------------------------------------------------- sidebar */

function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[228px] flex-col border-r border-sidebar-line bg-sidebar lg:flex">
      <div className="px-3.5 pt-4 pb-3">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <BrandMark size={32} />
          <div>
            <p className="text-[14.5px] leading-tight font-bold tracking-tight text-sidebar-ink">MEPro</p>
            <p className="text-[10px] leading-tight text-sidebar-sub">Train smarter</p>
          </div>
        </Link>

        <Link
          href="/smart"
          className="mt-4 flex items-center gap-2 rounded-xl border border-accent/30 bg-[linear-gradient(120deg,color-mix(in_srgb,var(--c-accent)_20%,transparent),color-mix(in_srgb,var(--c-brand)_30%,transparent))] px-2.5 py-2.5 transition hover:border-accent/60"
        >
          <SparkIcon className="h-4 w-4 shrink-0 text-accent" />
          <span className="min-w-0 flex-1">
            <span className="block text-[11.5px] font-bold text-sidebar-ink">AI Nutrition Studio</span>
            <span className="block text-[10px] text-sidebar-sub">Photo · diet plan · log</span>
          </span>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
        </Link>
      </div>

      <NavList />

      <div className="border-t border-sidebar-line p-2.5">
        <Link
          href="/profile"
          className="flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-sidebar-soft"
        >
          <Avatar name={user?.name} url={user?.avatarUrl} size={30} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-semibold text-sidebar-ink">{user?.name}</span>
            <span className="block truncate text-[10px] text-sidebar-sub">{user?.email}</span>
          </span>
          <ChevronRightIcon className="h-3.5 w-3.5 text-sidebar-sub" />
        </Link>
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-0.5 flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold text-sidebar-sub transition-colors hover:bg-sidebar-soft hover:text-sidebar-ink"
        >
          <LogoutIcon className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </aside>
  );
}

/* -------------------------------------------------------- notification UI */

function timeAgo(value?: string | null): string {
  if (!value) return '';
  const stamp = Date.parse(value);
  if (Number.isNaN(stamp)) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - stamp) / 1000));
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h ago`;
  return value.slice(5, 10);
}

function noticeIcon(type: string) {
  const value = type.toLowerCase();
  if (value.includes('workout') || value.includes('streak')) return <FireIcon className="h-4 w-4" />;
  if (value.includes('water')) return <DropIcon className="h-4 w-4" />;
  if (value.includes('meal')) return <NutritionIcon className="h-4 w-4" />;
  if (value.includes('achievement')) return <TrophyIcon className="h-4 w-4" />;
  if (value.includes('ai') || value.includes('recommendation')) return <SparkIcon className="h-4 w-4" />;
  return <BellIcon className="h-4 w-4" />;
}

function NotificationDropdown({
  open,
  onClose,
  unread,
  onRead,
}: {
  open: boolean;
  onClose: () => void;
  unread: number;
  onRead: (count: number) => void;
}) {
  const query = useApiQuery<NotificationPage>(() => notificationApi.list({ limit: 5 }), [], {
    enabled: open,
    refetchOnFocus: false,
  });

  async function markAll() {
    try {
      await notificationApi.markAllRead();
      onRead(0);
      query.setData((current) => current ? { ...current, items: current.items.map((n) => ({ ...n, read: true })) } : current);
    } catch {
      /* leave the badges as they are if the server rejects the update */
    }
  }

  const items = query.data?.items ?? [];

  return (
    <AnimatePresence>
      {open ? (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            className="fixed inset-0 z-40 cursor-default"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            data-popover
            className="card absolute top-[calc(100%+8px)] right-0 z-50 w-[min(360px,calc(100vw-1.5rem))] overflow-hidden !rounded-xl shadow-[0_24px_60px_-30px_rgba(8,24,14,0.5)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <BellIcon className="h-4 w-4 text-brand" />
                <span className="text-[13px] font-bold text-ink">Notifications</span>
                {unread > 0 ? <Pill tone="brand" className="!px-1.5 !text-[10px]">{unread} new</Pill> : null}
              </div>
              {unread > 0 ? (
                <button
                  type="button"
                  onClick={() => void markAll()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                >
                  <CheckIcon className="h-3.5 w-3.5" />
                  Mark read
                </button>
              ) : null}
            </div>

            <div className="max-h-[320px] divide-y divide-line overflow-y-auto scrollbar-slim">
              {query.isLoading ? (
                <div className="space-y-2 p-3.5">
                  <div className="skeleton-block h-10 w-full" />
                  <div className="skeleton-block h-10 w-full" />
                  <div className="skeleton-block h-10 w-full" />
                </div>
              ) : items.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <span className="mx-auto grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-brand">
                    <BellIcon className="h-4 w-4" />
                  </span>
                  <p className="mt-2 text-[12.5px] font-semibold text-ink">You&apos;re all caught up</p>
                  <p className="mt-0.5 text-[11px] text-mute">New updates will appear here.</p>
                </div>
              ) : (
                items.map((item: AppNotification) => (
                  <Link
                    key={item._id}
                    href={item.actionUrl?.startsWith('/') ? item.actionUrl : '/notifications'}
                    onClick={onClose}
                    className={cn(
                      'flex items-start gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-alt',
                      !item.read && 'bg-brand-soft/45',
                    )}
                  >
                    <span className={cn(
                      'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg',
                      item.read ? 'bg-alt text-brand' : 'bg-brand text-on-brand',
                    )}>
                      {noticeIcon(item.type)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className={cn('truncate text-[12px] font-bold', item.read ? 'text-sub' : 'text-ink')}>
                          {item.title}
                        </span>
                        {!item.read ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" /> : null}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-sub">{item.body}</span>
                      <span className="mt-1 block text-[10px] text-mute">{timeAgo(item.createdAt)}</span>
                    </span>
                  </Link>
                ))
              )}
            </div>

            <Link
              href="/notifications"
              onClick={onClose}
              className="flex items-center justify-center gap-1 border-t border-line bg-alt/50 py-2.5 text-[11.5px] font-bold text-brand transition hover:bg-alt"
            >
              See all notifications
              <ChevronRightIcon className="h-3.5 w-3.5" />
            </Link>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------ unread badge */

function useUnreadCount(): { count: number; setCount: (n: number) => void } {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      notificationApi
        .unreadCount()
        .then((result) => {
          if (!cancelled) setCount(result.unreadCount);
        })
        .catch(() => {
          /* a missing badge is not worth surfacing */
        });
    };

    load();
    const onFocus = () => {
      if (document.visibilityState === 'visible') load();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    const timer = setInterval(load, 60_000);

    return () => {
      cancelled = true;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
      clearInterval(timer);
    };
  }, []);

  return { count, setCount };
}

/* ------------------------------------------------------------------ topbar */

function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { resolved, toggle } = useTheme();
  const { count: unread, setCount: setUnread } = useUnreadCount();
  // Store the route each menu was opened on, so navigation closes it without an effect.
  const [menuRoute, setMenuRoute] = useState<string | null>(null);
  const [notifRoute, setNotifRoute] = useState<string | null>(null);
  const menuOpen = menuRoute === pathname;
  const notifOpen = notifRoute === pathname;

  // Close either dropdown on Escape or a pointer press outside the popover.
  useEffect(() => {
    if (!menuOpen && !notifOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuRoute(null);
        setNotifRoute(null);
      }
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-popover]')) {
        setMenuRoute(null);
        setNotifRoute(null);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer, true);
    };
  }, [menuOpen, notifOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-[color-mix(in_srgb,var(--c-surface)_92%,transparent)] backdrop-blur-md">
      <div className="flex h-[54px] items-center gap-2.5 px-3.5 sm:px-5">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation"
          className="grid h-8 w-8 place-items-center rounded-lg text-sub transition-colors hover:bg-alt hover:text-ink lg:hidden"
        >
          <MenuIcon className="h-[18px] w-[18px]" />
        </button>

        <Link href="/dashboard" className="lg:hidden">
          <BrandMark size={27} />
        </Link>

        <div className="hidden min-w-0 sm:block">
          <div className="flex items-center gap-1.5 text-[9.5px] font-bold tracking-[0.12em] text-mute uppercase">
            <span>MEPro</span>
            <ChevronRightIcon className="h-2.5 w-2.5" />
            <span className="text-brand">Workspace</span>
          </div>
          <h1 className="truncate text-[14px] leading-tight font-bold tracking-tight text-ink">
            {pageTitle(pathname)}
          </h1>
        </div>
        <h1 className="block truncate text-[13.5px] font-bold tracking-tight text-ink sm:hidden">
          {pageTitle(pathname)}
        </h1>

        <div className="ml-auto flex items-center gap-1">
          <Link
            href="/smart"
            className="hidden items-center gap-1.5 rounded-lg border border-brand/25 bg-brand-soft px-2.5 py-1.5 text-[11.5px] font-bold text-brand transition hover:border-brand/50 sm:inline-flex"
          >
            <SparkIcon className="h-3.5 w-3.5" />
            AI Studio
          </Link>

          <button
            type="button"
            onClick={toggle}
            aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="grid h-8 w-8 place-items-center rounded-lg text-sub transition-colors hover:bg-alt hover:text-brand"
          >
            {resolved === 'dark' ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>

          <div className="relative">
            <button
              type="button"
              data-popover
              onClick={() => {
                setNotifRoute((v) => (v === pathname ? null : pathname));
                setMenuRoute(null);
              }}
              aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
              aria-expanded={notifOpen}
              className={cn(
                'relative grid h-8 w-8 place-items-center rounded-lg transition-colors',
                notifOpen ? 'bg-brand-soft text-brand' : 'text-sub hover:bg-alt hover:text-brand',
              )}
            >
              <BellIcon className="h-4 w-4" />
              {unread > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] font-bold text-on-brand ring-2 ring-surface">
                  {unread > 9 ? '9+' : unread}
                </span>
              ) : null}
            </button>
            <NotificationDropdown
              open={notifOpen}
              onClose={() => setNotifRoute(null)}
              unread={unread}
              onRead={setUnread}
            />
          </div>

          <div className="relative">
            <button
              type="button"
              data-popover
              onClick={() => {
                setMenuRoute((v) => (v === pathname ? null : pathname));
                setNotifRoute(null);
              }}
              aria-label="Account menu"
              aria-expanded={menuOpen}
              className="ml-0.5 rounded-full ring-brand/40 transition hover:ring-2"
            >
              <Avatar name={user?.name} url={user?.avatarUrl} size={30} />
            </button>
            <AnimatePresence>
              {menuOpen ? (
                <>
                  <button
                    type="button"
                    aria-label="Close menu"
                    className="fixed inset-0 z-10 cursor-default"
                    onClick={() => setMenuRoute(null)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    data-popover
                    className="card absolute right-0 z-20 mt-2 w-52 p-1.5"
                  >
                    <div className="border-b border-line px-2.5 py-2">
                      <p className="truncate text-[12.5px] font-semibold text-ink">{user?.name}</p>
                      <p className="truncate text-[10.5px] text-mute">{user?.email}</p>
                    </div>
                    <Link
                      href="/profile"
                      onClick={() => setMenuRoute(null)}
                      className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium text-sub transition-colors hover:bg-alt hover:text-ink"
                    >
                      <UserIcon className="h-4 w-4 text-brand" />
                      Profile &amp; settings
                    </Link>
                    <Link
                      href="/"
                      onClick={() => setMenuRoute(null)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium text-sub transition-colors hover:bg-alt hover:text-ink"
                    >
                      <GlobeIcon className="h-4 w-4 text-brand" />
                      Visit website
                    </Link>
                    <button
                      type="button"
                      onClick={() => { setMenuRoute(null); void logout(); }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium text-danger transition-colors hover:bg-danger-soft"
                    >
                      <LogoutIcon className="h-4 w-4" />
                      Sign out
                    </button>
                  </motion.div>
                </>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}

/* -------------------------------------------------------------- bottom nav */

const BOTTOM_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Today', icon: HomeIcon },
  { href: '/train', label: 'Train', icon: DumbbellIcon },
  { href: '/smart', label: 'AI', icon: CameraIcon },
  { href: '/nutrition', label: 'Eat', icon: NutritionIcon },
  { href: '/progress', label: 'Stats', icon: ChartIcon },
];

function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-[color-mix(in_srgb,var(--c-surface)_95%,transparent)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-2">
        {BOTTOM_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-0.5 py-2 text-[9.5px] font-semibold transition-colors',
                  active ? 'text-brand' : 'text-mute',
                )}
              >
                <span className={cn('relative grid h-6 w-11 place-items-center rounded-full transition-colors', active && 'bg-brand-soft')}>
                  <Icon className="h-[17px] w-[17px]" />
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ------------------------------------------------------------------ drawer */

function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { user } = useAuth();

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-[var(--c-overlay)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            initial={{ x: -260 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: 'spring', stiffness: 420, damping: 38 }}
            className="absolute inset-y-0 left-0 flex w-[240px] flex-col border-r border-sidebar-line bg-sidebar"
          >
            <div className="flex items-center justify-between border-b border-sidebar-line px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <BrandMark size={28} />
                <p className="text-[14px] font-bold tracking-tight text-sidebar-ink">MEPro</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation"
                className="grid h-8 w-8 place-items-center rounded-lg text-sidebar-sub hover:bg-sidebar-soft hover:text-sidebar-ink"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <NavList onNavigate={onClose} />
            <Link
              href="/profile"
              onClick={onClose}
              className="flex items-center gap-2.5 border-t border-sidebar-line px-4 py-3 hover:bg-sidebar-soft"
            >
              <Avatar name={user?.name} url={user?.avatarUrl} size={28} />
              <span className="min-w-0 truncate text-[12px] font-semibold text-sidebar-ink">{user?.name}</span>
            </Link>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ shell */

export function Shell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-ink focus:shadow-card"
      >
        Skip to main content
      </a>
      <Sidebar />
      <MobileDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="lg:pl-[228px]">
        <Topbar onOpenMenu={() => setMenuOpen(true)} />
        <main id="main-content" className="mx-auto w-full px-3.5 pt-4 pb-24 sm:px-5 lg:px-7 lg:pb-10">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
