import { AlertTriangle, ArrowLeft, Download, Monitor, Smartphone } from 'lucide-react';
import { useRef, useState } from 'react';
import { buildPortfolioHtml, downloadPortfolio } from '../utils/exportHtml.js';
import Portfolio from './portfolio/Portfolio.jsx';

/**
 * Shows the generated portfolio with a floating toolbar:
 * start over, switch desktop/mobile preview, download as HTML.
 */
export default function PortfolioView({ resume, meta, onReset }) {
  const portfolioRef = useRef(null);
  const [mobileHtml, setMobileHtml] = useState(null);

  const showMobile = () => setMobileHtml(buildPortfolioHtml(portfolioRef.current, resume.name));
  const showDesktop = () => setMobileHtml(null);

  return (
    <div className={mobileHtml ? 'min-h-screen bg-slate-200' : ''}>
      {meta?.warnings?.map((w) => (
        <p key={w} className="flex items-center justify-center gap-2 bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {w}
        </p>
      ))}

      {/* The real portfolio stays mounted (hidden in mobile mode) so Download always has it. */}
      <div hidden={Boolean(mobileHtml)}>
        <Portfolio ref={portfolioRef} resume={resume} />
        {/* Room for the floating toolbar so it never covers the footer. */}
        <div className="h-20 bg-slate-950" />
      </div>

      {mobileHtml && (
        // An iframe 375px wide, so the portfolio's real mobile layout is used.
        <div className="flex justify-center px-4 pt-8 pb-28">
          <div className="rounded-[2.75rem] bg-slate-900 p-3 shadow-2xl">
            <iframe title="Mobile preview" srcDoc={mobileHtml} className="h-[720px] w-[375px] rounded-[2rem] bg-white" />
          </div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        <div className="flex items-center gap-1 rounded-full bg-slate-900/95 p-1.5 text-sm text-white shadow-2xl ring-1 ring-white/10 backdrop-blur">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 font-medium hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Upload another</span>
          </button>

          <div className="mx-1 hidden h-6 w-px bg-white/15 sm:block" />
          <div className="hidden sm:flex" role="group" aria-label="Preview size">
            <ToggleButton active={!mobileHtml} onClick={showDesktop} label="Desktop preview" icon={Monitor} />
            <ToggleButton active={Boolean(mobileHtml)} onClick={showMobile} label="Mobile preview" icon={Smartphone} />
          </div>
          <div className="mx-1 hidden h-6 w-px bg-white/15 sm:block" />

          <button
            type="button"
            onClick={() => downloadPortfolio(portfolioRef.current, resume.name)}
            className="inline-flex items-center gap-2 rounded-full bg-indigo-500 px-4 py-2 font-semibold hover:bg-indigo-400"
          >
            <Download className="h-4 w-4" /> Download HTML
          </button>
        </div>
      </div>
    </div>
  );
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
