import { Globe, Mail, MapPin, Phone } from 'lucide-react';
import { prettyUrl } from '../../utils/sections.js';
import { GithubIcon, LinkedinIcon } from './BrandIcons.jsx';

/** Closing call to action with every contact method the resume gives. */
export default function Contact({ contact }) {
  const links = [
    contact.email && { icon: Mail, label: 'Email', value: contact.email, href: `mailto:${contact.email}` },
    contact.phone && { icon: Phone, label: 'Phone', value: contact.phone, href: `tel:${contact.phone.replace(/[^\d+]/g, '')}` },
    contact.linkedin && { icon: LinkedinIcon, label: 'LinkedIn', value: prettyUrl(contact.linkedin), href: contact.linkedin },
    contact.github && { icon: GithubIcon, label: 'GitHub', value: prettyUrl(contact.github), href: contact.github },
    contact.website && { icon: Globe, label: 'Website', value: prettyUrl(contact.website), href: contact.website },
    contact.location && { icon: MapPin, label: 'Location', value: contact.location },
  ].filter(Boolean);

  return (
    <section id="contact" className="bg-slate-950 text-white">
      <div className="mx-auto max-w-5xl px-5 py-20 text-center sm:px-8">
        <p className="text-sm font-semibold tracking-widest text-indigo-400 uppercase">Contact</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Let&apos;s work together</h2>
        <p className="mx-auto mt-4 max-w-xl text-slate-400">
          Feel free to reach out through any of the channels below.
        </p>
        <ul className="mx-auto mt-10 grid max-w-3xl gap-4 text-left sm:grid-cols-2">
          {links.map(({ icon: Icon, label, value, href }) => {
            const inner = (
              <>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-indigo-300">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs text-slate-400">{label}</span>
                  <span className="block truncate font-medium">{value}</span>
                </span>
              </>
            );
            const cls = 'flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-4';
            return (
              <li key={label}>
                {href ? (
                  <a
                    href={href}
                    target={href.startsWith('http') ? '_blank' : undefined}
                    rel="noreferrer"
                    className={`${cls} transition hover:border-indigo-400/50 hover:bg-white/10`}
                  >
                    {inner}
                  </a>
                ) : (
                  <div className={cls}>{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
