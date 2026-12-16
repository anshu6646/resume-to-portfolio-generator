import { Award, Trophy } from 'lucide-react';
import Section from './Section.jsx';

/** Certifications and achievements share one section; each half shows only if it has data. */
export default function Achievements({ certifications, achievements, title, muted }) {
  const both = certifications.length > 0 && achievements.length > 0;
  return (
    <Section id="achievements" eyebrow={title} title={both ? 'Certifications & achievements' : title} muted={muted}>
      <div className={both ? 'grid gap-10 lg:grid-cols-2' : ''}>
        {certifications.length > 0 && (
          <div>
            {both && <h3 className="mb-4 text-sm font-semibold tracking-wide text-slate-500 uppercase">Certifications</h3>}
            <ul className={`grid gap-4 ${both ? '' : 'md:grid-cols-2'}`}>
              {certifications.map((c, i) => (
                <li key={i} className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4">
                  <Award className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                  <div>
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    {(c.issuer || c.date) && (
                      <p className="mt-0.5 text-sm text-slate-500">{[c.issuer, c.date].filter(Boolean).join(' · ')}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        {achievements.length > 0 && (
          <div>
            {both && <h3 className="mb-4 text-sm font-semibold tracking-wide text-slate-500 uppercase">Achievements</h3>}
            <ul className="space-y-4">
              {achievements.map((a, i) => (
                <li key={i} className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4">
                  <Trophy className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                  <p className="text-slate-700">{a}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Section>
  );
}
