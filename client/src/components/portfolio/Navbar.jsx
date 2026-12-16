import { initials } from '../../utils/sections.js';

/**
 * Sticky top bar. On small screens the links scroll sideways, which works
 * without JavaScript, so it also works in the downloaded HTML file.
 */
export default function Navbar({ name, sections }) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/85 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-5xl items-center gap-6 px-5 sm:px-8">
        <a href="#top" className="flex shrink-0 items-center gap-2 font-bold text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-sm">{initials(name)}</span>
          <span className="hidden tracking-tight sm:inline">{name ?? 'Portfolio'}</span>
        </a>
        <ul className="no-scrollbar ml-auto flex gap-1 overflow-x-auto text-sm">
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="block rounded-md px-3 py-1.5 whitespace-nowrap text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
