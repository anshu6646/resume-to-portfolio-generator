import Section from './Section.jsx';

export default function Skills({ groups, muted }) {
  const single = groups.length === 1;
  return (
    <Section id="skills" eyebrow="Skills" title="What I work with" muted={muted}>
      <div className={single ? '' : 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3'}>
        {groups.map((g) => (
          <div key={g.category} className={single ? '' : 'rounded-2xl border border-slate-200 bg-white p-6'}>
            {!single && <h3 className="mb-4 text-sm font-semibold tracking-wide text-slate-500 uppercase">{g.category}</h3>}
            <ul className="flex flex-wrap gap-2">
              {g.items.map((s) => (
                <li
                  key={s}
                  className="rounded-lg border border-indigo-100 bg-indigo-50/60 px-3 py-1.5 text-sm font-medium text-indigo-900"
                >
                  {s}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}
