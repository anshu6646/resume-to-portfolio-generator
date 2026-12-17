import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Check,
  CheckCircle2,
  FolderGit2,
  GraduationCap,
  Info,
  Loader2,
  Mail,
  Sparkles,
  Trash2,
  Trophy,
  Undo2,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { enhanceText, getParserMode, writeSummary } from '../api/resumeApi.js';
import { buildEnhanceItems, suggestionsByField } from '../utils/enhance.js';
import { fromForm, getAt, remapFlags, setAt, toForm } from '../utils/reviewForm.js';

/**
 * Step 2 of 3: shows everything that was extracted, highlights fields that
 * might be wrong (see server/src/services/reviewService.js) and lets the user
 * fix them. Reviewing is optional: "Generate portfolio" works straight away.
 */
export default function ReviewPage({ resume, review, onConfirm, onBack }) {
  const [form, setForm] = useState(() => toForm(resume));
  // Flags the user has dealt with, by editing the field or confirming it.
  const [resolved, setResolved] = useState(() => new Set());
  const flags = review?.flags ?? [];

  const isRemoved = (path) => {
    const [section, index] = path.split('.');
    return Array.isArray(form[section]) && getAt(form, `${section}.${index}`)?._removed === true;
  };
  const openFlags = flags.filter((f) => !resolved.has(f.path) && !isRemoved(f.path));
  const flagFor = (path) => flags.find((f) => f.path === path);

  const resolve = (path) => setResolved((r) => new Set(r).add(path));
  const update = (path, value) => {
    setForm((f) => setAt(f, path, value));
    resolve(path);
  };
  const setRemoved = (entryPath, removed) => setForm((f) => setAt(f, `${entryPath}._removed`, removed));

  // --- "Improve wording with AI" -------------------------------------------
  const [aiAvailable, setAiAvailable] = useState(false);
  const [ai, setAi] = useState({ status: 'idle' }); // idle | loading | done | error
  const [suggestions, setSuggestions] = useState({}); // { fieldPath: { base, value } }
  const aiRequest = useRef(null);

  useEffect(() => {
    let active = true;
    getParserMode().then((mode) => active && setAiAvailable(mode?.parser === 'llm'));
    return () => {
      active = false;
      aiRequest.current?.abort();
    };
  }, []);

  // --- About text for resumes that have none ---------------------------------
  // Offered as a suggestion (never filled in silently), written only from resume facts.
  const [summaryLoading, setSummaryLoading] = useState(() => !resume.about);
  useEffect(() => {
    if (resume.about) return undefined;
    const controller = new AbortController();
    writeSummary(fromForm(toForm(resume)).resume, { signal: controller.signal })
      .then(({ about, source }) => {
        if (about) {
          const label = source === 'ai' ? 'Suggested summary, written by AI from your resume' : 'Suggested summary, from your resume';
          setSuggestions((s) => ({ ...s, about: { base: '', value: about, label } }));
        }
        setSummaryLoading(false);
      })
      .catch((err) => err.name !== 'AbortError' && setSummaryLoading(false));
    return () => controller.abort();
    // Runs once, for the resume the page opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A suggestion only applies while the field still has the text it was made from.
  const suggestionFor = (path) => {
    const s = suggestions[path];
    return s && getAt(form, path) === s.base ? s : null;
  };
  const openSuggestions = Object.keys(suggestions).filter((path) => suggestionFor(path));
  const dropSuggestion = (path) =>
    setSuggestions(({ [path]: _gone, ...rest }) => rest);

  const requestSuggestions = async () => {
    const items = buildEnhanceItems(form);
    if (!items.length) return;
    aiRequest.current?.abort();
    const controller = (aiRequest.current = new AbortController());
    const snapshot = form;
    setAi({ status: 'loading' });
    try {
      const { suggestions: list, dropped } = await enhanceText(items, { signal: controller.signal });
      const byField = suggestionsByField(snapshot, list);
      setSuggestions((s) => ({ ...s, ...byField }));
      setAi({ status: 'done', count: Object.keys(byField).length, dropped });
      // Bring the first suggestion into view.
      requestAnimationFrame(() =>
        document.querySelector('[data-suggestion]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      );
    } catch (err) {
      if (err.name !== 'AbortError') setAi({ status: 'error', message: err.message });
    }
  };

  const acceptSuggestion = (path) => {
    const s = suggestionFor(path);
    if (s) update(path, s.value);
    dropSuggestion(path);
  };
  const acceptAllSuggestions = () => {
    setForm((f) => openSuggestions.reduce((acc, path) => setAt(acc, path, suggestions[path].value), f));
    setResolved((r) => new Set([...r, ...openSuggestions]));
    setSuggestions({});
  };

  const submit = () => {
    const { resume: edited, indexMap } = fromForm(form);
    onConfirm(edited, remapFlags(openFlags, indexMap));
  };

  // Shared props for every field: value, change handler and its flag state.
  const field = (path, label, opts = {}) => {
    const flag = flagFor(path);
    return (
      <Field
        key={path}
        id={`f-${path}`}
        label={label}
        value={getAt(form, path) ?? ''}
        onChange={(v) => update(path, v)}
        flag={flag && !resolved.has(path) ? flag : null}
        checked={Boolean(flag) && resolved.has(path)}
        onConfirm={() => resolve(path)}
        suggestion={suggestionFor(path)?.value}
        suggestionBase={suggestionFor(path)?.base}
        suggestionLabel={suggestionFor(path)?.label}
        onUseSuggestion={() => acceptSuggestion(path)}
        onDismissSuggestion={() => dropSuggestion(path)}
        {...opts}
      />
    );
  };

  const countIn = (section) => openFlags.filter((f) => f.path === section || f.path.startsWith(`${section}.`)).length;

  return (
    <div className="min-h-screen bg-slate-50 pb-28 text-slate-900">
      <header className="bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-800 px-4 pt-10 pb-24 text-white">
        <div className="mx-auto max-w-3xl">
          <Steps />
          <h1 className="mt-6 text-3xl font-extrabold tracking-tight sm:text-4xl">Review your details</h1>
          <p className="mt-2 text-indigo-100/80">
            Here is what we found in your resume. Fix anything that looks wrong, or just generate your portfolio.
          </p>
        </div>
      </header>

      <main className="mx-auto -mt-16 max-w-3xl space-y-5 px-4">
        <Summary count={openFlags.length} verified={review?.verified !== false} />

        {aiAvailable && buildEnhanceItems(form).length > 0 && (
          <AiCard
            state={ai}
            open={openSuggestions.length}
            onRequest={requestSuggestions}
            onUseAll={acceptAllSuggestions}
            onDismissAll={() => setSuggestions({})}
          />
        )}

        <Card icon={User} title="Basics" flagged={countIn('name') + countIn('headline') + countIn('about')}>
          <div className="grid gap-4 sm:grid-cols-2">
            {field('name', 'Full name')}
            {field('headline', 'Headline', { placeholder: 'e.g. Full Stack Developer' })}
          </div>
          {field('about', 'About me', {
            multiline: true,
            rows: 4,
            placeholder: summaryLoading ? 'Writing a short summary from your resume…' : 'A line or two about you',
          })}
        </Card>

        <Card icon={Mail} title="Contact" flagged={countIn('contact')}>
          <div className="grid gap-4 sm:grid-cols-2">
            {field('contact.email', 'Email', { type: 'email' })}
            {field('contact.phone', 'Phone', { type: 'tel' })}
            {field('contact.location', 'Location')}
            {field('contact.linkedin', 'LinkedIn', { placeholder: 'linkedin.com/in/…' })}
            {field('contact.github', 'GitHub', { placeholder: 'github.com/…' })}
            {field('contact.website', 'Website')}
          </div>
        </Card>

        {form.experience.length > 0 && (
          <Card icon={Briefcase} title="Experience" flagged={countIn('experience')}>
            {form.experience.map((e, i) => (
              <Entry
                key={i}
                title={[e.role, e.company].filter(Boolean).join(' · ') || `Position ${i + 1}`}
                removed={e._removed}
                onRemove={(r) => setRemoved(`experience.${i}`, r)}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  {field(`experience.${i}.role`, 'Job title')}
                  {field(`experience.${i}.company`, 'Company')}
                  {field(`experience.${i}.startDate`, 'Start')}
                  {field(`experience.${i}.endDate`, 'End')}
                  {field(`experience.${i}.type`, 'Type', { placeholder: 'e.g. Internship' })}
                  {field(`experience.${i}.location`, 'Location')}
                </div>
                {field(`experience.${i}.highlights`, 'Highlights (one per line)', { multiline: true, rows: 4 })}
              </Entry>
            ))}
          </Card>
        )}

        {form.projects.length > 0 && (
          <Card icon={FolderGit2} title="Projects" flagged={countIn('projects')}>
            {form.projects.map((p, i) => (
              <Entry key={i} title={p.name || `Project ${i + 1}`} removed={p._removed} onRemove={(r) => setRemoved(`projects.${i}`, r)}>
                <div className="grid gap-4 sm:grid-cols-2">
                  {field(`projects.${i}.name`, 'Project name')}
                  {field(`projects.${i}.link`, 'Live link', { placeholder: 'https://…' })}
                </div>
                {field(`projects.${i}.repo`, 'Code repository', { placeholder: 'github.com/…' })}
                {field(`projects.${i}.description`, 'Description', { multiline: true, rows: 3 })}
                {field(`projects.${i}.techStack`, 'Tech stack (comma separated)')}
              </Entry>
            ))}
          </Card>
        )}

        {form.skills.length > 0 && (
          <Card icon={Wrench} title="Skills" flagged={countIn('skills')}>
            {form.skills.map((g, i) => (
              <Entry key={i} title={g.category || `Group ${i + 1}`} removed={g._removed} onRemove={(r) => setRemoved(`skills.${i}`, r)}>
                <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
                  {field(`skills.${i}.category`, 'Group')}
                  {field(`skills.${i}.items`, 'Skills (comma separated)')}
                </div>
              </Entry>
            ))}
          </Card>
        )}

        {form.education.length > 0 && (
          <Card icon={GraduationCap} title="Education" flagged={countIn('education')}>
            {form.education.map((e, i) => (
              <Entry
                key={i}
                title={e.institution || e.degree || `Education ${i + 1}`}
                removed={e._removed}
                onRemove={(r) => setRemoved(`education.${i}`, r)}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  {field(`education.${i}.institution`, 'School / university')}
                  {field(`education.${i}.degree`, 'Degree')}
                  {field(`education.${i}.field`, 'Field of study')}
                  {field(`education.${i}.grade`, 'Grade')}
                  {field(`education.${i}.startDate`, 'Start')}
                  {field(`education.${i}.endDate`, 'End')}
                </div>
              </Entry>
            ))}
          </Card>
        )}

        {form.certifications.length > 0 && (
          <Card icon={Award} title="Certifications" flagged={countIn('certifications')}>
            {form.certifications.map((c, i) => (
              <Entry key={i} title={c.name || `Certification ${i + 1}`} removed={c._removed} onRemove={(r) => setRemoved(`certifications.${i}`, r)}>
                <div className="grid gap-4 sm:grid-cols-3">
                  {field(`certifications.${i}.name`, 'Name')}
                  {field(`certifications.${i}.issuer`, 'Issuer')}
                  {field(`certifications.${i}.date`, 'Date')}
                </div>
              </Entry>
            ))}
          </Card>
        )}

        {form.achievements && (
          <Card icon={Trophy} title="Achievements" flagged={countIn('achievements')}>
            {field('achievements', 'Achievements (one per line)', { multiline: true, rows: 4 })}
          </Card>
        )}
      </main>

      {/* Always-visible action bar. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Upload another</span>
          </button>
          <p className="ml-auto hidden text-sm text-slate-500 sm:block">
            {openFlags.length ? `${openFlags.length} to check` : 'All checked'}
          </p>
          <button
            type="button"
            onClick={submit}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white shadow-sm hover:bg-indigo-700 max-sm:ml-auto"
          >
            Generate portfolio <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function Steps() {
  const steps = ['Upload', 'Review', 'Portfolio'];
  return (
    <ol className="flex items-center gap-2 text-xs font-medium sm:text-sm">
      {steps.map((label, i) => (
        <li key={label} className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full ${
              i === 0 ? 'bg-emerald-400 text-slate-900' : i === 1 ? 'bg-white text-indigo-900' : 'bg-white/15 text-white/70'
            }`}
          >
            {i === 0 ? <Check className="h-3.5 w-3.5" /> : i + 1}
          </span>
          <span className={i === 2 ? 'text-white/60' : 'text-white'}>{label}</span>
          {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-white/30 sm:w-10" />}
        </li>
      ))}
    </ol>
  );
}

function Summary({ count, verified }) {
  let box;
  if (!verified) {
    box = {
      icon: Info,
      cls: 'bg-sky-50 text-sky-900 ring-sky-200',
      text: 'Your PDF looks like a scanned image, so we couldn\'t match the details against its text. Please look over them before continuing.',
    };
  } else if (count) {
    box = {
      icon: AlertTriangle,
      cls: 'bg-amber-50 text-amber-900 ring-amber-200',
      text: `${count} ${count === 1 ? 'field needs' : 'fields need'} a quick check. They're highlighted below: fix them, or confirm they're correct.`,
    };
  } else {
    box = {
      icon: CheckCircle2,
      cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200',
      text: 'Everything we extracted matches the text of your resume. You can generate your portfolio straight away.',
    };
  }
  const Icon = box.icon;
  return (
    <div role="status" className={`flex gap-3 rounded-2xl p-4 text-sm shadow-sm ring-1 ${box.cls}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <p>{box.text}</p>
    </div>
  );
}

function Card({ icon: Icon, title, flagged, children }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Icon className="h-5 w-5" />
        </span>
        <h2 className="text-lg font-semibold">{title}</h2>
        {flagged > 0 && (
          <span className="ml-auto rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
            {flagged} to check
          </span>
        )}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

/** "Improve wording with AI": the button, progress, and what came back. */
function AiCard({ state, open, onRequest, onUseAll, onDismissAll }) {
  const { status } = state;
  return (
    <section
      aria-live="polite"
      className="rounded-2xl bg-gradient-to-br from-violet-50 to-indigo-50 p-5 shadow-sm ring-1 ring-violet-200 sm:p-6"
    >
      <div className="flex flex-wrap items-start gap-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white">
          <Sparkles className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="text-lg font-semibold text-slate-900">Improve wording with AI</h2>
          <p className="mt-1 text-sm text-slate-600">
            {status === 'done' && open > 0
              ? `${open} ${open === 1 ? 'suggestion' : 'suggestions'} below, marked in violet. Nothing changes until you accept it.`
              : status === 'done'
                ? state.count === 0
                  ? 'Your text already reads well. No changes suggested.'
                  : 'All suggestions handled.'
                : 'Clearer, more professional wording for your summary, bullet points and project descriptions. Your facts stay the same, and nothing changes until you accept it.'}
          </p>
          {status === 'done' && state.dropped > 0 && (
            <p className="mt-1 text-xs text-slate-500">
              {state.dropped} {state.dropped === 1 ? 'suggestion was' : 'suggestions were'} left out because{' '}
              {state.dropped === 1 ? 'it' : 'they'} added details that aren&apos;t in your resume.
            </p>
          )}
          {status === 'error' && (
            <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {state.message}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {status === 'done' && open > 0 ? (
            <>
              <button
                type="button"
                onClick={onUseAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
              >
                <Check className="h-4 w-4" /> Use all
              </button>
              <button
                type="button"
                onClick={onDismissAll}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white/70"
              >
                Dismiss all
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onRequest}
              disabled={status === 'loading'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-wait disabled:opacity-70"
            >
              {status === 'loading' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Writing suggestions…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> {status === 'idle' ? 'Suggest improvements' : 'Suggest again'}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** One item in a list section (a job, a project...), removable with undo. */
function Entry({ title, removed, onRemove, children }) {
  if (removed) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-500">
        <span className="truncate line-through">{title}</span>
        <span className="shrink-0">removed</span>
        <button
          type="button"
          onClick={() => onRemove(false)}
          className="ml-auto inline-flex shrink-0 items-center gap-1 font-medium text-indigo-600 hover:underline"
        >
          <Undo2 className="h-4 w-4" /> Undo
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 p-4">
      <div className="flex items-center gap-3">
        <p className="truncate font-medium text-slate-700">{title}</p>
        <button
          type="button"
          onClick={() => onRemove(true)}
          className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-red-50 hover:text-red-600"
          title="Leave this out of the portfolio"
        >
          <Trash2 className="h-3.5 w-3.5" /> Remove
        </button>
      </div>
      {children}
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  flag,
  checked,
  onConfirm,
  suggestion,
  suggestionBase,
  suggestionLabel = 'Suggested wording',
  onUseSuggestion,
  onDismissSuggestion,
  multiline,
  rows = 3,
  type = 'text',
  placeholder,
}) {
  const cls = `w-full rounded-lg border bg-white px-3 py-2 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
    flag ? 'border-amber-400 bg-amber-50/40 focus:ring-amber-300' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
  }`;
  const describedBy = flag ? `${id}-flag` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
        {label}
        {checked && (
          <span className="inline-flex items-center gap-1 text-xs font-normal text-emerald-600">
            <Check className="h-3.5 w-3.5" /> Checked
          </span>
        )}
      </label>
      {multiline ? (
        <textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} className={cls} aria-describedby={describedBy} />
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={cls}
          aria-describedby={describedBy}
        />
      )}
      {flag && (
        <div id={`${id}-flag`} className="mt-1.5 flex flex-wrap items-start gap-x-3 gap-y-1 text-xs text-amber-800">
          <span className="inline-flex items-start gap-1.5">
            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" /> {flag.reason}
          </span>
          <button type="button" onClick={onConfirm} className="font-semibold text-amber-900 underline underline-offset-2 hover:no-underline">
            It&apos;s correct
          </button>
        </div>
      )}
      {suggestion != null && (
        <div data-suggestion className="mt-2 rounded-lg border border-violet-200 bg-violet-50 p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-violet-700">
            <Sparkles className="h-3.5 w-3.5" /> {suggestionLabel}
          </p>
          <div className="mt-1 space-y-1 text-[15px] text-slate-800">
            {/* Lines the AI left alone are faded, so the changes stand out. */}
            {suggestion.split('\n').map((line, i) => (
              <p key={i} className={line === suggestionBase?.split('\n')[i] ? 'text-slate-400' : undefined}>
                {line}
              </p>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={onUseSuggestion}
              className="inline-flex items-center gap-1 rounded-md bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
            >
              <Check className="h-3.5 w-3.5" /> Use this
            </button>
            <button
              type="button"
              onClick={onDismissSuggestion}
              className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-white"
            >
              <X className="h-3.5 w-3.5" /> Keep mine
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
