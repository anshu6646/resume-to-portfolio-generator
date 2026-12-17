import {
  AlertCircle,
  CheckCircle2,
  FileText,
  LayoutTemplate,
  Loader2,
  ScanText,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getParserMode, MAX_FILE_SIZE_MB, parseResume, validateFile } from '../api/resumeApi.js';

const STEPS = ['Uploading your resume', 'Reading the PDF', 'Organising your details', 'Building your portfolio'];

const SAMPLES = [
  { label: 'Experienced developer', file: 'alex-sharma-fullstack.pdf' },
  { label: 'Fresher', file: 'priya-verma-fresher.pdf' },
  { label: 'Student (hidden links)', file: 'rohan-mehta-mern.pdf' },
];

export default function UploadPage({ onParsed }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [parserMode, setParserMode] = useState(undefined);
  const inputRef = useRef(null);

  useEffect(() => {
    getParserMode().then(setParserMode);
  }, []);

  // Moves the progress steps along while the server works.
  useEffect(() => {
    if (!loading) return undefined;
    setStep(0);
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 1800);
    return () => clearInterval(timer);
  }, [loading]);

  const chooseFile = (f) => {
    const problem = validateFile(f);
    setError(problem);
    setFile(problem ? null : f);
  };

  const submit = async (f = file) => {
    if (!f || loading) return;
    setLoading(true);
    setError(null);
    try {
      onParsed(await parseResume(f));
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const trySample = async (sample) => {
    try {
      const blob = await (await fetch(`/samples/${sample.file}`)).blob();
      const f = new File([blob], sample.file, { type: 'application/pdf' });
      setFile(f);
      submit(f);
    } catch {
      setError('Could not load the sample resume.');
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (loading) return;
    if (e.dataTransfer.files.length > 1) return setError('Please upload one file at a time.');
    chooseFile(e.dataTransfer.files[0]);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="absolute inset-x-0 top-0 h-[420px] bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-800" />

      <main className="relative mx-auto flex max-w-3xl flex-col items-center px-4 pt-14 pb-16 sm:pt-20">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-indigo-100">
          <Sparkles className="h-3.5 w-3.5" /> Resume → Portfolio in seconds
        </span>
        <h1 className="mt-5 text-center text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Turn your resume into a portfolio website
        </h1>
        <p className="mt-4 max-w-xl text-center text-base text-indigo-100/80 sm:text-lg">
          Upload a PDF. We pull out your experience, projects and skills and build a clean, responsive site.
          No forms to fill in.
        </p>

        <div className="mt-10 w-full rounded-2xl bg-white p-6 shadow-xl shadow-indigo-950/10 ring-1 ring-slate-200 sm:p-8">
          {loading ? (
            <Progress step={step} fileName={file?.name} />
          ) : (
            <>
              <div
                role="button"
                tabIndex={0}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  dragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                  <Upload className="h-6 w-6" />
                </div>
                <p className="mt-4 font-semibold">
                  Drag & drop your resume, or <span className="text-indigo-600">browse</span>
                </p>
                <p className="mt-1 text-sm text-slate-500">PDF only, up to {MAX_FILE_SIZE_MB} MB</p>
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    chooseFile(e.target.files[0]);
                    e.target.value = '';
                  }}
                />
              </div>

              {file && (
                <div className="mt-4 flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
                  <FileText className="h-5 w-5 shrink-0 text-indigo-600" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(0)} KB</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                    aria-label="Remove file"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {error && (
                <div role="alert" className="mt-4 flex gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <button
                type="button"
                disabled={!file}
                onClick={() => submit()}
                className="mt-5 w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {error && file ? 'Try again' : 'Generate my portfolio'}
              </button>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm text-slate-500">
                <span>No resume handy? Try a sample:</span>
                {SAMPLES.map((s) => (
                  <button
                    key={s.file}
                    type="button"
                    onClick={() => trySample(s)}
                    className="rounded-full border border-slate-300 px-3 py-1 text-slate-700 transition hover:border-indigo-400 hover:text-indigo-700"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <ParserBadge mode={parserMode} />

        <ol className="mt-12 grid w-full gap-4 sm:grid-cols-3">
          {[
            { icon: Upload, title: 'Upload', text: 'Drop in your resume as a PDF.' },
            { icon: ScanText, title: 'Extract', text: 'Your details are read and sorted into sections.' },
            { icon: LayoutTemplate, title: 'Publish', text: 'View your portfolio and download it as a website.' },
          ].map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="rounded-xl bg-white p-5 ring-1 ring-slate-200">
              <div className="flex items-center gap-2 text-sm font-semibold text-indigo-600">
                <Icon className="h-4 w-4" /> Step {i + 1}
              </div>
              <p className="mt-2 font-semibold">{title}</p>
              <p className="mt-1 text-sm text-slate-500">{text}</p>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}

function Progress({ step, fileName }) {
  return (
    <div className="py-4" aria-live="polite">
      <p className="text-center text-sm text-slate-500">
        Processing <span className="font-medium text-slate-700">{fileName}</span>
      </p>
      <ul className="mx-auto mt-6 max-w-xs space-y-3">
        {STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-3 text-sm">
            {i < step ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            ) : i === step ? (
              <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            ) : (
              <span className="h-5 w-5 rounded-full border-2 border-slate-200" />
            )}
            <span className={i <= step ? 'font-medium text-slate-800' : 'text-slate-400'}>{label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const PROVIDER_NAMES = { gemini: 'Gemini', claude: 'Claude' };

function ParserBadge({ mode }) {
  if (mode === undefined) return null;
  const parser = mode?.parser;
  const text =
    parser === 'llm'
      ? `AI parsing is on (${PROVIDER_NAMES[mode.provider] ?? mode.provider})`
      : parser === 'heuristic'
        ? 'Using the built-in rule-based parser (no AI key set)'
        : 'The server is not reachable. Start the backend to upload resumes.';
  const color = parser === 'llm' ? 'bg-emerald-500' : parser === 'heuristic' ? 'bg-amber-500' : 'bg-red-500';
  return (
    <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
      <span className={`h-2 w-2 rounded-full ${color}`} /> {text}
    </p>
  );
}
