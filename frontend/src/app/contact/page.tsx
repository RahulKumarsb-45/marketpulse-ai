'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  HelpCircle,
  Mail,
  MessageSquare,
  Send,
} from 'lucide-react';
import { PublicShell } from '@/components/layout/public-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiClientError } from '@/lib/api-client';
import type { ContactInquiryType } from '@/types/api';

const INQUIRY_OPTIONS: Array<{ value: ContactInquiryType; label: string }> = [
  { value: 'GENERAL', label: 'General Inquiry' },
  { value: 'TECHNICAL_SUPPORT', label: 'Technical Support' },
  { value: 'PRICING_SUBSCRIPTION', label: 'Pricing & Subscription' },
  { value: 'PARTNERSHIP', label: 'Partnership' },
  { value: 'FEATURE_REQUEST', label: 'Feature Request' },
  { value: 'BUG_REPORT', label: 'Bug Report' },
  { value: 'OTHER', label: 'Other' },
];

const CONTACT_FAQS = [
  {
    q: 'How does MarketPulse AI work?',
    a: 'You organize workspaces and business profiles, define products with unit costs, track campaign performance or run simulations, test ideas in the Experiment Lab, and review optional AI diagnostics grounded in your verified metrics.',
  },
  {
    q: 'Is there a free plan?',
    a: 'Yes. The Free plan is ₹0 forever and includes 1 business profile, basic KPIs, basic simulator access, 3 AI Analyst requests/day, 5 report exports/month, and 1 active experiment.',
  },
  {
    q: 'How can I upgrade?',
    a: 'Visit the Pricing page or Account Settings to review Pro and Max plans. Online payment gateway integration is currently marked as configuration-required until a live payment provider is connected.',
  },
  {
    q: 'How are marketing metrics calculated?',
    a: 'Every metric, ratio, financial formula, and statistical test is documented with worked examples and edge cases on the How It’s Calculated page (/methodology).',
  },
  {
    q: 'Can I export reports?',
    a: 'Yes. You can export campaign and analytics CSV reports and print/save PDF summaries from the Investment Simulator within your plan’s monthly export limit.',
  },
  {
    q: 'How can I report a problem?',
    a: 'Select "Bug Report" or "Technical Support" in the contact form on this page and describe the route, steps to reproduce, and expected behaviour.',
  },
];

const CONFIGURED_SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || '';
const CONFIGURED_BUSINESS_EMAIL =
  process.env.NEXT_PUBLIC_BUSINESS_EMAIL?.trim() || '';

export default function ContactPage() {
  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [subject, setSubject] = React.useState('');
  const [inquiryType, setInquiryType] =
    React.useState<ContactInquiryType>('GENERAL');
  const [message, setMessage] = React.useState('');
  const [website, setWebsite] = React.useState(''); // Honeypot

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (fullName.trim().length < 2) {
      setError('Full Name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Subject must be at least 3 characters.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Message must be at least 10 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.contact.submit({
        fullName: fullName.trim(),
        email: email.trim(),
        subject: subject.trim(),
        inquiryType,
        message: message.trim(),
        website,
      });
      setSuccessMsg(res.submission.message);
      setFullName('');
      setEmail('');
      setSubject('');
      setInquiryType('GENERAL');
      setMessage('');
      setWebsite('');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to submit inquiry. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PublicShell>
      <div className="space-y-10">
        {/* Header */}
        <div className="space-y-2 border-b pb-5">
          <Badge variant="outline">Contact</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Contact MarketPulse AI
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            We&apos;re here to help you make better marketing decisions.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Contact Form */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                Send an Inquiry
              </CardTitle>
              <CardDescription>
                Submissions are validated and stored securely in our backend database.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {error && <Alert variant="error">{error}</Alert>}
                {successMsg && <Alert variant="success">{successMsg}</Alert>}

                {/* Honeypot anti-spam field */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="contact-name" label="Full Name" required>
                    <Input
                      id="contact-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      required
                    />
                  </FormField>
                  <FormField id="contact-email" label="Email Address" required>
                    <Input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                    />
                  </FormField>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="contact-subject" label="Subject" required>
                    <Input
                      id="contact-subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Brief summary of your inquiry"
                      required
                    />
                  </FormField>
                  <FormField id="contact-type" label="Inquiry Type" required>
                    <Select
                      id="contact-type"
                      value={inquiryType}
                      onChange={(e) =>
                        setInquiryType(e.target.value as ContactInquiryType)
                      }
                    >
                      {INQUIRY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                </div>

                <FormField
                  id="contact-message"
                  label="Message"
                  hint="Minimum 10 characters, maximum 3,000 characters."
                  required
                >
                  <Textarea
                    id="contact-message"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your question, feedback, or issue details..."
                    required
                  />
                </FormField>

                <div className="flex justify-end">
                  <Button type="submit" isLoading={isSubmitting} className="gap-1.5">
                    <Send className="h-4 w-4" />
                    Send Message
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Mail className="h-4 w-4 text-primary" />
                  Contact Information
                </CardTitle>
                <CardDescription>
                  Official communication channels &amp; configuration status.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="rounded-lg border bg-muted/30 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Support Email
                  </p>
                  <p className="mt-1 font-mono text-xs text-foreground">
                    {CONFIGURED_SUPPORT_EMAIL ||
                      '[Placeholder: configure NEXT_PUBLIC_SUPPORT_EMAIL]'}
                  </p>
                </div>
                <div className="rounded-lg border bg-muted/30 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Business Inquiries
                  </p>
                  <p className="mt-1 font-mono text-xs text-foreground">
                    {CONFIGURED_BUSINESS_EMAIL ||
                      '[Placeholder: configure NEXT_PUBLIC_BUSINESS_EMAIL]'}
                  </p>
                </div>
                <div className="flex items-start gap-2.5 rounded-lg border bg-muted/20 p-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Response Time
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Inquiries submitted via the form are stored immediately. Response
                      SLAs depend on your active plan (Basic vs Priority support) once
                      email routing is configured.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Comparing Plans?</CardTitle>
                <CardDescription>
                  Review Free, Pro, and Max limits and GST details.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/pricing">
                  <Button variant="outline" size="sm" className="w-full gap-1.5">
                    Explore Pricing
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* FAQ Section */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-semibold tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {CONTACT_FAQS.map((faq) => (
              <Card key={faq.q}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm sm:text-base">{faq.q}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {faq.a}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
