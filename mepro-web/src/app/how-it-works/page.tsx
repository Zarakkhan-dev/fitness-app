'use client';

import Link from 'next/link';

import { Button, Card, Pill } from '@/components/ui';
import { PublicPage, PublicPageHero } from '@/components/public-chrome';
import { FadeIn } from '@/components/motion';
import {
  CameraIcon,
  CheckIcon,
  ChevronRightIcon,
  ShieldIcon,
  SparkIcon,
} from '@/components/icons';

const FLOW = [
  {
    step: '01',
    title: 'Describe or photograph a meal',
    body: 'Type an item like "grilled chicken bowl" or upload a photo in AI Studio. Images are resized in the browser before they leave your device.',
    icon: CameraIcon,
    detail: 'POST /api/ai/food/analyze',
  },
  {
    step: '02',
    title: 'Local models do the reading',
    body: 'For photos, the Food101 ConvNeXt vision model names the dish. MiniLM embeddings rank the live food catalogue, and DeBERTa zero-shot interprets tags and goals.',
    icon: SparkIcon,
    detail: 'Xenova · ONNX · CPU',
  },
  {
    step: '03',
    title: 'Review & log in one tap',
    body: 'See calories, protein, carbs, fat, fibre, a confidence score and alternate matches. Pick your serving and log it to your day.',
    icon: CheckIcon,
    detail: 'One-tap meal log',
  },
  {
    step: '04',
    title: 'Generate & monitor your plan',
    body: 'Give your stats once. MEPro calculates Mifflin-St Jeor targets, builds four meals from real catalogue foods, syncs your profile targets and tracks progress live.',
    icon: ShieldIcon,
    detail: 'POST /api/ai/diet-plan',
  },
];

export default function HowItWorksPage() {
  return (
    <PublicPage title="How it works">
      <PublicPageHero
        eyebrow="Under the hood"
        title="Four steps from a meal to a monitored plan."
        description="No prompts to engineer and no API keys to buy. Here is exactly what happens each time you analyze food or generate a diet plan."
      />

      <section className="mx-auto w-full max-w-[1160px] px-4 py-10 sm:px-6 sm:py-12">
        <FadeIn>
          <Card className="overflow-hidden border-brand/20 bg-[linear-gradient(120deg,var(--c-brand-soft),var(--c-accent-soft))] p-5 sm:p-6">
            <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] text-accent-ink uppercase dark:text-accent">
              <ShieldIcon className="h-3.5 w-3.5" /> Model stack
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {[
                { name: 'juan1211/pratos-convnext-tiny-food101', role: 'Photo dish recognition · ~34 MB quantised' },
                { name: 'Xenova/all-MiniLM-L6-v2', role: 'Semantic food & catalogue matching' },
                { name: 'Xenova/nli-deberta-v3-xsmall', role: 'Zero-shot goal & tag classification' },
              ].map((model) => (
                <div key={model.name} className="rounded-xl border border-line bg-surface/90 p-3.5">
                  <p className="break-all font-mono text-[11px] font-bold text-brand">{model.name}</p>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-sub">{model.role}</p>
                </div>
              ))}
            </div>
          </Card>
        </FadeIn>

        <div className="mt-7 space-y-3">
          {FLOW.map((item, index) => {
            const Icon = item.icon;
            return (
              <FadeIn key={item.step} delay={index * 0.04}>
                <Card className="grid items-center gap-4 p-4 sm:grid-cols-[56px_1fr_auto] sm:p-5">
                  <div className="flex items-center gap-3">
                    <span className="text-[24px] leading-none font-bold text-brand/25">{item.step}</span>
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand sm:hidden">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <div>
                    <h2 className="text-[14px] font-bold text-ink">{item.title}</h2>
                    <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-sub">{item.body}</p>
                  </div>
                  <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                    <span className="hidden grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand sm:grid">
                      <Icon className="h-4 w-4" />
                    </span>
                    <Pill tone="neutral" className="!font-mono !text-[10px]">{item.detail}</Pill>
                  </div>
                </Card>
              </FadeIn>
            );
          })}
        </div>

        <FadeIn className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[linear-gradient(120deg,#10231a,#1a4131)] px-6 py-7 text-white">
            <div>
              <h2 className="text-[19px] font-bold tracking-tight">Ready to try it with your own meals?</h2>
              <p className="mt-1 text-[12.5px] text-white/75">One page for photo analysis, diet planning and live monitoring.</p>
            </div>
            <Link href="/smart">
              <Button className="!bg-[#b6e873] !text-[#10210c]">
                Open AI Studio <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </FadeIn>
      </section>
    </PublicPage>
  );
}
