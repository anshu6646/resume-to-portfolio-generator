/**
 * Shared wrapper so every section has the same spacing and heading style.
 * --pf-section holds this section's background, for elements that need to
 * blend into it (e.g. the ring around the timeline dots).
 */
export default function Section({ id, eyebrow, title, children, muted = false }) {
  return (
    <section
      id={id}
      className={muted ? 'bg-surface-alt' : 'bg-surface'}
      style={{ '--pf-section': muted ? 'var(--pf-bg-alt)' : 'var(--pf-bg)' }}
    >
      <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        <p className="text-sm font-semibold tracking-widest text-accent-ink uppercase">{eyebrow}</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h2>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}
