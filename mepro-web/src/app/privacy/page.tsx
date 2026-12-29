'use client';

import Link from 'next/link';

import { Card } from '@/components/ui';
import { PublicPage, PublicPageHero } from '@/components/public-chrome';
import { FadeIn } from '@/components/motion';

const SECTIONS = [
  {
    heading: 'What we store',
    body: 'Your account details, profile metrics (age, weight, height, activity, goals), food and workout logs, hydration entries, goals, achievements and notification preferences. This is the data needed to produce your dashboard and personalised plan.',
  },
  {
    heading: 'How AI uses your data',
    body: 'Food photos and text queries are processed by local Xenova models running next to the API — not by an external paid AI service. Model weights are cached on the server. Optional generative coaching is disabled by default.',
  },
  {
    heading: 'Cookies & local storage',
    body: 'Essential storage keeps your session and theme. Optional analytics and personalisation cookies are only used if you accept them on the landing page banner, and you can change that choice at any time.',
  },
  {
    heading: 'Sharing & retention',
    body: 'Community posts are visible according to your chosen visibility. Your private logs are never sold. You can update your profile in-app or request export and deletion via privacy@mepro.app.',
  },
  {
    heading: 'Health disclaimer',
    body: 'MEPro provides nutritional and training estimates for general wellness. It is not medical advice, diagnosis or treatment. Consult a qualified professional before making significant diet or training changes.',
  },
];

export default function PrivacyPage() {
  return (
    <PublicPage title="Privacy policy">
      <PublicPageHero
        eyebrow="Trust & transparency"
        title="Privacy policy"
        description="A plain-language summary of what MEPro stores, why it stores it, and how local AI keeps your information close."
      />
      <section className="mx-auto w-full max-w-[900px] space-y-3 px-4 py-10 sm:px-6 sm:py-12">
        {SECTIONS.map((section, index) => (
          <FadeIn key={section.heading} delay={index * 0.03}>
            <Card className="p-5">
              <p className="text-[10px] font-bold tracking-[0.16em] text-accent-ink uppercase dark:text-accent">
                {String(index + 1).padStart(2, '0')}
              </p>
              <h2 className="mt-1 text-[15px] font-bold text-ink">{section.heading}</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-sub">{section.body}</p>
            </Card>
          </FadeIn>
        ))}
        <p className="pt-2 text-[12px] text-mute">
          Questions about your data? <Link href="/contact" className="font-semibold text-brand hover:underline">Contact our privacy team</Link>.
        </p>
      </section>
    </PublicPage>
  );
}
