import { useLlm } from '../config.js';
import { addedFacts } from './enhanceService.js';
import { summarizeWithLlm } from './llm/index.js';

/** Longest About text we accept from the AI. */
const MAX_LENGTH = 320;

/**
 * Writes a 1-2 sentence "About" text for a resume that has no summary.
 * Uses the AI when one is configured; the result must pass the same fact check
 * as AI wording suggestions (no number or name that isn't in the resume).
 * Otherwise, or if the AI fails, a plain template built from the resume is used.
 *
 * Returns { about, source: "ai" | "template" }, or { about: null } when the
 * resume has too little to say anything.
 */
export async function writeSummary(resume, summarize = useLlm() ? summarizeWithLlm : null) {
  const facts = factsFor(resume);
  if (summarize) {
    try {
      const { about } = await summarize(facts);
      const text = about?.replace(/\s+/g, ' ').trim();
      const problem = !text ? 'empty' : text.length > MAX_LENGTH ? 'tooLong' : addedFacts(text, factText(facts));
      if (!problem) return { about: text, source: 'ai' };
      console.warn(`[summary] AI summary rejected: ${problem}`);
    } catch (err) {
      console.warn(`[summary] AI summary failed (${err.code ?? err.message}); using template`);
    }
  }
  return { about: templateSummary(resume), source: 'template' };
}

/** Only what a summary needs: no contact details are sent to the AI. */
function factsFor(r) {
  return {
    headline: r.headline,
    skills: r.skills.flatMap((g) => g.items),
    experience: r.experience.map((e) => ({ role: e.role, company: e.company, type: e.type, highlights: e.highlights })),
    projects: r.projects.map((p) => ({ name: p.name, description: p.description, techStack: p.techStack })),
    education: r.education.map((e) => ({ degree: e.degree, field: e.field, institution: e.institution })),
    certifications: r.certifications.map((c) => c.name),
    achievements: r.achievements,
  };
}

/** All the text in the facts, to check the summary against. */
const factText = (facts) => JSON.stringify(facts).replace(/[{}[\]":,]/g, ' ');

/** "A, B and C" */
const list = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0]);

/**
 * A plain summary from the resume's own words, e.g.
 * "MERN Stack Developer skilled in React, Node.js, Express and MongoDB.
 *  Experience as Full Stack Developer Intern at Orbit EdTech; projects include QuickChat and PrepMate."
 */
export function templateSummary(r) {
  const skills = [...new Set(r.skills.flatMap((g) => g.items))].slice(0, 5);
  const job = r.experience.find((e) => e.role && e.company);
  // "QuickChat - Real-Time Chat App" -> "QuickChat"
  const projects = r.projects.map((p) => p.name.split(/\s+[-–—|:]\s+/)[0]).slice(0, 3);

  const first = [r.headline, skills.length ? `${r.headline ? 'skilled' : 'Skilled'} in ${list(skills)}` : null]
    .filter(Boolean)
    .join(' ');
  const second = [
    job ? `Experience as ${job.role} at ${job.company}` : null,
    projects.length ? `${job ? 'projects' : 'Projects'} include ${list(projects)}` : null,
  ]
    .filter(Boolean)
    .join('; ');

  const sentences = [first, second].filter(Boolean).map((s) => `${s}.`);
  return sentences.length ? sentences.join(' ') : null;
}
