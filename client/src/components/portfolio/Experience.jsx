import { Briefcase, MapPin } from 'lucide-react';
import { dateRange } from '../../utils/sections.js';
import Section from './Section.jsx';

/** Jobs and internships as a vertical timeline. */
export default function Experience({ items, muted }) {
  return (
    <Section id="experience" eyebrow="Experience" title="Where I've worked" muted={muted}>
      <ol className="relative space-y-10 border-l-2 border-indigo-100 pl-8">
        {items.map((job, i) => (
          <li key={i} className="relative">
            <span className="absolute top-1 -left-[2.6rem] flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-white ring-4 ring-white">
              <Briefcase className="h-4 w-4" />
            </span>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
              <h3 className="text-lg font-semibold text-slate-900">
                {job.role ?? job.company}
                {job.role && job.company && <span className="text-indigo-600"> · {job.company}</span>}
              </h3>
              {(job.startDate || job.endDate) && (
                <p className="shrink-0 text-sm font-medium text-slate-500">{dateRange(job.startDate, job.endDate)}</p>
              )}
            </div>
            {(job.type || job.location) && (
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {job.type && <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700">{job.type}</span>}
                {job.location && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
                    <MapPin className="h-3 w-3" /> {job.location}
                  </span>
                )}
              </div>
            )}
            {job.highlights.length > 0 && (
              <ul className="mt-4 space-y-2 text-slate-600">
                {job.highlights.map((h, j) => (
                  <li key={j} className="flex gap-3 leading-relaxed">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </Section>
  );
}
