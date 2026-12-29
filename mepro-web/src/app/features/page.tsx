'use client';

import Link from 'next/link';

import { Button, Card, Pill } from '@/components/ui';
import { PublicPage, PublicPageHero } from '@/components/public-chrome';
import { FadeIn, Stagger, StaggerItem } from '@/components/motion';
import {
  BellIcon,
  CameraIcon,
  ChartIcon,
  ChevronRightIcon,
  DropIcon,
  DumbbellIcon,
  NutritionIcon,
  ScaleIcon,
  SparkIcon,
  TargetIcon,
  TrophyIcon,
  UsersIcon,
} from '@/components/icons';

const GROUPS = [
  {
    title: 'AI Nutrition Studio',
    note: 'All on one page',
    items: [
      {
        icon: CameraIcon,
        title: 'Photo food analysis',
        body: 'Upload or take a photo of any meal. A quantised Food101 ConvNeXt model identifies the dish, and semantic matching maps it to real catalogue nutrition with calories, macros, fibre and a tip.',
        tag: 'Vision model',
      },
      {
        icon: SparkIcon,
        title: 'Auto diet planner',
        body: 'Enter or import your age, weight, height, activity and goal. Mifflin-St Jeor targets drive a four-meal plan assembled from real catalogue foods, then sync your daily calorie and water goals.',
        tag: 'Local AI',
      },
      {
        icon: NutritionIcon,
        title: 'One-tap logging',
        body: 'Accept an AI match or pick an alternative and log straight to your day. Calorie, macro and water bars update immediately.',
        tag: 'Instant',
      },
    ],
  },
  {
    title: 'Training & body',
    note: 'Every session counts',
    items: [
      {
        icon: DumbbellIcon,
        title: 'Workouts',
        body: 'Structured strength, cardio and mobility sessions with live timers, set tracking and automatic volume rollups.',
        tag: 'Live tracking',
      },
      {
        icon: DropIcon,
        title: 'Hydration',
        body: 'Quick 250 ml and 500 ml adds, daily targets, reminders and a full log you can adjust any time.',
        tag: 'Reminders',
      },
      {
        icon: ScaleIcon,
        title: 'Weight trends',
        body: 'Log your weight in one tap and watch the trend alongside your training and nutrition history.',
        tag: 'History',
      },
    ],
  },
  {
    title: 'Progress & community',
    note: 'Stay consistent',
    items: [
      {
        icon: ChartIcon,
        title: 'Progress dashboard',
        body: 'A single daily rollup of calories, macros, hydration, movement and streaks, with weekly charts and goal progress.',
        tag: 'Overview',
      },
      {
        icon: TargetIcon,
        title: 'Goals & achievements',
        body: 'Set measurable goals and unlock milestones as your streaks and totals climb.',
        tag: 'Milestones',
      },
      {
        icon: BellIcon,
        title: 'Smart notifications',
        body: 'A live dropdown in the header surfaces your top updates, with a full notifications page one click away.',
        tag: 'Top updates',
      },
      {
        icon: TrophyIcon,
        title: 'AI coach',
        body: 'Ask questions grounded in your own logged history and get recommendations backed by the local model.',
        tag: 'On-device',
      },
      {
        icon: UsersIcon,
        title: 'Community feed',
        body: 'Share wins, follow along and cheer on other members without leaving the app.',
        tag: 'Social',
      },
    ],
  },
];

export default function FeaturesPage() {
  return (
    <PublicPage title="Features">
      <PublicPageHero
        eyebrow="Capabilities"
        title="Everything in one compact workspace."
        description="From recognising a meal in a photo to monitoring your week, MEPro keeps the whole loop connected — with local AI at the centre."
      />

      <section className="mx-auto w-full max-w-[1160px] space-y-10 px-4 py-10 sm:px-6 sm:py-12">
        {GROUPS.map((group) => (
          <div key={group.title}>
            <FadeIn className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] text-accent-ink uppercase dark:text-accent">{group.note}</p>
                <h2 className="mt-1 text-[22px] font-bold tracking-tight text-ink">{group.title}</h2>
              </div>
            </FadeIn>
            <Stagger className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <StaggerItem key={item.title}>
                    <Card className="flex h-full flex-col p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                          <Icon className="h-4 w-4" />
                        </span>
                        <Pill tone="neutral" className="!text-[10px]">{item.tag}</Pill>
                      </div>
                      <h3 className="mt-3.5 text-[14px] font-bold text-ink">{item.title}</h3>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-sub">{item.body}</p>
                    </Card>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        ))}

        <FadeIn>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand/25 bg-brand-soft/60 px-6 py-6">
            <div>
              <h2 className="text-[17px] font-bold text-ink">Want to see it in action?</h2>
              <p className="mt-1 text-[12.5px] text-sub">The demo profile comes preloaded with 45 days of real-looking history.</p>
            </div>
            <Link href="/login">
              <Button size="sm"><SparkIcon className="h-3.5 w-3.5" /> Explore demo <ChevronRightIcon className="h-3.5 w-3.5" /></Button>
            </Link>
          </div>
        </FadeIn>
      </section>
    </PublicPage>
  );
}
