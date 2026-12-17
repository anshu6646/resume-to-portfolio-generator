import { GraduationCap } from 'lucide-react';
import { dateRange } from '../../utils/sections.js';
import Section from './Section.jsx';

export default function Education({ items, muted }) {
  return (
    <Section id="education" eyebrow="Education" title="Education" muted={muted}>
      <div className="grid gap-6 md:grid-cols-2">
        {items.map((e, i) => {
          const degree = [e.degree, e.field].filter(Boolean).join(' in ');
          return (
            <div key={i} className="flex gap-4 rounded-2xl border border-line bg-card p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent-ink">
                <GraduationCap className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h3 className="font-semibold text-ink">{degree || e.institution}</h3>
                {degree && e.institution && <p className="mt-1 text-body">{e.institution}</p>}
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  {(e.startDate || e.endDate) && (
                    <span className="rounded-full bg-chip px-2.5 py-1 text-body">{dateRange(e.startDate, e.endDate)}</span>
                  )}
                  {e.grade && (
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-500">
                      {e.grade}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
