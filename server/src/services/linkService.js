/**
 * Clickable links in the PDF.
 *
 * Most resumes hide their URLs behind words like "GitHub", "LinkedIn" or
 * "Live demo", so the URL never appears in the plain text. pdf-parse can
 * write each link in place as a Markdown link, "[GitHub](https://github.com/x)".
 * This module separates that into plain text plus a list of links, and fills
 * empty contact/project link fields from them.
 */

const MD_LINK_RE = /\[([^\]\n]*)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)/g;

/**
 * "Snappy | [Live](https://a.app) | [GitHub](https://github.com/x/snappy)"
 * -> { text: "Snappy | Live | GitHub", lines: [{ text, links: [{ text, url }] }] }
 */
export function splitLinks(linkedText) {
  const lines = linkedText.split('\n').map((line) => ({
    text: line.replace(MD_LINK_RE, '$1'),
    links: [...line.matchAll(MD_LINK_RE)].map((m) => ({ text: m[1].trim(), url: m[2] })),
  }));
  return { text: lines.map((l) => l.text).join('\n'), lines };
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
      for (const link of generic) text = text.replace(link.text, '');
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
    .filter((l) => l.links.some((link) => !link.url.startsWith('mailto:')))
    .map((l) => l.links.reduce((s, link) => s.replace(link.text, `[${link.text}](${link.url})`), l.text).trim());
}

/** What a URL points to: a LinkedIn profile, a GitHub profile, a code repository, an email, or another website. */
export function classifyUrl(url) {
  if (/^mailto:/i.test(url)) return 'email';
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
  const all = lines.flatMap((line, index) => line.links.map((link) => ({ ...link, index, kind: classifyUrl(link.url) })));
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
    const site = all.find((l) => l.kind === 'web' && l.index < 6 && !used.has(l.url));
    if (site) c.website = take(site);
  }
  return resume;
}
