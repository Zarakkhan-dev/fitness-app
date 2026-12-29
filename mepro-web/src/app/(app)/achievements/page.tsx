'use client';

/**
 * Achievements: a compact, medallion-based catalogue with a circular progress
 * hero, tier breakdown, a "next milestone" spotlight and SVG badge artwork
 * mapped from the catalogue's icon slugs.
 */

import { useState } from 'react';

import { ApiError } from '@/lib/api';
import type { Achievement, AchievementList, AchievementSummary } from '@/lib/types';
import { clampPercent, formatEnumLabel, formatNumber, formatPercent, formatRelativeDay } from '@/lib/format';
import { achievementApi } from '@/lib/endpoints';
import { useApiQuery } from '@/hooks/use-api-query';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/providers/toast-provider';
import { Button, Card, Chip, Pill, ProgressBar } from '@/components/ui';
import { BadgeIcon } from '@/components/badge-icon';
import { EmptyState, ErrorState, SkeletonList } from '@/components/states';
import { FadeIn, PageBody, Stagger, StaggerItem } from '@/components/motion';
import { CalendarIcon, CheckIcon, InfoIcon, LockIcon, RefreshIcon, TrophyIcon } from '@/components/icons';

const TIERS = ['all', 'bronze', 'silver', 'gold', 'platinum'] as const;
type TierFilter = (typeof TIERS)[number];

const TIER_STYLE = {
  bronze: {
    pill: 'warning',
    medal: 'bg-warning-soft text-warning ring-warning/25',
    accent: 'bg-warning',
    bar: 'warning',
    dot: 'bg-warning',
  },
  silver: {
    pill: 'info',
    medal: 'bg-info-soft text-info ring-info/25',
    accent: 'bg-info',
    bar: 'info',
    dot: 'bg-info',
  },
  gold: {
    pill: 'brand',
    medal: 'bg-brand-soft text-brand-strong ring-brand/25',
    accent: 'bg-brand',
    bar: 'brand',
    dot: 'bg-brand',
  },
  platinum: {
    pill: 'success',
    medal: 'bg-success-soft text-success ring-success/25',
    accent: 'bg-success',
    bar: 'success',
    dot: 'bg-success',
  },
} as const;

type TierName = keyof typeof TIER_STYLE;

function tierStyle(tier?: string): (typeof TIER_STYLE)[TierName] {
  return TIER_STYLE[(tier?.toLowerCase() as TierName) in TIER_STYLE ? (tier!.toLowerCase() as TierName) : 'gold'];
}

/** Circular completion ring used in the overview hero. */
function CompletionRing({ percent, earned, total }: { percent: number; earned: number; total: number }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clampPercent(percent) / 100);

  return (
    <div className="relative flex h-[108px] w-[108px] shrink-0 items-center justify-center">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth="7" className="text-sidebar-line" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="text-accent transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[24px] font-bold leading-none tabular-nums text-sidebar-ink">{earned}</span>
        <span className="mt-0.5 text-[10.5px] font-medium tabular-nums text-sidebar-sub">of {total}</span>
      </div>
    </div>
  );
}

function earnedLabel(value?: string | null): string | null {
  if (!value) return null;
  const day = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? formatRelativeDay(day) : null;
}

function lockedPercent(badge: Achievement): number {
  if (badge.progressPercent != null && Number.isFinite(badge.progressPercent)) {
    return clampPercent(badge.progressPercent);
  }
  if (badge.threshold && badge.progress != null) {
    return clampPercent((badge.progress / badge.threshold) * 100);
  }
  return 0;
}

function matchesTier(badge: Achievement, tier: TierFilter): boolean {
  return tier === 'all' || (badge.tier ?? '').toLowerCase() === tier;
}

/* ------------------------------------------------------------------- cards */

function EarnedBadge({ badge }: { badge: Achievement }) {
  const style = tierStyle(badge.tier);
  const date = earnedLabel(badge.earnedAt);

  return (
    <Card className="group relative h-full overflow-hidden p-3.5 transition-shadow hover:shadow-[0_14px_30px_-24px_rgba(16,38,26,0.55)]">
      <span className={`absolute top-0 right-0 left-0 h-[3px] ${style.accent}`} aria-hidden="true" />
      <div className="flex items-start gap-3">
        <div className="relative shrink-0">
          <span
            className={`flex h-11 w-11 items-center justify-center rounded-full ring-1 ${style.medal}`}
          >
            <BadgeIcon icon={badge.icon} className="h-5 w-5" />
          </span>
          <span className="absolute -right-0.5 -bottom-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-brand text-on-brand ring-2 ring-surface">
            <CheckIcon className="h-3 w-3" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <Pill tone={style.pill} className="!px-2 !py-0 !text-[10.5px]">
              +{formatNumber(badge.points)} pts
            </Pill>
            <span className="text-[10px] font-bold tracking-[0.1em] text-mute uppercase">
              {formatEnumLabel(badge.tier)}
            </span>
          </div>
          <h3 className="mt-1.5 truncate text-[13.5px] font-bold text-ink">{badge.title}</h3>
        </div>
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed text-sub">{badge.description}</p>
      <div className="mt-3 flex items-center gap-2 border-t border-line/70 pt-2 text-[10.5px] text-mute">
        {date ? (
          <span className="inline-flex items-center gap-1">
            <CalendarIcon className="h-3 w-3" />
            {date}
          </span>
        ) : (
          <span>Unlocked</span>
        )}
        {badge.category ? (
          <span className="ml-auto inline-flex items-center gap-1 rounded-md bg-alt px-1.5 py-0.5 font-medium">
            {formatEnumLabel(badge.category)}
          </span>
        ) : null}
      </div>
    </Card>
  );
}

function LockedBadge({ badge, highlight = false }: { badge: Achievement; highlight?: boolean }) {
  const style = tierStyle(badge.tier);
  const percent = lockedPercent(badge);
  const hasFraction = badge.progress != null && badge.threshold != null;

  return (
    <Card
      className={`h-full p-3.5 ${highlight ? 'ring-1 ring-brand/35' : ''}`}
    >
      <div className="flex items-start gap-3">
        <div className="relative shrink-0">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-alt text-mute ring-1 ring-line">
            <BadgeIcon icon={badge.icon} className="h-5 w-5 opacity-70" />
          </span>
          <span className="absolute -right-0.5 -bottom-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-surface text-mute ring-1 ring-line">
            <LockIcon className="h-2.5 w-2.5" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <Pill tone="neutral" className="!px-2 !py-0 !text-[10.5px]">
              +{formatNumber(badge.points)} pts
            </Pill>
            <span className="text-[10px] font-bold tracking-[0.1em] text-mute uppercase">
              {formatEnumLabel(badge.tier)}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            {highlight ? (
              <Pill tone="brand" className="!px-1.5 !py-0 !text-[9.5px] uppercase">
                Next up
              </Pill>
            ) : null}
            <h3 className="truncate text-[13.5px] font-bold text-ink">{badge.title}</h3>
          </div>
        </div>
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed text-sub">{badge.description}</p>
      <div className="mt-3 border-t border-line/70 pt-2.5">
        <ProgressBar percent={percent} tone={style.bar} height="h-1.5" />
        <div className="mt-1.5 flex items-center justify-between gap-3 text-[10.5px] text-mute">
          {hasFraction ? (
            <span className="tabular-nums">
              {formatNumber(badge.progress)} / {formatNumber(badge.threshold)}
            </span>
          ) : (
            <span>{badge.category ? formatEnumLabel(badge.category) : 'Not started'}</span>
          )}
          <span className="font-semibold tabular-nums text-sub">{formatPercent(percent)}</span>
        </div>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------- page */

export default function AchievementsPage() {
  usePageTitle('Achievements');
  const toast = useToast();

  const [tier, setTier] = useState<TierFilter>('all');
  const [checking, setChecking] = useState(false);

  const list = useApiQuery<AchievementList>(() => achievementApi.list(), []);
  const summary = useApiQuery<AchievementSummary>(() => achievementApi.summary(), []);

  async function checkForNew() {
    if (checking) return;
    setChecking(true);
    try {
      const result = await achievementApi.evaluate();
      if (result.count > 0) {
        toast.success(`${result.count} new badge${result.count === 1 ? '' : 's'} unlocked!`);
      } else {
        toast.push({ title: 'Nothing new yet', tone: 'info' });
      }
      list.refetch();
      summary.refetch();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'Could not check for new badges.');
    } finally {
      setChecking(false);
    }
  }

  if (list.isLoading && !list.data) {
    return (
      <PageBody className="space-y-3.5">
        <div className="card h-32" />
        <SkeletonList rows={4} />
      </PageBody>
    );
  }

  if (list.error && !list.data) {
    return (
      <PageBody>
        <ErrorState error={list.error} onRetry={list.refetch} />
      </PageBody>
    );
  }

  if (!list.data) return null;

  const allEarned = list.data.earned;
  const allLocked = list.data.locked;
  const totalCount = allEarned.length + allLocked.length;
  const completionPercent = totalCount > 0 ? clampPercent((allEarned.length / totalCount) * 100) : 0;

  // Closest locked milestone — surfaced once at the top of the catalogue.
  const nextUp = [...allLocked]
    .filter((b) => lockedPercent(b) > 0)
    .sort((a, b) => lockedPercent(b) - lockedPercent(a))[0];

  const earned = allEarned.filter((badge) => matchesTier(badge, tier));
  const locked = allLocked.filter((badge) => matchesTier(badge, tier));
  const tierCounts = Object.fromEntries(
    TIERS.map((value) => [
      value,
      value === 'all'
        ? totalCount
        : [...allEarned, ...allLocked].filter((b) => (b.tier ?? '').toLowerCase() === value).length,
    ]),
  );

  return (
    <PageBody className="space-y-4">
      {/* ---------------------------------------------------------- header */}
      <FadeIn className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold tracking-[0.16em] text-brand-strong uppercase">
            Milestones · {formatNumber(summary.data?.totalCount ?? totalCount)} badges
          </p>
          <h1 className="mt-0.5 text-[22px] font-bold tracking-tight text-ink">Achievements</h1>
          <p className="text-[12px] text-sub">
            Earn badges automatically as you work out, log meals and build streaks.
          </p>
        </div>
        <Button variant="secondary" size="sm" loading={checking} onClick={() => void checkForNew()}>
          <RefreshIcon className="h-3.5 w-3.5" />
          Check for new badges
        </Button>
      </FadeIn>

      {/* ------------------------------------------------------------ hero */}
      <FadeIn delay={0.02}>
        <div className="relative overflow-hidden rounded-xl bg-sidebar p-4 text-sidebar-ink sm:p-5">
          <div className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-brand/15 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-wrap items-center gap-5 sm:gap-7">
            <CompletionRing percent={completionPercent} earned={allEarned.length} total={totalCount} />

            <div className="grid min-w-[220px] flex-1 grid-cols-2 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-bold tracking-[0.12em] text-sidebar-sub uppercase">Points</p>
                <p className="mt-1 flex items-center gap-1.5 text-[22px] font-bold leading-none tabular-nums">
                  <TrophyIcon className="h-4 w-4 text-accent" />
                  {formatNumber(list.data.totalPoints)}
                </p>
                <p className="mt-1 text-[11px] text-sidebar-sub">from achievements</p>
              </div>
              <div className="border-l border-sidebar-line pl-4">
                <p className="text-[10px] font-bold tracking-[0.12em] text-sidebar-sub uppercase">Completion</p>
                <p className="mt-1 text-[22px] font-bold leading-none tabular-nums text-accent">
                  {formatPercent(completionPercent)}
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sidebar-line">
                  <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${completionPercent}%` }} />
                </div>
              </div>
              <div className="col-span-2 border-t border-sidebar-line pt-3 sm:col-span-1 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                <p className="text-[10px] font-bold tracking-[0.12em] text-sidebar-sub uppercase">By tier</p>
                <div className="mt-1.5 space-y-1">
                  {(['bronze', 'silver', 'gold', 'platinum'] as const).map((name) => {
                    const group = [...allEarned, ...allLocked].filter((b) => (b.tier ?? '').toLowerCase() === name);
                    const got = allEarned.filter((b) => (b.tier ?? '').toLowerCase() === name).length;
                    return (
                      <div key={name} className="flex items-center gap-2 text-[11px] text-sidebar-sub">
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${TIER_STYLE[name].dot}`} />
                        <span className="capitalize">{name}</span>
                        <span className="ml-auto font-semibold tabular-nums text-sidebar-ink">
                          {got}/{group.length}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </FadeIn>

      {/* ---------------------------------------------------- tier filters */}
      <FadeIn delay={0.04} className="flex flex-wrap items-center gap-1.5">
        {TIERS.map((value) => (
          <Chip key={value} active={tier === value} onClick={() => setTier(value)}>
            {value === 'all' ? 'All' : formatEnumLabel(value)}
            <span className="ml-1 text-[10px] opacity-70 tabular-nums">{tierCounts[value]}</span>
          </Chip>
        ))}
        <span className="ml-auto text-[11.5px] text-mute tabular-nums">
          {earned.length} earned · {locked.length} to go
        </span>
      </FadeIn>

      {/* -------------------------------------------------- next milestone */}
      {nextUp && tier === 'all' ? (
        <FadeIn delay={0.05}>
          <Card className="flex flex-wrap items-center gap-3 border-brand/25 bg-brand-soft/50 p-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-brand ring-1 ring-brand/25">
              <BadgeIcon icon={nextUp.icon} className="h-5 w-5" />
            </span>
            <div className="min-w-[180px] flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold tracking-[0.12em] text-brand-strong uppercase">
                  Next milestone
                </span>
                <Pill tone="brand" className="!px-1.5 !py-0 !text-[10px]">
                  +{formatNumber(nextUp.points)} pts
                </Pill>
              </div>
              <p className="mt-0.5 text-[13px] font-bold text-ink">{nextUp.title}</p>
              <p className="text-[11.5px] text-sub">{nextUp.description}</p>
            </div>
            <div className="w-full sm:w-40">
              <ProgressBar percent={lockedPercent(nextUp)} tone={tierStyle(nextUp.tier).bar} height="h-1.5" />
              <p className="mt-1 text-right text-[11px] font-semibold tabular-nums text-sub">
                {formatPercent(lockedPercent(nextUp))}
              </p>
            </div>
          </Card>
        </FadeIn>
      ) : null}

      {/* ---------------------------------------------------------- earned */}
      <section>
        <div className="mb-2.5 flex items-end justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-success-soft text-success">
              <CheckIcon className="h-3.5 w-3.5" />
            </span>
            <h2 className="text-[14px] font-bold tracking-tight text-ink">Earned</h2>
          </div>
          <span className="text-[11.5px] text-mute tabular-nums">
            {earned.length} badge{earned.length === 1 ? '' : 's'}
          </span>
        </div>

        {earned.length === 0 ? (
          <EmptyState
            title={tier === 'all' ? 'No badges yet' : `No ${formatEnumLabel(tier)} badges yet`}
            message="Finish a workout, keep a streak or log a meal — the first one is close."
            icon={<TrophyIcon className="h-5 w-5" />}
          />
        ) : (
          <Stagger className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {earned.map((badge) => (
              <StaggerItem key={badge.key}>
                <EarnedBadge badge={badge} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>

      {/* ---------------------------------------------------- still to earn */}
      <section>
        <div className="mb-2.5 flex items-end justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-alt text-mute">
              <LockIcon className="h-3.5 w-3.5" />
            </span>
            <h2 className="text-[14px] font-bold tracking-tight text-ink">Still to earn</h2>
          </div>
          <span className="text-[11.5px] text-mute tabular-nums">
            {locked.length} badge{locked.length === 1 ? '' : 's'}
          </span>
        </div>

        {locked.length === 0 ? (
          <EmptyState
            title="Everything is unlocked"
            message="You have cleared this part of the catalogue — new badges show up as the app grows."
            icon={<TrophyIcon className="h-5 w-5" />}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {locked.map((badge) => (
              <LockedBadge key={badge.key} badge={badge} highlight={badge.key === nextUp?.key} />
            ))}
          </div>
        )}
      </section>

      <FadeIn delay={0.12} className="flex items-center justify-center gap-1.5 pb-2 text-[11px] text-mute">
        <InfoIcon className="h-3.5 w-3.5" />
        <span>Badges re-check automatically after workouts, logs and streak updates.</span>
      </FadeIn>

      {list.isRefreshing ? (
        <span className="sr-only" aria-live="polite">
          Refreshing
        </span>
      ) : null}
    </PageBody>
  );
}
