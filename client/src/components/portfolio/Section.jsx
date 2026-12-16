/** Shared wrapper so every section has the same spacing and heading style. */
export default function Section({ id, eyebrow, title, children, muted = false }) {
  return (
    <section id={id} className={muted ? 'bg-slate-50' : 'bg-white'}>
      <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        <p className="text-sm font-semibold tracking-widest text-indigo-600 uppercase">{eyebrow}</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{title}</h2>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}
