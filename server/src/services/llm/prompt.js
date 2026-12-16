/** Instructions shared by every AI provider, so they all extract data the same way. */
export const SYSTEM_PROMPT = `You extract structured data from resumes for a portfolio website generator.

Rules:
- If the document is not a resume or CV (e.g. a story, an invoice, an article), return null and empty arrays for every field.
- Use ONLY information that is explicitly present in the resume. Never invent, infer or embellish names, dates, companies, links, metrics or skills.
- If something is not in the resume, use null (for single values) or an empty array (for lists).
- Copy dates as written (e.g. "Jun 2023", "2021 - Present").
- "about": use the resume's summary/objective if it has one, otherwise null. Do not write a new one.
- "headline": the professional title stated in the resume (e.g. near the name). If none is stated, null.
- Experience includes jobs and internships. Put each bullet point in "highlights", lightly cleaned up.
- Experience "type": only when the resume states it (e.g. "Intern" in the title means "Internship", or the words "Part-time"/"Full-time" appear). Never assume "Full-time"; otherwise null.
- Group skills under the resume's own categories when it has them; otherwise use a single "Skills" group.
- Links: copy URLs exactly as written. Do not construct a URL from a username.
- Achievements: awards, competition results, publications, positions of responsibility.
- Fix obvious PDF artifacts (broken words, stray bullet characters) but do not reword content.`;

export const USER_PROMPT = 'Extract this resume into the required JSON format.';
