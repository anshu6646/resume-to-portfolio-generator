import { ArrowDown, Mail, MapPin } from 'lucide-react';
import { GithubIcon, LinkedinIcon } from './BrandIcons.jsx';

export default function Hero({ resume, firstSectionId }) {
  const { name, headline, contact } = resume;

  return (
    <div id="top" className="relative overflow-hidden bg-hero text-ink">
      {/* Soft glows in the accent colour. */}
      <div className="pointer-events-none absolute -top-40 -right-32 h-[28rem] w-[28rem] rounded-full bg-accent/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-32 h-[24rem] w-[24rem] rounded-full bg-accent/10 blur-3xl" />

      <div className="relative mx-auto max-w-5xl px-5 pt-20 pb-24 sm:px-8 sm:pt-28 sm:pb-32">
        <p className="text-lg font-medium text-accent-ink">Hello, I&apos;m</p>
        <h1 className="mt-2 text-5xl font-extrabold tracking-tight sm:text-7xl">
          {name ?? 'Welcome'}
          <span className="text-accent-ink">.</span>
        </h1>
        {headline && <p className="mt-4 text-xl font-semibold text-body sm:text-2xl">{headline}</p>}

        {contact.location && (
          <p className="mt-6 flex items-center gap-2 text-sm text-muted">
            <MapPin className="h-4 w-4" /> {contact.location}
          </p>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          {contact.email && (
            <a
              href={`mailto:${contact.email}`}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-accent/25 transition hover:brightness-110"
            >
              <Mail className="h-4 w-4" /> Get in touch
            </a>
          )}
          {firstSectionId && (
            <a
              href={`#${firstSectionId}`}
              className="inline-flex items-center gap-2 rounded-lg border border-line px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-chip"
            >
              View my work <ArrowDown className="h-4 w-4" />
            </a>
          )}
          {contact.github && (
            <IconLink href={contact.github} label="GitHub">
              <GithubIcon />
            </IconLink>
          )}
          {contact.linkedin && (
            <IconLink href={contact.linkedin} label="LinkedIn">
              <LinkedinIcon />
            </IconLink>
          )}
        </div>
      </div>
    </div>
  );
}

function IconLink({ href, label, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      title={label}
      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line text-muted transition hover:bg-chip hover:text-ink"
    >
      {children}
    </a>
  );
}
