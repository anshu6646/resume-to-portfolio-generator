import { z } from 'zod';

/**
 * The single source of truth for what a parsed resume looks like.
 *
 * Every field is nullable or an array, because any resume may leave things
 * out. Missing data is `null` / `[]`, never a guess. The same schema is:
 *  1. sent to Claude as the required output format (structured outputs), and
 *  2. used to validate whatever any parser returns before it reaches the UI.
 */
const str = () => z.string().nullable();

export const ContactSchema = z.object({
  email: str(),
  phone: str(),
  location: str(),
  linkedin: str(),
  github: str(),
  website: str(),
});

export const EducationSchema = z.object({
  institution: str(),
  degree: str(),
  field: str(),
  startDate: str(),
  endDate: str(),
  grade: str(),
});

export const ExperienceSchema = z.object({
  company: str(),
  role: str(),
  type: str().describe('"Internship", "Full-time" or "Part-time" ONLY if the resume says so; otherwise null'),
  location: str(),
  startDate: str(),
  endDate: str(),
  highlights: z.array(z.string()),
});

export const SkillGroupSchema = z.object({
  category: z.string().describe('e.g. "Languages", "Frameworks", "Tools"; use "Skills" if ungrouped'),
  items: z.array(z.string()),
});

export const ProjectSchema = z.object({
  name: z.string(),
  description: str(),
  techStack: z.array(z.string()),
  link: str().describe('Live demo / deployed site URL, only if the resume has one'),
  repo: str().describe('Source code repository URL (GitHub, GitLab...), only if the resume has one'),
});

export const CertificationSchema = z.object({
  name: z.string(),
  issuer: str(),
  date: str(),
});

export const ResumeSchema = z.object({
  name: str(),
  headline: str().describe('Professional title, e.g. "Full Stack Developer"'),
  about: str().describe('Summary/objective text from the resume, lightly cleaned up'),
  contact: ContactSchema,
  education: z.array(EducationSchema),
  experience: z.array(ExperienceSchema),
  skills: z.array(SkillGroupSchema),
  projects: z.array(ProjectSchema),
  certifications: z.array(CertificationSchema),
  achievements: z.array(z.string()),
});

/** An empty resume: the starting point for the rule-based parser. */
export const emptyResume = () => ({
  name: null,
  headline: null,
  about: null,
  contact: { email: null, phone: null, location: null, linkedin: null, github: null, website: null },
  education: [],
  experience: [],
  skills: [],
  projects: [],
  certifications: [],
  achievements: [],
});
