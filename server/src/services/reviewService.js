/**
 * Finds extracted fields that the user should double-check before the
 * portfolio is generated.
 *
 * The main check is "grounding": every value should appear in the resume's
 * own text. If it doesn't, the parser (usually the AI) may have misread or
 * invented it. We also flag important fields that are missing.
 *
 * Each flag is { path, reason }, where path names the field in the resume
 * data, e.g. "experience.0.role" or "contact.email".
 */

const REASONS = {
  notInResume: 'Not found in your resume text. Please check it is correct.',
  partly: 'Parts of this text don\'t match your resume. Check nothing was added or changed.',
  missingName: 'No name was found. Add it so the portfolio has a title.',
  missingEmail: 'No email was found. Add one so visitors can contact you.',
  missingRole: 'The job title could not be detected.',
  missingCompany: 'The company name could not be detected.',
  missingInstitution: 'The school or university could not be detected.',
};

/** Lower-case letters and digits only, so spacing, punctuation and case don't matter. */
const squash = (s) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/^https?:\/\/(www\.)?/, '')
    .replace(/[^a-z0-9]+/g, '');

const words = (s) => (s.normalize('NFKD').toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => w.length >= 3);

export function buildReviewFlags(resume, text) {
  const flags = [];
  const flag = (path, reason) => flags.push({ path, reason });

  // Missing fields: worth flagging whatever the parser.
  if (!resume.name) flag('name', REASONS.missingName);
  if (!resume.contact.email) flag('contact.email', REASONS.missingEmail);
  resume.experience.forEach((e, i) => {
    if (!e.role) flag(`experience.${i}.role`, REASONS.missingRole);
    if (!e.company) flag(`experience.${i}.company`, REASONS.missingCompany);
  });
  resume.education.forEach((e, i) => {
    if (!e.institution) flag(`education.${i}.institution`, REASONS.missingInstitution);
  });

  // Grounding checks need the PDF's text (a scanned PDF has none).
  if (!text) return { verified: false, flags };

  const haystack = squash(text);
  const digits = text.replace(/\D/g, '');
  const textWords = new Set(words(text));

  const inText = (value) => {
    const needle = squash(value);
    return !needle || haystack.includes(needle);
  };
  /** Long text may be lightly cleaned up, so check that most of its words appear. */
  const mostlyInText = (value) => {
    const w = words(value);
    return !w.length || w.filter((x) => textWords.has(x)).length / w.length >= 0.85;
  };
  const checkShort = (path, value) => value && !inText(value) && flag(path, REASONS.notInResume);
  const checkLong = (path, value) => value && !mostlyInText(value) && flag(path, REASONS.partly);
  const checkList = (path, items) => {
    const missing = items.filter((item) => !inText(item));
    if (missing.length) flag(path, `Not found in your resume text: ${missing.join(', ')}. Please check.`);
  };

  checkShort('name', resume.name);
  checkShort('headline', resume.headline);
  checkLong('about', resume.about);

  const c = resume.contact;
  checkShort('contact.email', c.email);
  checkShort('contact.location', c.location);
  checkShort('contact.linkedin', c.linkedin);
  checkShort('contact.github', c.github);
  checkShort('contact.website', c.website);
  if (c.phone && !digits.includes(c.phone.replace(/\D/g, ''))) flag('contact.phone', REASONS.notInResume);

  resume.experience.forEach((e, i) => {
    for (const key of ['role', 'company', 'location', 'startDate', 'endDate']) checkShort(`experience.${i}.${key}`, e[key]);
    if (e.highlights.some((h) => !mostlyInText(h))) flag(`experience.${i}.highlights`, REASONS.partly);
  });

  resume.education.forEach((e, i) => {
    for (const key of ['institution', 'degree', 'field', 'startDate', 'endDate', 'grade']) checkShort(`education.${i}.${key}`, e[key]);
  });

  resume.projects.forEach((p, i) => {
    checkShort(`projects.${i}.name`, p.name);
    checkShort(`projects.${i}.link`, p.link);
    checkShort(`projects.${i}.repo`, p.repo);
    checkLong(`projects.${i}.description`, p.description);
    checkList(`projects.${i}.techStack`, p.techStack);
  });

  resume.skills.forEach((g, i) => checkList(`skills.${i}.items`, g.items));

  resume.certifications.forEach((x, i) => {
    for (const key of ['name', 'issuer', 'date']) checkShort(`certifications.${i}.${key}`, x[key]);
  });

  if (resume.achievements.some((a) => !mostlyInText(a))) flag('achievements', REASONS.partly);

  return { verified: true, flags };
}
