import Section from './Section.jsx';

export default function Skills({ groups, muted }) {
  const single = groups.length === 1;
  return (
    <Section id="skills" eyebrow="Skills" title="What I work with" muted={muted}>
      <div className={single ? '' : 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3'}>
        {groups.map((g) => (
          <div key={g.category} className={single ? '' : 'rounded-2xl border border-line bg-card p-6'}>
            {!single && <h3 className="mb-4 text-sm font-semibold tracking-wide text-muted uppercase">{g.category}</h3>}
            <ul className="flex flex-wrap gap-2">
              {g.items.map((s) => (
                <li
                  key={s}
                  className="rounded-lg border border-accent/20 bg-accent/10 px-3 py-1.5 text-sm font-medium text-ink"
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
