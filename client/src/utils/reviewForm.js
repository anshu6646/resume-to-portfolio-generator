/**
 * The review screen edits a "form" copy of the resume where every value is a
 * plain string, so each one fits a text input:
 *   - lists of sentences (experience highlights, achievements) -> one per line
 *   - lists of words (skills, tech stack)                       -> comma separated
 *   - null                                                      -> ''
 * The form keeps the resume's structure, so review flags such as
 * "experience.0.role" point at the same place in both.
 */

const s = (v) => v ?? '';
const lines = (arr) => (arr ?? []).join('\n');
const commas = (arr) => (arr ?? []).join(', ');

export function toForm(resume) {
  const c = resume.contact ?? {};
  return {
    name: s(resume.name),
    headline: s(resume.headline),
    about: s(resume.about),
    contact: {
      email: s(c.email),
      phone: s(c.phone),
      location: s(c.location),
      linkedin: s(c.linkedin),
      github: s(c.github),
      website: s(c.website),
    },
    experience: resume.experience.map((e) => ({
      role: s(e.role),
      company: s(e.company),
      type: s(e.type),
      location: s(e.location),
      startDate: s(e.startDate),
      endDate: s(e.endDate),
      highlights: lines(e.highlights),
    })),
    education: resume.education.map((e) => ({
      institution: s(e.institution),
      degree: s(e.degree),
      field: s(e.field),
      startDate: s(e.startDate),
      endDate: s(e.endDate),
      grade: s(e.grade),
    })),
    projects: resume.projects.map((p) => ({
      name: s(p.name),
      description: s(p.description),
      techStack: commas(p.techStack),
      link: s(p.link),
      repo: s(p.repo),
    })),
    skills: resume.skills.map((g) => ({ category: s(g.category), items: commas(g.items) })),
    certifications: resume.certifications.map((x) => ({ name: s(x.name), issuer: s(x.issuer), date: s(x.date) })),
    achievements: lines(resume.achievements),
  };
}

// ---- form -> resume -------------------------------------------------------

const text = (v) => v.replace(/\s+/g, ' ').trim() || null;
const paragraph = (v) => v.trim() || null;
const splitLines = (v) => v.split('\n').map((x) => x.trim()).filter(Boolean);
const splitCommas = (v) => [...new Set(v.split(',').map((x) => x.trim()).filter(Boolean))];

/** Makes "github.com/me" a usable link; anything that isn't a link is dropped. */
function url(v) {
  const t = v.trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) return t;
  return /^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(t) ? `https://${t}` : null;
}

/**
 * Converts each entry of a list section and drops the ones the user removed
 * (marked { _removed: true }) or left empty. It records where each kept entry
 * ends up, so review flags like "experience.2.role" can follow their entry.
 */
function convertList(form, section, convert, keep, indexMap) {
  const out = [];
  indexMap[section] = {};
  form[section].forEach((entry, i) => {
    if (entry._removed) return;
    const value = convert(entry);
    if (!keep(value)) return;
    indexMap[section][i] = out.length;
    out.push(value);
  });
  return out;
}

/** Returns { resume, indexMap }; indexMap[section][oldIndex] = newIndex. */
export function fromForm(form) {
  const c = form.contact;
  const indexMap = {};
  const list = (section, convert, keep) => convertList(form, section, convert, keep, indexMap);
  const resume = {
    name: text(form.name),
    headline: text(form.headline),
    about: paragraph(form.about),
    contact: {
      email: text(c.email.replace(/^mailto:/i, '')),
      phone: text(c.phone),
      location: text(c.location),
      linkedin: url(c.linkedin),
      github: url(c.github),
      website: url(c.website),
    },
    experience: list(
      'experience',
      (e) => ({
        role: text(e.role),
        company: text(e.company),
        type: text(e.type),
        location: text(e.location),
        startDate: text(e.startDate),
        endDate: text(e.endDate),
        highlights: splitLines(e.highlights),
      }),
      (e) => e.role || e.company,
    ),
    education: list(
      'education',
      (e) => ({
        institution: text(e.institution),
        degree: text(e.degree),
        field: text(e.field),
        startDate: text(e.startDate),
        endDate: text(e.endDate),
        grade: text(e.grade),
      }),
      (e) => e.institution || e.degree,
    ),
    projects: list(
      'projects',
      (p) => ({ name: text(p.name), description: paragraph(p.description), techStack: splitCommas(p.techStack), link: url(p.link), repo: url(p.repo) }),
      (p) => p.name,
    ),
    skills: list(
      'skills',
      (g) => ({ category: text(g.category) ?? 'Skills', items: splitCommas(g.items) }),
      (g) => g.items.length > 0,
    ),
    certifications: list(
      'certifications',
      (x) => ({ name: text(x.name), issuer: text(x.issuer), date: text(x.date) }),
      (x) => x.name,
    ),
    achievements: splitLines(form.achievements),
  };
  return { resume, indexMap };
}

/**
 * Moves review flags to their entries' new positions after fromForm,
 * dropping flags whose entry is gone.
 */
export function remapFlags(flags, indexMap) {
  return flags.flatMap((f) => {
    const [section, index, ...rest] = f.path.split('.');
    if (!(section in indexMap) || index === undefined) return [f];
    const next = indexMap[section][index];
    return next === undefined ? [] : [{ ...f, path: [section, next, ...rest].join('.') }];
  });
}

// ---- reading and writing by path ("experience.0.role") --------------------

export const getAt = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);

/** Returns a copy of obj with the value at path replaced. */
export function setAt(obj, path, value) {
  const [key, ...rest] = path.split('.');
  const copy = Array.isArray(obj) ? [...obj] : { ...obj };
  copy[key] = rest.length ? setAt(obj[key], rest.join('.'), value) : value;
  return copy;
}
