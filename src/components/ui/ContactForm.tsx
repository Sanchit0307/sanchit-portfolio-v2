import React, { useState } from 'react';

const PURPOSES = [
  'Internship opportunity',
  'Project collaboration',
  'Open-source contribution',
  'General enquiry',
  'Other',
] as const;

const RECIPIENT_EMAIL = 'Sanchitmarwah03@gmail.com';

interface SubmissionState {
  status: 'idle' | 'opened' | 'blocked';
  gmailUrl: string;
  mailtoUrl: string;
  bodyText: string;
}

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    purpose: 'Internship opportunity',
    message: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionState, setSubmissionState] = useState<SubmissionState>({
    status: 'idle',
    gmailUrl: '',
    mailtoUrl: '',
    bodyText: '',
  });
  const [copied, setCopied] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Please provide your name.';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Please provide your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!formData.purpose) {
      newErrors.purpose = 'Please select a purpose.';
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Please include a message.';
    } else if (formData.message.trim().length < 10) {
      newErrors.message = 'Message must be at least 10 characters long.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);

    const name = formData.name.trim();
    const email = formData.email.trim();
    const purpose = formData.purpose;
    const message = formData.message.trim();

    const subjectText = `[Portfolio] ${purpose} — from ${name}`;
    const bodyText = `Hello Sanchit,\n\nName: ${name}\nEmail: ${email}\nPurpose: ${purpose}\n\nMessage:\n${message}\n\nRegards,\n${name}`;

    // Safely encode parameters using URLSearchParams
    const gmailParams = new URLSearchParams({
      view: 'cm',
      fs: '1',
      to: RECIPIENT_EMAIL,
      su: subjectText,
      body: bodyText,
    });
    const gmailUrl = `https://mail.google.com/mail/?${gmailParams.toString()}`;

    // Mailto fallback
    const mailtoUrl = `mailto:${RECIPIENT_EMAIL}?subject=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(bodyText)}`;

    // Open Gmail compose in a new browser tab
    let newTab: Window | null = null;
    try {
      newTab = window.open(gmailUrl, '_blank', 'noopener,noreferrer');
    } catch {
      newTab = null;
    }

    setIsSubmitting(false);

    if (newTab && !newTab.closed) {
      setSubmissionState({
        status: 'opened',
        gmailUrl,
        mailtoUrl,
        bodyText,
      });
    } else {
      // Browser popup blocker prevented automatic opening
      setSubmissionState({
        status: 'blocked',
        gmailUrl,
        mailtoUrl,
        bodyText,
      });
    }
  };

  const handleCopyMessage = async () => {
    try {
      if (submissionState.bodyText) {
        await navigator.clipboard.writeText(submissionState.bodyText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // Fallback if clipboard API is unavailable
      setCopied(false);
    }
  };

  return (
    <div className="w-full border border-[var(--color-border)] rounded-2xl p-6 sm:p-8 bg-[var(--color-surface)] shadow-xs">
      <div className="mb-6 space-y-1.5">
        <h2 className="text-xl sm:text-[22px] lg:text-2xl font-normal tracking-tight text-[var(--color-primary)]">
          Send a Direct Message
        </h2>
        <p className="text-sm sm:text-base text-[var(--color-secondary)] leading-relaxed">
          Fill out the details below. This will prepare a prefilled message draft directly in Gmail addressed to Sanchit.
        </p>
      </div>

      {submissionState.status === 'opened' && (
        <div className="mb-6 p-4 sm:p-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)] text-sm space-y-3 animate-fade-in">
          <div className="flex items-center gap-2 font-medium text-[var(--color-primary)]">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Gmail compose opened in a new tab</span>
          </div>
          <p className="text-[var(--color-secondary)] leading-relaxed">
            A prefilled draft addressed to <strong className="text-[var(--color-primary)] font-mono">{RECIPIENT_EMAIL}</strong> has been loaded in Gmail. Review the message and click <strong>Send</strong> in Gmail to deliver it.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a
              href={submissionState.gmailUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary text-xs h-8 px-3"
            >
              <span>Re-open Gmail Compose</span>
              <span className="text-[10px]">↗</span>
            </a>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="btn-secondary text-xs h-8 px-3 cursor-pointer"
            >
              <span>{copied ? '✓ Message Copied' : 'Copy Message Text'}</span>
            </button>
            <a
              href={submissionState.mailtoUrl}
              className="text-xs text-[var(--color-secondary)] hover:text-[var(--color-primary)] underline transition-colors px-1"
            >
              Open default mail app
            </a>
          </div>
        </div>
      )}

      {submissionState.status === 'blocked' && (
        <div className="mb-6 p-4 sm:p-5 rounded-xl border border-amber-500/30 bg-amber-500/5 text-sm space-y-3 animate-fade-in">
          <div className="flex items-center gap-2 font-medium text-[var(--color-primary)]">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span>Popup blocked by browser</span>
          </div>
          <p className="text-[var(--color-secondary)] leading-relaxed">
            Your browser prevented the Gmail compose tab from opening automatically. Click below to open your prefilled draft directly in Gmail:
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a
              href={submissionState.gmailUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary text-xs h-8 px-3.5"
            >
              <span>Open in Gmail Compose</span>
              <span className="text-[10px]">↗</span>
            </a>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="btn-secondary text-xs h-8 px-3 cursor-pointer"
            >
              <span>{copied ? '✓ Message Copied' : 'Copy Message Text'}</span>
            </button>
            <a
              href={submissionState.mailtoUrl}
              className="text-xs text-[var(--color-secondary)] hover:text-[var(--color-primary)] underline transition-colors px-1"
            >
              Open default mail app
            </a>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Name */}
        <div className="space-y-1.5">
          <label htmlFor="name" className="block text-sm font-medium text-[var(--color-primary)]">
            Your Name <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <input
            id="name"
            type="text"
            value={formData.name}
            onChange={(e) => {
              setFormData({ ...formData, name: e.target.value });
              if (errors.name) setErrors({ ...errors, name: '' });
            }}
            placeholder="Alex Doe"
            className={`w-full px-3.5 py-2.5 text-sm sm:text-base rounded-lg border bg-[var(--bg-page)] text-[var(--color-primary)] placeholder-[var(--color-secondary)]/50 focus:outline-none focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/20 transition-all ${
              errors.name ? 'border-red-500' : 'border-[var(--color-border)]'
            }`}
            aria-invalid={errors.name ? 'true' : 'false'}
            aria-describedby={errors.name ? 'name-error' : undefined}
          />
          {errors.name && (
            <p id="name-error" className="text-xs text-red-500 font-medium">
              {errors.name}
            </p>
          )}
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium text-[var(--color-primary)]">
            Email Address <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => {
              setFormData({ ...formData, email: e.target.value });
              if (errors.email) setErrors({ ...errors, email: '' });
            }}
            placeholder="alex@example.com"
            className={`w-full px-3.5 py-2.5 text-sm sm:text-base rounded-lg border bg-[var(--bg-page)] text-[var(--color-primary)] placeholder-[var(--color-secondary)]/50 focus:outline-none focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/20 transition-all ${
              errors.email ? 'border-red-500' : 'border-[var(--color-border)]'
            }`}
            aria-invalid={errors.email ? 'true' : 'false'}
            aria-describedby={errors.email ? 'email-error' : undefined}
          />
          {errors.email && (
            <p id="email-error" className="text-xs text-red-500 font-medium">
              {errors.email}
            </p>
          )}
        </div>

        {/* Purpose of Contact */}
        <div className="space-y-1.5">
          <label htmlFor="purpose" className="block text-sm font-medium text-[var(--color-primary)]">
            Purpose of Contact <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <select
            id="purpose"
            value={formData.purpose}
            onChange={(e) => {
              setFormData({ ...formData, purpose: e.target.value });
              if (errors.purpose) setErrors({ ...errors, purpose: '' });
            }}
            className={`w-full px-3.5 py-2.5 text-sm sm:text-base rounded-lg border bg-[var(--bg-page)] text-[var(--color-primary)] focus:outline-none focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/20 transition-all ${
              errors.purpose ? 'border-red-500' : 'border-[var(--color-border)]'
            }`}
          >
            {PURPOSES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          {errors.purpose && (
            <p id="purpose-error" className="text-xs text-red-500 font-medium">
              {errors.purpose}
            </p>
          )}
        </div>

        {/* Message */}
        <div className="space-y-1.5">
          <label htmlFor="message" className="block text-sm font-medium text-[var(--color-primary)]">
            Message <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <textarea
            id="message"
            rows={4}
            value={formData.message}
            onChange={(e) => {
              setFormData({ ...formData, message: e.target.value });
              if (errors.message) setErrors({ ...errors, message: '' });
            }}
            placeholder="Write your note, proposal or enquiry here..."
            className={`w-full px-3.5 py-2.5 text-sm sm:text-base rounded-lg border bg-[var(--bg-page)] text-[var(--color-primary)] placeholder-[var(--color-secondary)]/50 focus:outline-none focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/20 transition-all resize-y ${
              errors.message ? 'border-red-500' : 'border-[var(--color-border)]'
            }`}
            aria-invalid={errors.message ? 'true' : 'false'}
            aria-describedby={errors.message ? 'message-error' : undefined}
          />
          {errors.message && (
            <p id="message-error" className="text-xs text-red-500 font-medium">
              {errors.message}
            </p>
          )}
        </div>

        {/* Submit Button */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary arrow-shift arrow-shift-ne cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5 text-current" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Preparing Draft...</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span>Send Message</span>
                <span className="arrow-glyph text-xs" aria-hidden="true">↗</span>
              </span>
            )}
          </button>

          <span className="text-[11px] font-mono text-[var(--color-secondary)] whitespace-nowrap">
            Opens Gmail Compose
          </span>
        </div>
      </form>
    </div>
  );
}
