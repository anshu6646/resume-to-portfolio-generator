/**
 * Clickable links in the PDF.
 *
 * Most resumes hide their URLs behind words like "GitHub", "LinkedIn" or
 * "Live demo", so the URL never appears in the plain text. The PDF's link
 * annotations still have them: this module puts each one back on the line
 * where it appears and fills empty contact/project link fields from them.
 */

/** Visible link text without icon glyphs: "ð LinkedIn" -> "LinkedIn", "GitHub 2" -> "GitHub". */
export const anchorWords = (raw) =>
  (raw ?? '')
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]{2,}/u.test(w))
    .join(' ');

/**
 * Puts the PDF's link annotations ([{ text, url }] in page order) back on the
 * lines of text where they appear. Many resumes put icons inside links
 * ("ð LinkedIn", "GitHub 2"), so each link is found by its visible text,
 * searching forward from the previous link: two "GitHub" links on different
 * project lines each land on their own line.
 * Links that can't be placed are kept on an extra line at the end.
 */
export function placeLinks(text, annotations) {
  const lines = text.split('\n').map((t) => ({ text: t, links: [] }));
  const leftover = [];
  let line = 0;
  let offset = 0;

  for (const a of annotations) {
    if (!a?.url) continue;
    const raw = (a.text ?? '').trim();
    const words = anchorWords(raw);
    const link = { text: words, raw, url: a.url };
    let placed = false;
    for (const needle of [raw, words].filter(Boolean)) {
      for (let i = line; i < lines.length && !placed; i++) {
        const at = lines[i].text.indexOf(needle, i === line ? offset : 0);
        if (at >= 0) {
          lines[i].links.push({ ...link, raw: needle });
          [line, offset, placed] = [i, at + needle.length, true];
        }
      }
      if (placed) break;
    }
    if (!placed) leftover.push(link);
  }
  if (leftover.length) lines.push({ text: '', links: leftover, unplaced: true });
  return { text, lines };
}

/** Link words that only say "click here" ("Live", "GitHub"...), not content. */
const GENERIC_ANCHOR_RE =
  /^(?:live(?: demo| site| link)?|demo|link|website|site|portfolio|github|gitlab|git|code|source(?: code)?|repo(?:sitory)?|linkedin|view|preview|app|deployed|website link|project link|\W*)$/i;

/**
 * Plain text for the rule-based parser, with "click here" words removed, so
 * "QuickChat | Live | GitHub" doesn't make "Live" and "GitHub" look like technologies.
 */
export function textWithoutLinkWords(lines) {
  return lines
    .map((line) => {
      const generic = line.links.filter((link) => GENERIC_ANCHOR_RE.test(link.text));
      if (!generic.length) return line.text;
      let text = line.text;
      for (const link of generic) text = text.replace(link.raw ?? link.text, '');
      return text
        .replace(/(?:\s*[|•·,]\s*){2,}/g, ' | ') // collapse separators left behind
        .replace(/^\s*[|•·,]\s*|\s*[|•·,]\s*$/g, '')
        .trim();
    })
    .join('\n');
}

/** The lines that contain links, written as [text](url), for the AI prompt. */
export function linkLinesForPrompt(lines) {
  return lines
    .filter((l) => l.links.some((link) => classifyUrl(link.url) !== 'email' && classifyUrl(link.url) !== 'phone'))
    .map((l) => {
      if (!l.text) return l.links.map((link) => `[${link.text}](${link.url})`).join(' | ');
      return l.links.reduce((s, link) => s.replace(link.raw ?? link.text, `[${link.text}](${link.url})`), l.text).trim();
    });
}

/** What a URL points to: a LinkedIn profile, a GitHub profile, a code repository, an email, or another website. */
export function classifyUrl(url) {
  if (/^mailto:/i.test(url)) return 'email';
  if (/^tel:/i.test(url)) return 'phone';
  if (!/^https?:\/\//i.test(url)) return 'other';
  let u;
  try {
    u = new URL(url);
  } catch {
    return 'other';
  }
  const host = u.hostname.replace(/^www\./, '').toLowerCase();
  const segments = u.pathname.split('/').filter(Boolean);
  if (host.endsWith('linkedin.com')) return 'linkedin';
  if (host === 'github.com' || host === 'gitlab.com' || host === 'bitbucket.org') {
    if (segments.length === 1) return host === 'github.com' ? 'githubProfile' : 'other';
    if (segments.length >= 2) return 'repo';
    return 'other';
  }
  return 'web';
}

const squash = (s) => (s ?? '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Fills EMPTY link fields from the PDF's links (never overwrites a value):
 *  - contact.linkedin / contact.github from profile links,
 *  - each project's repo/link from links on the project's own lines,
 *    or a repository whose name matches the project name,
 *  - contact.website from another link at the top of the resume.
 * A project link that is really a repository is moved to "repo".
 */
export function attachLinks(resume, lines) {
  // Links whose line is unknown have no position: they can't belong to a project by position.
  const all = lines.flatMap((line, index) =>
    line.links.map((link) => ({ ...link, index: line.unplaced ? -1 : index, kind: classifyUrl(link.url) })),
  );
  const used = new Set();
  const take = (link) => {
    used.add(link.url);
    return link.url;
  };

  const c = resume.contact;
  const first = (kind) => all.find((l) => l.kind === kind && !used.has(l.url));
  if (!c.linkedin && first('linkedin')) c.linkedin = take(first('linkedin'));
  if (!c.github && first('githubProfile')) c.github = take(first('githubProfile'));

  // Where each project starts: the first line (after the previous project) that begins with its name.
  let from = 0;
  const starts = resume.projects.map((p) => {
    const key = squash(p.name).slice(0, 24);
    if (key.length < 3) return -1;
    const i = lines.findIndex((l, idx) => idx >= from && squash(l.text).startsWith(key));
    if (i >= 0) from = i + 1;
    return i;
  });

  resume.projects.forEach((p, n) => {
    if (p.link && classifyUrl(p.link) === 'repo' && !p.repo) [p.repo, p.link] = [p.link, null];

    const start = starts[n];
    const nextStarts = starts.slice(n + 1).filter((s) => s > start);
    const end = start >= 0 ? Math.min(nextStarts[0] ?? Infinity, start + 6) : -1;
    const own = start >= 0 ? all.filter((l) => l.index >= start && l.index < end && !used.has(l.url)) : [];

    // Or a repository named after the project, wherever it is ("github.com/me/snappy" for "Snappy").
    const nameKey = squash(p.name.split(/\s[-–—|:(]\s?/)[0]);
    const byName = all.filter(
      (l) => l.kind === 'repo' && !used.has(l.url) && nameKey.length >= 4 && squash(new URL(l.url).pathname.split('/')[2]) === nameKey,
    );

    if (!p.repo) {
      const repo = own.find((l) => l.kind === 'repo') ?? byName[0];
      if (repo) p.repo = take(repo);
    }
    if (!p.link) {
      const live = own.find((l) => l.kind === 'web');
      if (live) p.link = take(live);
    }
    if (p.repo) used.add(p.repo);
    if (p.link) used.add(p.link);
  });

  // A personal website: an unused web link in the first few lines (the header).
  if (!c.website) {
    const site = all.find((l) => l.kind === 'web' && l.index >= 0 && l.index < 6 && !used.has(l.url));
    if (site) c.website = take(site);
  }
  return resume;
}
