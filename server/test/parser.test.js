import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { parseWithHeuristics } from '../src/services/heuristicParser.js';
import { looksLikePdf } from '../src/services/pdfService.js';
import { processResume } from '../src/services/resumeService.js';
import { isUsable, normalizeResume, toUrl } from '../src/utils/normalize.js';


const SAMPLE = `JANE DOE
Backend Developer
jane.doe@example.com | +91 99999 88888 | github.com/janedoe-demo

Experience
Backend Intern | Acme Corp
May 2024 - Jul 2024
• Built REST endpoints in Express.
• Reduced query time by 20% with
indexes on hot tables.

Skills
Languages: Go, JavaScript
Docker, Redis

Education
Demo Institute of Technology
B.Tech in Computer Science
2021 - 2025 | CGPA: 8.1/10
`;

test('rule-based parser reads the header, sections and dates', () => {
  const r = normalizeResume(parseWithHeuristics(SAMPLE));
  assert.equal(r.name, 'Jane Doe');
  assert.equal(r.headline, 'Backend Developer');
  assert.equal(r.contact.email, 'jane.doe@example.com');
  assert.equal(r.contact.github, 'https://github.com/janedoe-demo');

  assert.equal(r.experience.length, 1);
  assert.equal(r.experience[0].role, 'Backend Intern');
  assert.equal(r.experience[0].company, 'Acme Corp');
  assert.equal(r.experience[0].startDate, 'May 2024');
  assert.equal(r.experience[0].type, 'Internship');
  assert.equal(r.experience[0].highlights[1], 'Reduced query time by 20% with indexes on hot tables.');

  assert.deepEqual(r.skills, [
    { category: 'Languages', items: ['Go', 'JavaScript'] },
    { category: 'Skills', items: ['Docker', 'Redis'] },
  ]);
  assert.equal(r.education[0].degree, 'B.Tech');
  assert.equal(r.education[0].field, 'Computer Science');
  assert.equal(r.education[0].grade, 'CGPA: 8.1/10');
});

test('missing sections stay empty instead of being invented', () => {
  const r = normalizeResume(parseWithHeuristics(SAMPLE));
  assert.deepEqual(r.projects, []);
  assert.deepEqual(r.certifications, []);
  assert.equal(r.about, null);
  assert.equal(r.contact.linkedin, null);
});

test('normalizer removes placeholders, empty entries and duplicate skills', () => {
  const r = normalizeResume({
    name: '  Sam  ',
    headline: 'N/A',
    contact: { email: 'mailto:sam@example.com', website: 'sam.dev' },
    projects: [{ name: '', techStack: [] }, { name: 'Real', techStack: ['React', 'React'] }],
    skills: [
      { category: 'Web', items: ['React', 'HTML'] },
      { category: 'Other', items: ['react', ''] },
    ],
  });
  assert.equal(r.name, 'Sam');
  assert.equal(r.headline, null);
  assert.equal(r.contact.email, 'sam@example.com');
  assert.equal(r.contact.website, 'https://sam.dev');
  assert.deepEqual(r.projects.map((p) => p.name), ['Real']);
  assert.deepEqual(r.projects[0].techStack, ['React']);
  assert.deepEqual(r.skills, [{ category: 'Web', items: ['React', 'HTML'] }]);
});

test('toUrl only accepts things that look like links', () => {
  assert.equal(toUrl('linkedin.com/in/x'), 'https://linkedin.com/in/x');
  assert.equal(toUrl('http://a.io'), 'http://a.io');
  assert.equal(toUrl('just-a-username'), null);
});

test('isUsable rejects documents with no resume content', () => {
  assert.equal(isUsable(normalizeResume({})), false);
  assert.equal(isUsable(normalizeResume({ about: 'Once upon a time there was a baker.' })), false);
  assert.equal(isUsable(normalizeResume({ name: 'A', contact: { email: 'a@b.co' } })), true);
});

test('PDF detection uses the file content, not the name', () => {
  assert.equal(looksLikePdf(Buffer.from('%PDF-1.7\n...')), true);
  assert.equal(looksLikePdf(Buffer.from('PK\u0003\u0004 docx bytes')), false);
  assert.equal(looksLikePdf(Buffer.alloc(0)), false);
});

test('a non-PDF file is rejected with 415', async () => {
  await assert.rejects(processResume(Buffer.from('hello world')), { status: 415, code: 'NOT_A_PDF' });
});

test('a damaged PDF is rejected with 422', async () => {
  await assert.rejects(processResume(Buffer.from('%PDF-1.4 not really a pdf')), { status: 422 });
});

const samplePath = new URL('../../sample-resumes/alex-sharma-fullstack.pdf', import.meta.url);
test('end to end: sample PDF becomes portfolio data', { skip: !fs.existsSync(samplePath) }, async () => {
  const { resume, meta } = await processResume(fs.readFileSync(samplePath));
  assert.equal(meta.parser, 'heuristic');
  assert.equal(resume.name, 'Alex Sharma');
  assert.equal(resume.experience.length, 2);
  assert.equal(resume.projects.length, 2);
});
