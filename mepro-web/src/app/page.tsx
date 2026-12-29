'use client';

/** Public landing page — editorial "Forest & Mint" layout, 1160px measured width. */

import Link from 'next/link';
import { motion } from 'framer-motion';

import { useAuth } from '@/providers/auth-provider';
import { Avatar, Button, Card, Pill, ProgressBar } from '@/components/ui';
import { ProgressRing, TrendChart } from '@/components/charts';
import { FadeIn, Stagger, StaggerItem } from '@/components/motion';
import { CookieConsent } from '@/components/cookie-consent';
import { PublicFooter, PublicHeader } from '@/components/public-chrome';
import {
  BoltIcon,
  CameraIcon,
  ChartIcon,
  CheckIcon,
  ChevronRightIcon,
  DropIcon,
  DumbbellIcon,
  FireIcon,
  HomeIcon,
  NutritionIcon,
  ShieldIcon,
  SparkIcon,
} from '@/components/icons';

const BENTO = [
  {
    icon: CameraIcon,
    tag: '01 · Vision',
    title: 'Point. Shoot. Know.',
    body: 'A photo becomes calories, protein, carbs, fat and a practical tip — recognised by a local ConvNeXt vision model trained on Food101.',
    span: 'md:col-span-2',
  },
  {
    icon: SparkIcon,
    tag: '02 · Planning',
    title: 'An actual diet plan, made for you',
    body: 'Your stats set the targets. Semantic search picks real foods from the catalogue for every meal and syncs them to your dashboard.',
    span: 'md:col-span-2',
  },
  {
    icon: DumbbellIcon,
    tag: '03 · Training',
    title: 'Workouts & yoga',
    body: 'Guided strength, cardio and mobility sessions with live timers and history.',
    span: '',
  },
  {
    icon: NutritionIcon,
    tag: '04 · Logging',
    title: 'One-tap meal logs',
    body: 'Search 900+ foods or accept an AI match and log it without leaving the page.',
    span: '',
  },
  {
    icon: DropIcon,
    tag: '05 · Recovery',
    title: 'Hydration & weight',
    body: 'Gentle reminders, water targets and weight trends in one glance.',
    span: '',
  },
  {
    icon: ChartIcon,
    tag: '06 · Progress',
    title: 'See the whole week',
    body: 'Streaks, charts, goals and an on-device coach grounded in your own data.',
    span: '',
  },
];

const STEPS = [
  { step: '01', title: 'Share your profile', body: 'Age, weight, height, activity and goal — or pull them straight from your account.' },
  { step: '02', title: 'Analyze or generate', body: 'Describe a meal, upload a photo, or build a full four-meal plan from your targets.' },
  { step: '03', title: 'Log & monitor', body: 'Every tap updates live calorie, macro and water bars against your AI plan.' },
];

const STATS = [
  { value: '900+', label: 'Foods in catalogue' },
  { value: '3', label: 'On-device AI models' },
  { value: '0', label: 'External API keys' },
  { value: '45 days', label: 'Demo history' },
];

export default function LandingPage() {
  const { status, user } = useAuth();
  const signedIn = status === 'authenticated';

  return (
    <div className="landing-page flex min-h-dvh flex-col bg-canvas">
      <PublicHeader />

      {/* ------------------------------------------------------------- hero */}
      <section className="mx-auto w-full max-w-[1160px] px-4 pt-5 sm:px-6 sm:pt-7">
        <div className="relative overflow-hidden rounded-[20px] bg-[linear-gradient(125deg,#0e2118_0%,#16382a_56%,#12463f_100%)] text-white shadow-[0_30px_70px_-48px_rgba(6,28,18,0.9)]">
          {/* faint drafting grid + glow */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.13]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(182,232,115,.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(182,232,115,.45) 1px, transparent 1px)',
              backgroundSize: '42px 42px',
              maskImage: 'radial-gradient(ellipse at 72% 42%, black, transparent 68%)',
            }}
          />
          <div
            className="pointer-events-none absolute -top-24 right-10 h-72 w-72 rounded-full opacity-35 blur-3xl"
            style={{ background: 'radial-gradient(circle, #b6e873, transparent 68%)' }}
          />

          <div className="relative grid gap-8 px-6 py-10 sm:px-9 sm:py-12 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-10 lg:px-12 lg:py-14">
            <FadeIn>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#b6e873]/35 bg-[#b6e873]/10 px-3 py-1 text-[10.5px] font-bold tracking-[0.14em] text-[#d3f3a2] uppercase">
                <BoltIcon className="h-3.5 w-3.5" />
                AI-native fitness workspace
              </div>

              <h1 className="mt-5 max-w-[16ch] text-[34px] leading-[1.06] font-bold tracking-[-0.045em] sm:text-[46px] lg:text-[50px]">
                Know your food. <span className="text-[#b6e873]">Own your plan.</span>
              </h1>

              <p className="mt-4 max-w-[52ch] text-[13.5px] leading-[1.7] text-white/75 sm:text-[14px]">
                Photograph a meal or type its name for instant calories and macros. Generate a complete diet plan
                from your own profile, then log and monitor everything on one calm, minimal dashboard.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                {signedIn ? (
                  <Link href="/dashboard">
                    <Button className="!h-10 !bg-[#b6e873] !px-5 !text-[#10210c] hover:!brightness-105">
                      <HomeIcon className="h-4 w-4" />
                      Go to Dashboard
                    </Button>
                  </Link>
                ) : (
                  <Link href="/register">
                    <Button className="!h-10 !bg-[#b6e873] !px-5 !text-[#10210c] hover:!brightness-105">
                      Start free
                      <ChevronRightIcon className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
                <Link
                  href={signedIn ? '/smart' : '/login'}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/30 px-5 text-[12.5px] font-semibold text-white transition hover:bg-white/10"
                >
                  {signedIn ? 'Open AI Studio' : 'Explore the demo'}
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/15 pt-5 text-[11.5px] text-white/65">
                <span className="inline-flex items-center gap-1.5"><CheckIcon className="h-3.5 w-3.5 text-[#b6e873]" /> No API key needed</span>
                <span className="inline-flex items-center gap-1.5"><CheckIcon className="h-3.5 w-3.5 text-[#b6e873]" /> On-device Xenova models</span>
                <span className="inline-flex items-center gap-1.5"><CheckIcon className="h-3.5 w-3.5 text-[#b6e873]" /> Live target monitoring</span>
              </div>
            </FadeIn>

            {/* compact live-preview collage */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="relative mx-auto w-full max-w-[420px]"
            >
              <div className="rounded-2xl border border-white/15 bg-[#f8faf8] p-4 text-[#141e18] shadow-[0_28px_60px_-32px_rgba(0,0,0,0.7)]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Avatar name={signedIn && user?.name ? user.name : 'Aarav Sharma'} size={28} />
                    <div>
                      <p className="text-[11.5px] leading-tight font-bold">
                        {signedIn && user?.name ? user.name : 'Aarav Sharma'}
                      </p>
                      <p className="flex items-center gap-1 text-[10px] text-[#4c5a51]">
                        <FireIcon className="h-3 w-3 text-[#a36a1c]" /> 12-day streak
                      </p>
                    </div>
                  </div>
                  <Pill tone="success" className="!bg-[#e3f3ec] !text-[#1d7a59] !text-[10px]">On track</Pill>
                </div>

                <div className="mt-3.5 flex items-center gap-4 rounded-xl border border-[#e1e8e3] bg-white p-3">
                  <ProgressRing percent={72} size={76} thickness={8}>
                    <div>
                      <p className="text-[13px] leading-none font-bold">1,640</p>
                      <p className="mt-0.5 text-[8.5px] text-[#7a887f]">of 2,280</p>
                    </div>
                  </ProgressRing>
                  <div className="flex-1 space-y-2">
                    {[
                      { label: 'Protein', text: '128 / 165 g', percent: 78, tone: 'brand' as const },
                      { label: 'Water', text: '1.75 / 2.5 L', percent: 70, tone: 'info' as const },
                    ].map((row) => (
                      <div key={row.label}>
                        <div className="mb-1 flex justify-between text-[10px]">
                          <span className="text-[#4c5a51]">{row.label}</span>
                          <span className="font-semibold">{row.text}</span>
                        </div>
                        <ProgressBar percent={row.percent} tone={row.tone} height="h-1.5" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-[#e1e8e3] bg-white p-2.5">
                    <p className="mb-1 text-[9px] font-bold tracking-wider text-[#7a887f] uppercase">This week</p>
                    <TrendChart
                      points={[
                        { label: 'M', value: 68 }, { label: 'T', value: 74 },
                        { label: 'W', value: 71 }, { label: 'T', value: 82 },
                        { label: 'F', value: 79 }, { label: 'S', value: 88 }, { label: 'S', value: 92 },
                      ]}
                      height={56}
                      unit="%"
                      className="border-0 p-0"
                    />
                  </div>
                  <div className="rounded-xl border border-[#b6e873]/45 bg-[#eef7e4] p-2.5">
                    <p className="flex items-center gap-1 text-[9px] font-bold tracking-wider text-[#356314] uppercase">
                      <SparkIcon className="h-3 w-3" /> AI result
                    </p>
                    <p className="mt-1.5 text-[11.5px] font-bold text-[#141e18]">Grilled chicken bowl</p>
                    <p className="mt-1 text-[10px] leading-snug text-[#4c5a51]">
                      430 kcal · 38g protein · 41g carbs
                    </p>
                  </div>
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.45, type: 'spring', stiffness: 240, damping: 22 }}
                className="card absolute -bottom-4 -left-4 hidden items-center gap-2 px-3 py-2 sm:flex"
              >
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-soft text-brand">
                  <CameraIcon className="h-3.5 w-3.5" />
                </span>
                <span className="text-[11px] font-semibold text-ink">Photo analyzed · 430 kcal</span>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- stat ribbon */}
      <section className="mx-auto w-full max-w-[1160px] px-4 sm:px-6">
        <div className="mt-4 grid grid-cols-2 divide-y divide-line rounded-xl border border-line bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {STATS.map((item) => (
            <div key={item.label} className="px-4 py-3.5 sm:px-5">
              <p className="text-[20px] leading-none font-bold tracking-tight text-brand">{item.value}</p>
              <p className="mt-1 text-[11px] text-mute">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* -------------------------------------------------------- bento grid */}
      <section className="mx-auto w-full max-w-[1160px] px-4 py-12 sm:px-6 sm:py-14">
        <FadeIn className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.18em] text-accent-ink uppercase dark:text-accent">What you get</p>
            <h2 className="mt-1.5 text-[26px] leading-tight font-bold tracking-tight text-ink sm:text-[32px]">
              One workspace. <span className="text-brand">Every metric that matters.</span>
            </h2>
          </div>
          <Link href="/features" className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand hover:underline">
            Explore all features <ChevronRightIcon className="h-3.5 w-3.5" />
          </Link>
        </FadeIn>

        <Stagger className="grid gap-3 md:grid-cols-3">
          {BENTO.map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.tag} className={item.span}>
                <Card className="relative flex h-full flex-col overflow-hidden p-4 sm:p-5">
                  <div className="flex items-start justify-between">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-[10px] font-bold tracking-[0.14em] text-mute uppercase">{item.tag}</span>
                  </div>
                  <h3 className="mt-4 text-[15px] font-bold tracking-tight text-ink">{item.title}</h3>
                  <p className="mt-1.5 max-w-[54ch] text-[12.5px] leading-relaxed text-sub">{item.body}</p>
                </Card>
              </StaggerItem>
            );
          })}
        </Stagger>
      </section>

      {/* ----------------------------------------------------- how it works */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto w-full max-w-[1160px] px-4 py-12 sm:px-6 sm:py-14">
          <FadeIn className="mb-7">
            <p className="text-[10px] font-bold tracking-[0.18em] text-accent-ink uppercase dark:text-accent">Workflow</p>
            <h2 className="mt-1 text-[24px] font-bold tracking-tight text-ink sm:text-[28px]">From a photo to a tracked week</h2>
          </FadeIn>

          <Stagger className="grid gap-3 md:grid-cols-3" gap={0.08}>
            {STEPS.map((item) => (
              <StaggerItem key={item.step}>
                <div className="relative h-full rounded-xl border border-line bg-canvas p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[28px] leading-none font-bold text-brand/25">{item.step}</span>
                    <span className="h-px flex-1 bg-line mx-3" />
                    <SparkIcon className="h-4 w-4 text-accent" />
                  </div>
                  <h3 className="mt-3 text-[14px] font-bold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-sub">{item.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>

          <div className="mt-6 flex justify-center">
            <Link href="/how-it-works">
              <Button variant="secondary" size="sm">See the full walkthrough</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- privacy USP */}
      <section className="mx-auto w-full max-w-[1160px] px-4 py-12 sm:px-6 sm:py-14">
        <FadeIn>
          <div className="grid items-center gap-7 rounded-[18px] border border-brand/20 bg-[linear-gradient(120deg,var(--c-brand-soft),var(--c-accent-soft))] p-6 sm:p-9 md:grid-cols-[1fr_1.1fr]">
            <div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-surface text-brand shadow-sm">
                <ShieldIcon className="h-5 w-5" />
              </span>
              <p className="mt-4 text-[10px] font-bold tracking-[0.18em] text-accent-ink uppercase">Private by architecture</p>
              <h2 className="mt-1.5 text-[24px] leading-tight font-bold tracking-tight text-ink sm:text-[28px]">
                Your meals stay yours.
              </h2>
              <p className="mt-2.5 text-[13px] leading-relaxed text-sub">
                Food analysis and diet planning run through local Xenova models on the server you control. No third-party
                AI subscription, no external key, and no static food table pretending to be intelligent.
              </p>
              <Link href="/about" className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-bold text-brand hover:underline">
                How MEPro works <ChevronRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                { icon: CameraIcon, title: 'Food101 vision', body: 'Quantised ConvNeXt recognises the dish in your photo.' },
                { icon: SparkIcon, title: 'Semantic matching', body: 'MiniLM maps the dish to live catalogue nutrition.' },
                { icon: BoltIcon, title: 'Zero-shot intent', body: 'DeBERTa reads tags, goals and dietary cues.' },
                { icon: ShieldIcon, title: 'No API key', body: 'Weights download once and run offline in cache.' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="rounded-xl border border-line bg-surface/85 p-3.5">
                    <Icon className="h-4 w-4 text-brand" />
                    <p className="mt-2 text-[12.5px] font-bold text-ink">{item.title}</p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-sub">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </FadeIn>
      </section>

      {/* ------------------------------------------------------------- CTA */}
      <section className="mx-auto w-full max-w-[1160px] px-4 pb-12 sm:px-6 sm:pb-14">
        <FadeIn>
          <div className="relative overflow-hidden rounded-[18px] bg-[linear-gradient(120deg,#10231a,#1a4131 60%,#154b43)] px-6 py-9 text-center sm:px-12 sm:py-11">
            <div
              className="pointer-events-none absolute -top-16 right-0 h-56 w-56 rounded-full opacity-40 blur-3xl"
              style={{ background: 'radial-gradient(circle, #b6e873, transparent 70%)' }}
            />
            <p className="relative text-[10px] font-bold tracking-[0.18em] text-[#b6e873] uppercase">Ready when you are</p>
            <h2 className="relative mt-2 text-[25px] font-bold tracking-tight text-white sm:text-[30px]">
              Start with one meal. Keep going for a year.
            </h2>
            <p className="relative mx-auto mt-2 max-w-xl text-[12.5px] leading-relaxed text-white/75">
              Create your account, or explore the seeded demo profile with 45 days of realistic training and nutrition history.
            </p>
            <div className="relative mt-5 flex flex-wrap items-center justify-center gap-2">
              {signedIn ? (
                <Link href="/dashboard">
                  <Button className="!h-10 !bg-[#b6e873] !px-5 !text-[#10210c]">
                    <HomeIcon className="h-4 w-4" /> Open Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/register">
                    <Button className="!h-10 !bg-[#b6e873] !px-5 !text-[#10210c]">Create free account</Button>
                  </Link>
                  <Link href="/login">
                    <Button variant="ghost" size="md" className="!h-10 !border-white/35 !px-5 !text-white hover:!bg-white/10">
                      Explore the 45-day demo
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </FadeIn>
      </section>

      <PublicFooter />
      <CookieConsent />
    </div>
  );
}
