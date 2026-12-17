import { ResumeSchema } from '../schema/resumeSchema.js';

/**
 * Cleans parser output so the frontend can trust it:
 *  - trims strings and turns empty / placeholder values ("N/A") into null
 *  - drops list entries that have no real content
 *  - removes duplicate skills
 *  - makes links clickable (adds https:// when missing)
 * Finally the result is validated against ResumeSchema.
 */

const PLACEHOLDERS = new Set(['', 'n/a', 'na', 'none', 'null', 'undefined', '-', 'not specified', 'not mentioned']);

const clean = (v) => {
  if (typeof v !== 'string') return null;
  const s = v.replace(/\s+/g, ' ').trim();
  return PLACEHOLDERS.has(s.toLowerCase()) ? null : s;
};

const cleanList = (arr) => [...new Set((arr ?? []).map(clean).filter(Boolean))];

export function toUrl(value) {
  const s = clean(value);
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(s)) return `https://${s}`;
  return null; // not a usable link (e.g. just a username)
}

/** github.com/user/repo (not just github.com/user). */
const isRepoUrl = (url) => /^https?:\/\/(?:www\.)?(?:github\.com|gitlab\.com|bitbucket\.org)\/[^/\s]+\/[^/\s]+/i.test(url);

/** True when an object has at least one non-empty field. */
const hasContent = (obj) =>
  Object.values(obj).some((v) => (Array.isArray(v) ? v.length > 0 : v !== null && v !== undefined));

export function normalizeResume(input) {
  const r = input ?? {};
  const c = r.contact ?? {};

  const resume = {
    name: clean(r.name),
    headline: clean(r.headline),
    about: clean(r.about),
    contact: {
      email: clean(c.email)?.replace(/^mailto:/i, '') ?? null,
      phone: clean(c.phone),
      location: clean(c.location),
      linkedin: toUrl(c.linkedin),
      github: toUrl(c.github),
      website: toUrl(c.website),
    },
    education: (r.education ?? [])
      .map((e) => ({
        institution: clean(e.institution),
        degree: clean(e.degree),
        field: clean(e.field),
        startDate: clean(e.startDate),
        endDate: clean(e.endDate),
        grade: clean(e.grade),
      }))
      .filter((e) => e.institution || e.degree),
    experience: (r.experience ?? [])
      .map((e) => ({
        company: clean(e.company),
        role: clean(e.role),
        type: clean(e.type),
        location: clean(e.location),
        startDate: clean(e.startDate),
        endDate: clean(e.endDate),
        highlights: cleanList(e.highlights),
      }))
      .filter((e) => e.company || e.role),
    skills: mergeSkillGroups(r.skills ?? []),
    projects: (r.projects ?? [])
      .map((p) => ({
        name: clean(p.name),
        description: clean(p.description),
        techStack: cleanList(p.techStack),
        link: toUrl(p.link),
        repo: toUrl(p.repo),
      }))
      // A repository given as the project's "link" belongs in "repo".
      .map((p) => (p.link && !p.repo && isRepoUrl(p.link) ? { ...p, link: null, repo: p.link } : p))
      .filter((p) => p.name),
    certifications: (r.certifications ?? [])
      .map((x) => ({ name: clean(x.name), issuer: clean(x.issuer), date: clean(x.date) }))
      .filter((x) => x.name),
    achievements: cleanList(r.achievements),
  };

  return ResumeSchema.parse(resume);
}

/** Merges groups with the same category and removes duplicate skills across groups. */
function mergeSkillGroups(groups) {
  const seen = new Set();
  const byCategory = new Map();
  for (const g of groups) {
    const category = clean(g.category) ?? 'Skills';
    const items = cleanList(g.items).filter((item) => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (!items.length) continue;
    byCategory.set(category, [...(byCategory.get(category) ?? []), ...items]);
  }
  return [...byCategory].map(([category, items]) => ({ category, items }));
}

/**
 * True when the parsed resume has enough content to build a portfolio:
 * at least one structured section (experience, skills, ...), or a name
 * together with contact details. A paragraph of text on its own ("about")
 * doesn't count, so a random PDF (a story, an invoice) fails this check.
 */
export function isUsable(resume) {
  const { name, headline, about, contact, ...sections } = resume;
  return hasContent(sections) || (Boolean(name) && hasContent(contact));
}
