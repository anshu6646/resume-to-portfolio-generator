import { emptyResume } from '../schema/resumeSchema.js';

/**
 * Rule-based resume parser: no API key needed.
 *
 * How it works:
 *  1. Find section headings ("Education", "Skills", ...) and cut the text into sections.
 *  2. Everything above the first heading is the header: name, headline, contact.
 *  3. Each section has its own small parser built on regexes and simple layout rules.
 *
 * It is less accurate than the LLM parser on unusual layouts, but it never
 * invents data: anything it is unsure about is left out.
 */

const SECTION_ALIASES = {
  about: ['summary', 'professional summary', 'profile', 'about', 'about me', 'objective', 'career objective', 'career summary'],
  education: ['education', 'academics', 'academic background', 'academic details', 'educational qualifications', 'qualifications'],
  experience: ['experience', 'work experience', 'professional experience', 'employment', 'employment history', 'work history', 'internships', 'internship', 'internship experience'],
  skills: ['skills', 'technical skills', 'core skills', 'key skills', 'core competencies', 'technologies', 'tech stack', 'skills & tools', 'skills and tools'],
  projects: ['projects', 'personal projects', 'academic projects', 'key projects', 'selected projects', 'technical projects'],
  certifications: ['certifications', 'certification', 'certificates', 'licenses & certifications', 'licenses and certifications', 'courses', 'certifications & courses'],
  achievements: ['achievements', 'awards', 'honors', 'honours', 'awards & achievements', 'achievements & awards', 'accomplishments', 'positions of responsibility', 'extracurricular activities', 'extra-curricular activities', 'leadership'],
};

const HEADING_LOOKUP = new Map(
  Object.entries(SECTION_ALIASES).flatMap(([section, names]) => names.map((n) => [n, section])),
);

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
const DATE = `(?:${MONTH}\\s*,?\\s*\\d{4}|\\d{1,2}\\/\\d{4}|\\d{4})`;
const DATE_RANGE_RE = new RegExp(`(${DATE})\\s*(?:-|–|—|to)\\s*(${DATE}|present|current|now|ongoing)`, 'i');
const SINGLE_DATE_RE = new RegExp(`(${DATE}|present)`, 'i');

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE_RE = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:[\w]+\.)?linkedin\.com\/[^\s|,]+/i;
const GITHUB_RE = /(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s|,]+/i;
// Bare domains must be lower case, so technology names like "Socket.IO" aren't taken for websites.
const URL_RE = /(?:https?:\/\/|www\.)[^\s|,]+|\b[a-z0-9-]+\.(?:dev|io|me|com|in|app|tech|site)(?:\/[^\s|,]*)?\b/;
const BULLET_RE = /^[•●▪◦‣∙○■□➢➤►\-*–]\s*/;

const INSTITUTION_RE = /\b(university|college|institute|school|academy|iit|iiit|nit|bits|vidyalaya|polytechnic)\b/i;
const DEGREE_RE = /\b(b\.?\s?tech|m\.?\s?tech|b\.?e\b|m\.?e\b|b\.?sc|m\.?sc|bca|mca|mba|bba|b\.?com|ph\.?d|bachelor|master|diploma|associate|class\s+(?:x|xii|10|12)|higher secondary|secondary|ssc|hsc|cbse|icse|intermediate|high school)\b/i;
const GRADE_RE = /\b((?:c?gpa|cpi|sgpa|percentage|grade|score)\s*[:\-]?\s*[\d.]+\s*(?:\/\s*[\d.]+|%)?|[\d.]+\s*(?:\/\s*10)?\s*c?gpa|\d{2,3}(?:\.\d+)?\s*%)/i;
const ROLE_RE = /\b(intern|internship|engineer|developer|analyst|manager|designer|lead|consultant|associate|assistant|scientist|architect|trainee|fellow|researcher|administrator|specialist|coordinator|executive|officer|head|founder|volunteer|member|tutor|teaching)\b/i;

// ---------------------------------------------------------------------------

export function parseWithHeuristics(rawText) {
  const resume = emptyResume();
  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
  const { header, sections } = splitSections(lines);

  parseHeader(header, resume);
  parseContact(rawText, resume.contact);

  if (sections.about) resume.about = joinParagraph(sections.about);
  if (sections.skills) resume.skills = parseSkills(sections.skills);
  if (sections.education) resume.education = parseEducation(sections.education);
  if (sections.experience) resume.experience = parseExperience(sections.experience);
  if (sections.projects) resume.projects = parseProjects(sections.projects);
  if (sections.certifications) resume.certifications = parseCertifications(sections.certifications);
  if (sections.achievements) resume.achievements = toItems(sections.achievements);

  return resume;
}

// ---------------------------------------------------------------------------
// Splitting into sections

function headingFor(line) {
  if (line.length > 45) return null;
  const key = line.toLowerCase().replace(/[:|]+$/, '').replace(/\s+/g, ' ').trim();
  return HEADING_LOOKUP.get(key) ?? null;
}

function splitSections(lines) {
  const header = [];
  const sections = {};
  let current = null;
  for (const line of lines) {
    const section = headingFor(line);
    if (section) {
      current = section;
      sections[current] ??= [];
    } else if (current) {
      sections[current].push(line);
    } else {
      header.push(line);
    }
  }
  return { header, sections };
}

// ---------------------------------------------------------------------------
// Header and contact

const isContactLine = (l) =>
  EMAIL_RE.test(l) || LINKEDIN_RE.test(l) || GITHUB_RE.test(l) || URL_RE.test(l) || /\d{5,}/.test(l.replace(/[\s-]/g, ''));

function parseHeader(header, resume) {
  const candidates = header.filter((l) => !isContactLine(l));
  const nameLine = candidates.find((l) => /^[A-Za-z][A-Za-z.'\- ]{1,50}$/.test(l) && l.split(/\s+/).length <= 5);
  if (nameLine) resume.name = toTitleCase(nameLine);

  const rest = candidates.filter((l) => l !== nameLine);
  const headline = rest.find((l) => l.length <= 80 && !/[.!?]$/.test(l));
  if (headline) resume.headline = headline.replace(/\s*[|•]\s*/g, ' | ');

  // A long sentence-like line in the header is usually a summary.
  const summary = rest.filter((l) => l !== headline && l.length > 80);
  if (summary.length) resume.about = summary.join(' ');
}

function parseContact(text, contact) {
  contact.email = text.match(EMAIL_RE)?.[0] ?? null;
  contact.linkedin = text.match(LINKEDIN_RE)?.[0] ?? null;
  contact.github = text.match(GITHUB_RE)?.[0] ?? null;

  const phone = text.match(PHONE_RE)?.[0];
  if (phone && phone.replace(/\D/g, '').length >= 10 && phone.replace(/\D/g, '').length <= 13) contact.phone = phone.trim();

  // A personal website: any other URL in the first part of the resume.
  const head = text.slice(0, 600);
  const website = head
    .split(/[\s|,]+/)
    .find((tok) => URL_RE.test(tok) && !EMAIL_RE.test(tok) && !LINKEDIN_RE.test(tok) && !GITHUB_RE.test(tok));
  if (website) contact.website = website;

  // Location: a "City, State/Country" pattern on a contact line.
  const loc = head.split('\n').flatMap((l) => l.split(/\s*[|•]\s*/)).find((p) =>
    /^[A-Z][A-Za-z .]+,\s*[A-Z][A-Za-z .]+$/.test(p.trim()),
  );
  if (loc) contact.location = loc.trim();
}

// ---------------------------------------------------------------------------
// Skills

function parseSkills(lines) {
  const groups = [];
  const loose = [];
  for (const raw of lines) {
    const line = raw.replace(BULLET_RE, '');
    const m = line.match(/^([A-Za-z &/+-]{2,40}):\s*(.+)$/);
    if (m) groups.push({ category: m[1].trim(), items: splitList(m[2]) });
    else loose.push(...splitList(line));
  }
  if (loose.length) groups.push({ category: 'Skills', items: loose });
  return groups;
}

// ---------------------------------------------------------------------------
// Entries (education / experience / projects)

/**
 * Groups lines into entries. Bullet lines belong to the current entry's body;
 * a short non-bullet line after a body starts a new entry.
 */
function groupEntries(lines, startsNewEntry = () => false) {
  const entries = [];
  let cur = null;
  for (const line of lines) {
    const isBullet = BULLET_RE.test(line);
    const text = line.replace(BULLET_RE, '').trim();
    if (!text) continue;

    if (isBullet) {
      if (!cur) entries.push((cur = { header: [], body: [] }));
      cur.body.push(text);
    } else if (cur && cur.body.length && /^[a-z(]/.test(text)) {
      // Lower-case start: a bullet that wrapped onto the next line.
      cur.body[cur.body.length - 1] += ` ${text}`;
    } else if (!cur || (cur.body.length && text.length <= 100) || startsNewEntry(text, cur)) {
      entries.push((cur = { header: [text], body: [] }));
    } else if (cur.body.length) {
      cur.body.push(text);
    } else {
      cur.header.push(text);
    }
  }
  return entries;
}

function takeDates(text) {
  const range = text.match(DATE_RANGE_RE);
  if (range) return { startDate: range[1], endDate: capitalise(range[2]), rest: text.replace(range[0], '') };
  const single = text.match(SINGLE_DATE_RE);
  if (single) return { startDate: null, endDate: capitalise(single[1]), rest: text.replace(single[0], '') };
  return { startDate: null, endDate: null, rest: text };
}

function parseEducation(lines) {
  const entries = groupEntries(lines, (text, cur) =>
    INSTITUTION_RE.test(text) && cur.header.some((h) => INSTITUTION_RE.test(h)),
  );
  return entries.map(({ header, body }) => {
    const all = [...header, ...body];
    const joined = all.join(' | ');
    const { startDate, endDate } = takeDates(joined);
    const parts = all.flatMap((l) => l.split(/\s*[|,–—]\s*|\s+-\s+/)).map((p) => cleanPart(p)).filter(Boolean);
    // Prefer the whole line ("IIIT, Kota") so the campus or city is kept.
    const institutionLine = all.find((l) => INSTITUTION_RE.test(l) && !DEGREE_RE.test(l) && !DATE_RANGE_RE.test(l));
    const institution = institutionLine
      ? cleanPart(institutionLine)
      : (parts.find((p) => INSTITUTION_RE.test(p)) ?? null);
    const degreePart = parts.find((p) => DEGREE_RE.test(p) && !institution?.includes(p)) ?? null;
    let degree = degreePart;
    let field = null;
    const inMatch = degreePart?.match(/^(.*?)\s+(?:in|of)\s+(.+)$/i);
    if (inMatch && DEGREE_RE.test(inMatch[1])) [degree, field] = [inMatch[1], inMatch[2]];
    return {
      institution,
      degree,
      field,
      startDate,
      endDate,
      grade: joined.match(GRADE_RE)?.[0]?.trim() ?? null,
    };
  });
}

function parseExperience(lines) {
  return groupEntries(lines).map(({ header, body }) => {
    const { startDate, endDate, rest } = takeDates(header.join(' | '));
    const parts = rest.split(/\s*[|,–—@]\s*|\s+-\s+|\s+at\s+/i).map(cleanPart).filter(Boolean);
    const role = parts.find((p) => ROLE_RE.test(p)) ?? null;
    const others = parts.filter((p) => p !== role);
    const company = others[0] ?? null;
    const location = others.find((p, i) => i > 0 && /^[A-Z][a-zA-Z .]+$/.test(p) && p.split(' ').length <= 3) ?? null;
    return {
      company,
      role,
      type: /intern/i.test(rest) ? 'Internship' : null,
      location,
      startDate,
      endDate,
      highlights: body,
    };
  });
}

function parseProjects(lines) {
  return groupEntries(lines).map(({ header, body }) => {
    const headerText = header.join(' | ');
    const findLink = (t) => t.match(GITHUB_RE)?.[0] ?? t.match(URL_RE)?.[0] ?? null;
    const link = findLink(headerText) ?? body.map(findLink).find(Boolean) ?? null;
    const { rest } = takeDates(link ? headerText.replace(link, '') : headerText);

    // "Name | React, Node.js" or "Name (React, Node.js)"
    let [name, ...techParts] = rest.split(/\s*[|–—]\s*|\s+-\s+/).map(cleanPart).filter(Boolean);
    const paren = name?.match(/^(.*?)\s*\((.+)\)$/);
    if (paren) [name, techParts] = [paren[1], [paren[2], ...techParts]];

    const techStack = techParts.flatMap(splitList);
    const description = [];
    for (const b of body) {
      const tech = b.match(/^(?:tech(?:nologies)?(?: stack| used)?|stack|tools|built with)\s*:\s*(.+)$/i);
      if (tech) techStack.push(...splitList(tech[1]));
      else if (b !== link) description.push(link ? b.replace(link, '').trim() : b);
    }
    return {
      name: name || 'Project',
      description: description.length ? description.join(' ') : null,
      techStack: [...new Set(techStack)],
      link,
    };
  });
}

function parseCertifications(lines) {
  return toItems(lines).map((item) => {
    const { endDate, rest } = takeDates(item);
    const [name, issuer] = rest.split(/\s*[|–—,]\s*|\s+-\s+|\s+by\s+/i).map(cleanPart).filter(Boolean);
    return { name: name || item, issuer: issuer ?? null, date: endDate };
  });
}

// ---------------------------------------------------------------------------
// Small helpers

/** Turns lines into list items, joining lines that wrapped. */
function toItems(lines) {
  const items = [];
  for (const line of lines) {
    const isBullet = BULLET_RE.test(line);
    const text = line.replace(BULLET_RE, '').trim();
    if (!text) continue;
    if (!isBullet && items.length && /^[a-z(]/.test(text)) items[items.length - 1] += ` ${text}`;
    else items.push(text);
  }
  return items;
}

function splitList(text) {
  return text
    .split(/\s*[,;|•·]\s*/)
    .map((s) => s.replace(BULLET_RE, '').replace(/\.$/, '').trim())
    .filter((s) => s && s.length <= 40);
}

const joinParagraph = (lines) => lines.map((l) => l.replace(BULLET_RE, '')).join(' ').replace(/\s+/g, ' ').trim();
const cleanPart = (p) => p.replace(/^[\s|,–—-]+|[\s|,–—-]+$/g, '').trim();
const capitalise = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

function toTitleCase(s) {
  // Only change names written in ALL CAPS; keep the person's own casing otherwise.
  if (s !== s.toUpperCase()) return s.trim();
  return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).trim();
}
