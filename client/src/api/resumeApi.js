/** Thin wrapper around the backend API. All errors become friendly messages. */

export const MAX_FILE_SIZE_MB = 5;

export class ApiError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

/** Checks a file in the browser before uploading it. Returns an error message or null. */
export function validateFile(file) {
  if (!file) return 'Please choose a file.';
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (!isPdf) return 'Only PDF files are accepted. Please upload your resume as a PDF.';
  if (file.size === 0) return 'This file is empty.';
  if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) return `The file is too large. The maximum size is ${MAX_FILE_SIZE_MB} MB.`;
  return null;
}

/** Uploads a PDF and returns { resume, meta }. */
export async function parseResume(file, { signal } = {}) {
  const body = new FormData();
  body.append('resume', file);
  const data = await request('/api/resume/parse', { method: 'POST', body, signal });
  if (!data?.resume) throw new ApiError('The server sent an unexpected response. Please try again.', 'BAD_RESPONSE');
  return data;
}

/**
 * Asks the AI to improve the wording of resume text.
 * items: [{ id, text }]  ->  { suggestions: [{ id, text }], dropped }
 */
export async function enhanceText(items, { signal } = {}) {
  const data = await request('/api/resume/enhance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
    signal,
  });
  if (!Array.isArray(data?.suggestions)) {
    throw new ApiError('The server sent an unexpected response. Please try again.', 'BAD_RESPONSE');
  }
  return data;
}

/**
 * Asks for a short About text for a resume that has none.
 * -> { about, source: "ai" | "template" }   (about is null if there's too little to go on)
 */
export function writeSummary(resume, { signal } = {}) {
  return request('/api/resume/summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resume }),
    signal,
  });
}

/** fetch() + JSON, with every failure turned into an ApiError with a friendly message. */
async function request(url, options) {
  let res;
  try {
    res = await fetch(url, options);
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Could not reach the server. Make sure the backend is running and try again.', 'NETWORK');
  }

  const data = await res.json().catch(() => null);
  // A 5xx with no JSON body comes from a proxy, not from our API: the backend is down.
  if (!res.ok && !data && res.status >= 500) {
    throw new ApiError('Could not reach the server. Make sure the backend is running and try again.', 'NETWORK');
  }
  if (!res.ok) {
    throw new ApiError(
      data?.error?.message ?? `The server returned an error (${res.status}). Please try again.`,
      data?.error?.code ?? 'HTTP_ERROR',
    );
  }
  return data;
}

/**
 * Which parser the server will use: { parser: "llm" | "heuristic", provider: "gemini" | "claude" | null },
 * or null if the server can't be reached.
 */
export async function getParserMode() {
  try {
    const res = await fetch('/api/health');
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}
