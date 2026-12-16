import { ArrowUpRight, FolderGit2 } from 'lucide-react';
import { prettyUrl } from '../../utils/sections.js';
import Section from './Section.jsx';

export default function Projects({ items, muted }) {
  return (
    <Section id="projects" eyebrow="Projects" title="Things I've built" muted={muted}>
      <div className="grid gap-6 md:grid-cols-2">
        {items.map((p, i) => (
          <article
            key={i}
            className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <FolderGit2 className="h-5 w-5" />
              </span>
              {p.link && (
                <a
                  href={p.link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-indigo-600"
                  title={prettyUrl(p.link)}
                >
                  View <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
            </div>
            <h3 className="mt-5 text-lg font-semibold text-slate-900">{p.name}</h3>
            {p.description && <p className="mt-2 flex-1 leading-relaxed text-slate-600">{p.description}</p>}
            {p.techStack.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2">
                {p.techStack.map((t) => (
                  <li key={t} className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-700">
                    {t}
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </Section>
  );
}
