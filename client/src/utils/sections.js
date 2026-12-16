/**
 * Decides which portfolio sections to show, in order.
 * A section is listed only when the resume has data for it, so the navbar
 * and the page never show an empty section.
 *
 * To add a new section: add a field to the server schema, add a component,
 * and add one line here.
 */
export function getSections(resume) {
  const c = resume.contact ?? {};
  const hasContact = Boolean(c.email || c.phone || c.linkedin || c.github || c.website);

  return [
    { id: 'about', label: 'About', show: Boolean(resume.about) },
    { id: 'experience', label: 'Experience', show: resume.experience?.length > 0 },
    { id: 'projects', label: 'Projects', show: resume.projects?.length > 0 },
    { id: 'skills', label: 'Skills', show: resume.skills?.length > 0 },
    { id: 'education', label: 'Education', show: resume.education?.length > 0 },
    {
      id: 'achievements',
      label: resume.certifications?.length && !resume.achievements?.length ? 'Certifications' : 'Achievements',
      show: resume.certifications?.length > 0 || resume.achievements?.length > 0,
    },
    { id: 'contact', label: 'Contact', show: hasContact },
  ].filter((s) => s.show);
}

/** "Alex Sharma" -> "AS". */
export const initials = (name) =>
  (name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'ME';

/** "Jul 2023" + "Present" -> "Jul 2023 – Present"; handles either side missing. */
export const dateRange = (start, end) => [start, end].filter(Boolean).join(' – ');

/** Shows a link without the "https://www." clutter. */
export const prettyUrl = (url) => url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
