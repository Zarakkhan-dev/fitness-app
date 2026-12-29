'use client';

/** Contact us — direct channels + a validated message composer. */

import { useState, type FormEvent } from 'react';
import Link from 'next/link';

import { Button, Card, Field, Select, TextArea } from '@/components/ui';
import { PublicPage, PublicPageHero } from '@/components/public-chrome';
import { FadeIn } from '@/components/motion';
import {
  BoltIcon,
  CheckIcon,
  ChevronRightIcon,
  CommentIcon,
  SendIcon,
  ShieldIcon,
  UsersIcon,
} from '@/components/icons';

const CHANNELS = [
  {
    icon: CommentIcon,
    title: 'Product support',
    body: 'Account help, logging questions, or something that looks off.',
    to: 'mailto:support@mepro.app?subject=MEPro%20support',
    action: 'support@mepro.app',
  },
  {
    icon: ShieldIcon,
    title: 'Privacy & data',
    body: 'Questions about local AI models, storage, or deleting your data.',
    to: 'mailto:privacy@mepro.app?subject=MEPro%20privacy',
    action: 'privacy@mepro.app',
  },
  {
    icon: UsersIcon,
    title: 'Partnerships',
    body: 'Gyms, coaches, and nutrition teams building with MEPro.',
    to: 'mailto:hello@mepro.app?subject=MEPro%20partnership',
    action: 'hello@mepro.app',
  },
];

const FAQ = [
  {
    q: 'Do I need an API key to use the AI features?',
    a: 'No. Photo food recognition, food text analysis and diet planning all run through local Xenova models hosted with the app. The first vision call downloads a ~34 MB quantised model once, then it is cached.',
  },
  {
    q: 'How accurate are the calorie estimates?',
    a: 'They are informed estimates grounded in the food catalogue and serving size you choose. MEPro is a wellness tool, not medical advice, diagnosis or treatment.',
  },
  {
    q: 'Can I export or delete my data?',
    a: 'Yes. Your profile page lets you update your details, and you can request a full export or deletion by emailing privacy@mepro.app.',
  },
];

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Product support');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [mailto, setMailto] = useState('');

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (message.trim().length < 10) next.message = 'Tell us a little more (at least 10 characters).';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const subject = `[MEPro] ${topic} — ${name.trim()}`;
    const body = `From: ${name.trim()} <${email.trim()}>\nTopic: ${topic}\n\n${message.trim()}`;
    setMailto(`mailto:support@mepro.app?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
    setSent(true);
  }

  return (
    <PublicPage title="Contact us">
      <PublicPageHero
        eyebrow="Contact"
        title="Talk to a real person."
        description="Questions about your plan, your data, or bringing MEPro to your team? Pick a channel or compose a message below."
      />

      <section className="mx-auto w-full max-w-[1160px] px-4 py-10 sm:px-6 sm:py-12">
        <FadeIn>
          <div className="grid gap-3 md:grid-cols-3">
            {CHANNELS.map((channel) => {
              const Icon = channel.icon;
              return (
                <Card key={channel.title} className="p-4 sm:p-5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h2 className="mt-3 text-[14px] font-bold text-ink">{channel.title}</h2>
                  <p className="mt-1 text-[12px] leading-relaxed text-sub">{channel.body}</p>
                  <a href={channel.to} className="mt-3 inline-flex items-center gap-1 text-[12px] font-bold text-brand hover:underline">
                    {channel.action}
                    <ChevronRightIcon className="h-3.5 w-3.5" />
                  </a>
                </Card>
              );
            })}
          </div>
        </FadeIn>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <FadeIn>
            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <SendIcon className="h-4 w-4 text-brand" />
                <h2 className="text-[15px] font-bold text-ink">Send a message</h2>
              </div>
              <p className="mt-1 text-[12px] text-sub">
                We typically reply within one business day. Submitting opens your email app with everything prefilled.
              </p>

              {sent ? (
                <div className="mt-5 rounded-xl border border-success/30 bg-success-soft p-4">
                  <p className="flex items-center gap-2 text-[13.5px] font-bold text-success">
                    <CheckIcon className="h-4 w-4" />
                    Your message is ready
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-sub">
                    Click the button below to send it from your email app, or write directly to{' '}
                    <a href={mailto} className="font-semibold text-brand underline">support@mepro.app</a>.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href={mailto}>
                      <Button size="sm"><SendIcon className="h-3.5 w-3.5" /> Open email app</Button>
                    </a>
                    <Button variant="secondary" size="sm" onClick={() => { setSent(false); setMessage(''); }}>
                      Write another
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={onSubmit} noValidate className="mt-5 space-y-3.5">
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <Field
                      label="Your name"
                      placeholder="Aarav Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      error={errors.name}
                      required
                    />
                    <Field
                      label="Email address"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      error={errors.email}
                      required
                    />
                  </div>
                  <Select
                    label="What is this about?"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  >
                    <option>Product support</option>
                    <option>AI food analysis &amp; diet plan</option>
                    <option>Privacy &amp; data</option>
                    <option>Partnerships</option>
                    <option>Something else</option>
                  </Select>
                  <TextArea
                    label="Message"
                    rows={5}
                    placeholder="Tell us what you're working on or what needs a hand…"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    error={errors.message}
                    required
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-[11px] text-mute">No spam. We only use your details to reply.</p>
                    <Button type="submit"><SendIcon className="h-3.5 w-3.5" /> Send message</Button>
                  </div>
                </form>
              )}
            </Card>
          </FadeIn>

          <FadeIn delay={0.06}>
            <Card className="p-5 sm:p-6">
              <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] text-accent-ink uppercase dark:text-accent">
                <BoltIcon className="h-3.5 w-3.5" /> Quick answers
              </p>
              <h2 className="mt-1.5 text-[15px] font-bold text-ink">Frequently asked</h2>
              <div className="mt-4 space-y-3">
                {FAQ.map((item) => (
                  <details key={item.q} className="group rounded-xl border border-line bg-alt/40 px-3.5 py-3">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[12.5px] font-bold text-ink">
                      {item.q}
                      <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-brand transition-transform group-open:rotate-90" />
                    </summary>
                    <p className="mt-2 text-[12px] leading-relaxed text-sub">{item.a}</p>
                  </details>
                ))}
              </div>
              <div className="mt-5 rounded-xl border border-brand/20 bg-brand-soft/60 p-3.5">
                <p className="text-[12px] font-bold text-ink">Already have an account?</p>
                <p className="mt-0.5 text-[11.5px] text-sub">Your dashboard is one click away.</p>
                <Link href="/dashboard" className="mt-2 inline-flex items-center gap-1 text-[12px] font-bold text-brand hover:underline">
                  Open Dashboard <ChevronRightIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          </FadeIn>
        </div>
      </section>
    </PublicPage>
  );
}
