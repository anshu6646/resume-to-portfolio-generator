import { AlertTriangle, ArrowLeft, Check, Download, Monitor, Moon, Palette, PencilLine, Smartphone, Sun, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { buildPortfolioHtml, downloadPortfolio } from '../utils/exportHtml.js';
import { ACCENTS, loadTheme, saveTheme, themeProps } from '../utils/theme.js';
import Portfolio from './portfolio/Portfolio.jsx';

/**
 * Shows the generated portfolio with a floating toolbar:
 * start over, edit details, customise (light/dark + accent), desktop/mobile preview, download.
 */
export default function PortfolioView({ resume, meta, onReset, onEdit }) {
  const portfolioRef = useRef(null);
  const [mobile, setMobile] = useState(false);
  const [mobileHtml, setMobileHtml] = useState(null);
  const [theme, setTheme] = useState(loadTheme);
  const [panelOpen, setPanelOpen] = useState(false);

  const updateTheme = (change) =>
    setTheme((t) => {
      const next = { ...t, ...change };
      saveTheme(next);
      return next;
    });

  // The mobile preview is a copy of the rendered portfolio, so rebuild it
  // whenever the theme changes (this runs after React has updated the DOM).
  useEffect(() => {
    setMobileHtml(mobile ? buildPortfolioHtml(portfolioRef.current, resume.name) : null);
  }, [mobile, theme, resume.name]);

  // Escape closes the customise panel.
  useEffect(() => {
    if (!panelOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setPanelOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen]);

  return (
    <div className={mobile ? 'min-h-screen bg-slate-200' : ''}>
      {meta?.warnings?.map((w) => (
        <p key={w} className="flex items-center justify-center gap-2 bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {w}
        </p>
      ))}

      {/* The real portfolio stays mounted (hidden in mobile mode) so Download always has it. */}
      <div hidden={mobile} {...themeProps(theme)}>
        <Portfolio ref={portfolioRef} resume={resume} theme={theme} />
        {/* Room for the floating toolbar so it never covers the footer. */}
        <div className="h-20 bg-hero" />
      </div>

      {mobile && mobileHtml && (
        // An iframe 375px wide, so the portfolio's real mobile layout is used.
        <div className="flex justify-center px-4 pt-8 pb-28">
          <div className="rounded-[2.75rem] bg-slate-900 p-3 shadow-2xl">
            <iframe title="Mobile preview" srcDoc={mobileHtml} className="h-[720px] w-[375px] rounded-[2rem] bg-white" />
          </div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-3 px-4">
        {panelOpen && <CustomizePanel theme={theme} onChange={updateTheme} onClose={() => setPanelOpen(false)} />}

        <div className="flex items-center gap-1 rounded-full bg-slate-900/95 p-1.5 text-sm text-white shadow-2xl ring-1 ring-white/10 backdrop-blur">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 font-medium hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" /> <span className="hidden lg:inline">Upload another</span>
          </button>
          <button
            type="button"
            onClick={onEdit}
            title="Go back and edit the extracted details"
            className="inline-flex items-center gap-2 rounded-full px-3 py-2 font-medium hover:bg-white/10"
          >
            <PencilLine className="h-4 w-4" /> <span className="hidden sm:inline">Edit details</span>
          </button>

          <Divider />
          <button
            type="button"
            onClick={() => setPanelOpen((o) => !o)}
            aria-expanded={panelOpen}
            className={`inline-flex items-center gap-2 rounded-full px-3 py-2 font-medium ${panelOpen ? 'bg-white/15' : 'hover:bg-white/10'}`}
          >
            <Palette className="h-4 w-4" />
            <span className="h-3 w-3 rounded-full ring-2 ring-white/30" style={{ background: ACCENTS[theme.accent].main }} />
            <span className="hidden sm:inline">Customize</span>
          </button>

          <Divider className="hidden sm:block" />
          <div className="hidden sm:flex" role="group" aria-label="Preview size">
            <ToggleButton active={!mobile} onClick={() => setMobile(false)} label="Desktop preview" icon={Monitor} />
            <ToggleButton active={mobile} onClick={() => setMobile(true)} label="Mobile preview" icon={Smartphone} />
          </div>
          <Divider />

          <button
            type="button"
            onClick={() => downloadPortfolio(portfolioRef.current, resume.name)}
            className="inline-flex items-center gap-2 rounded-full bg-indigo-500 px-4 py-2 font-semibold hover:bg-indigo-400"
          >
            <Download className="h-4 w-4" /> <span className="hidden min-[400px]:inline">Download HTML</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/** Small panel above the toolbar: light/dark switch and accent swatches. */
function CustomizePanel({ theme, onChange, onClose }) {
  return (
    <div
      role="dialog"
      aria-label="Customize portfolio"
      className="w-full max-w-sm rounded-2xl bg-slate-900/95 p-4 text-sm text-white shadow-2xl ring-1 ring-white/10 backdrop-blur"
    >
      <div className="flex items-center justify-between">
        <p className="font-semibold">Customize</p>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-3 text-xs text-slate-400">Theme</p>
      <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1" role="radiogroup" aria-label="Theme">
        {[
          { mode: 'light', label: 'Light', icon: Sun },
          { mode: 'dark', label: 'Dark', icon: Moon },
        ].map(({ mode, label, icon: Icon }) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={theme.mode === mode}
            onClick={() => onChange({ mode })}
            className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 font-medium ${
              theme.mode === mode ? 'bg-white text-slate-900' : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <p className="mt-4 text-xs text-slate-400">Accent colour</p>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Accent colour">
        {Object.entries(ACCENTS).map(([key, a]) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={theme.accent === key}
            aria-label={a.label}
            title={a.label}
            onClick={() => onChange({ accent: key })}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition hover:scale-110 ${
              theme.accent === key ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900' : ''
            }`}
            style={{ background: a.main }}
          >
            {theme.accent === key && <Check className="h-4 w-4 text-white" />}
          </button>
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-500">Your choice is kept in the downloaded HTML.</p>
    </div>
  );
}

function Divider({ className = '' }) {
  return <div className={`mx-1 h-6 w-px bg-white/15 ${className}`} />;
}

function ToggleButton({ active, onClick, label, icon: Icon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`rounded-full p-2 ${active ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'}`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
