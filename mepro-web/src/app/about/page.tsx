'use client';

import Link from 'next/link';

import { Button, Card } from '@/components/ui';
import { PublicPage, PublicPageHero } from '@/components/public-chrome';
import { FadeIn, Stagger, StaggerItem } from '@/components/motion';
import {
  BoltIcon,
  ChevronRightIcon,
  HeartIcon,
  LeafIcon,
  ShieldIcon,
  SparkIcon,
} from '@/components/icons';

const VALUES = [
  {
    icon: ShieldIcon,
    title: 'Private by default',
    body: 'Inference runs on local Xenova models instead of sending your meals to a paid third-party API. Your data stays inside your workspace.',
  },
  {
    icon: SparkIcon,
    title: 'Grounded, not hallucinated',
    body: 'Every calorie, macro and meal suggestion is tied to a real food in the catalogue — never invented numbers from a chat prompt.',
  },
  {
    icon: LeafIcon,
    title: 'Calm and minimal',
    body: 'A compact, readable interface that gets out of the way. Log in seconds, see your day at a glance, and keep your streak alive.',
  },
  {
    icon: HeartIcon,
    title: 'Built for real routines',
    body: 'Workouts, yoga, hydration, weight and meals share one timeline so progress is honest instead of scattered across five apps.',
  },
];

export default function AboutPage() {
  return (
    <PublicPage title="About us">
      <PublicPageHero
        eyebrow="About MEPro"
        title="A quieter, smarter way to stay on track."
        description="MEPro started with a simple frustration: nutrition apps either ask you to type everything by hand or hand your data to a black-box service. We built the third option."
      />

      <section className="mx-auto w-full max-w-[1160px] px-4 py-10 sm:px-6 sm:py-12">
        <FadeIn>
          <div className="grid items-center gap-8 rounded-[18px] border border-line bg-surface p-6 sm:p-9 md:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] text-accent-ink uppercase dark:text-accent">Our idea</p>
              <h2 className="mt-2 text-[24px] leading-tight font-bold tracking-tight text-ink sm:text-[28px]">
                Intelligence should live close to your data.
              </h2>
              <p className="mt-3 text-[13px] leading-[1.75] text-sub">
                MEPro pairs a compact, fast dashboard with three small on-device models: a vision model that
                recognises dishes from photos, an embedding model that matches them to real catalogue nutrition,
                and a zero-shot classifier that reads goals and dietary cues. Together they turn a photo or a
                sentence into an accurate log entry and a complete daily plan.
              </p>
              <p className="mt-3 text-[13px] leading-[1.75] text-sub">
                No static food table dressed up as AI, no external key to configure, and no noisy ads — just a
                tool that helps you make the next good choice.
              </p>
              <Link href="/how-it-works" className="mt-5 inline-flex items-center gap-1 text-[12.5px] font-bold text-brand hover:underline">
                See how the models work <ChevronRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { value: '3', label: 'Local AI models' },
                { value: '900+', label: 'Catalogue foods' },
                { value: '45', label: 'Days of demo data' },
                { value: '100%', label: 'Key-free setup' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-line bg-canvas p-4">
                  <p className="text-[24px] leading-none font-bold text-brand">{item.value}</p>
                  <p className="mt-1.5 text-[11.5px] text-sub">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>

        <FadeIn className="mt-10 mb-5">
          <p className="text-[10px] font-bold tracking-[0.18em] text-accent-ink uppercase dark:text-accent">What we believe</p>
          <h2 className="mt-1 text-[24px] font-bold tracking-tight text-ink">Four principles, one product</h2>
        </FadeIn>

        <Stagger className="grid gap-3 sm:grid-cols-2">
          {VALUES.map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.title}>
                <Card className="h-full p-5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="mt-3 text-[14px] font-bold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-sub">{item.body}</p>
                </Card>
              </StaggerItem>
            );
          })}
        </Stagger>

        <FadeIn className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[linear-gradient(120deg,#10231a,#1a4131)] px-6 py-7 text-white">
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] text-[#b6e873] uppercase">
                <BoltIcon className="h-3.5 w-3.5" /> Join in
              </p>
              <h2 className="mt-1.5 text-[20px] font-bold tracking-tight">Make the next meal the easy part.</h2>
            </div>
            <div className="flex gap-2">
              <Link href="/register">
                <Button className="!bg-[#b6e873] !text-[#10210c]">Create free account</Button>
              </Link>
              <Link href="/contact">
                <Button variant="ghost" className="!border !border-white/35 !text-white hover:!bg-white/10">
                  Contact us
                </Button>
              </Link>
            </div>
          </div>
        </FadeIn>
      </section>
    </PublicPage>
  );
}
