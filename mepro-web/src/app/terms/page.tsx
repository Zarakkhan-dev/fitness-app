'use client';

import Link from 'next/link';

import { Card } from '@/components/ui';
import { PublicPage, PublicPageHero } from '@/components/public-chrome';
import { FadeIn } from '@/components/motion';

const SECTIONS = [
  {
    heading: 'Using MEPro',
    body: 'Create an account to use the full workspace, or explore the seeded demo profile. You are responsible for keeping your credentials safe and for the accuracy of the profile details you enter.',
  },
  {
    heading: 'Estimates, not medical advice',
    body: 'Calories, macros, water targets and diet plans are automated estimates generated from a food catalogue and your profile. They are for general wellness only and are not medical advice, diagnosis or treatment.',
  },
  {
    heading: 'Community conduct',
    body: 'Be respectful in posts and comments. Do not upload harmful, abusive, or misleading content, and do not attempt to scrape or disrupt the service.',
  },
  {
    heading: 'Your content',
    body: 'You keep ownership of the meals, photos and logs you submit. You grant MEPro the limited right to process them in order to provide analysis, recommendations and the features you use.',
  },
  {
    heading: 'Changes & termination',
    body: 'We may update the service or these terms as the product evolves. You can stop using MEPro at any time and request account deletion by contacting us.',
  },
];

export default function TermsPage() {
  return (
    <PublicPage title="Terms of use">
      <PublicPageHero
        eyebrow="Legal"
        title="Terms of use"
        description="The short version of the rules for using MEPro safely and fairly."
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
          Need clarification? <Link href="/contact" className="font-semibold text-brand hover:underline">Get in touch</Link> or read our{' '}
          <Link href="/privacy" className="font-semibold text-brand hover:underline">privacy policy</Link>.
        </p>
      </section>
    </PublicPage>
  );
}
