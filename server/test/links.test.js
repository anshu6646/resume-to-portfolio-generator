import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import { emptyResume } from '../src/schema/resumeSchema.js';
import { anchorWords, attachLinks, classifyUrl, placeLinks, textWithoutLinkWords } from '../src/services/linkService.js';
import { processResume } from '../src/services/resumeService.js';
import { templateSummary, writeSummary } from '../src/services/summaryService.js';
import { normalizeResume } from '../src/utils/normalize.js';

describe('clickable links', () => {
  // Plain text as pdf-parse reads it, with icon glyphs inside the links (as in many LaTeX resumes),
  // and the link annotations in page order.
  const text = [
    'Asha Rao',
    '# asha@example.com ð LinkedIn § GitHub',
    'PROJECTS',
    'Snappy - Chat App | React GitHub 2 | Live Demo 2',
    '• Chat app with Socket.IO.',
    'Notes App | GitHub 2',
  ].join('\n');
  const annotations = [
    { text: '# asha@example.com', url: 'mailto:asha@example.com' },
    { text: 'ð LinkedIn', url: 'https://www.linkedin.com/in/asha' },
    { text: '§ GitHub', url: 'https://github.com/asha' },
    { text: 'GitHub 2', url: 'https://github.com/asha/snappy' },
    { text: 'Live Demo 2', url: 'https://snappy.vercel.app/' },
    { text: 'GitHub 2', url: 'https://github.com/asha/notes-app' },
    { text: 'Somewhere else', url: 'https://example.com/elsewhere' },
  ];

  it('puts each link on its own line, in order, despite icon glyphs', () => {
    const { lines } = placeLinks(text, annotations);
    assert.deepEqual(lines[1].links.map((l) => l.text), ['asha@example.com', 'LinkedIn', 'GitHub']);
    assert.deepEqual(lines[3].links.map((l) => l.url), ['https://github.com/asha/snappy', 'https://snappy.vercel.app/']);
    assert.deepEqual(lines[5].links.map((l) => l.url), ['https://github.com/asha/notes-app']);
    // A link whose text isn't found is kept, on an extra line.
    assert.equal(lines.at(-1).links[0].url, 'https://example.com/elsewhere');
  });

  it('strips icon glyphs from link text', () => {
    assert.equal(anchorWords('ð LinkedIn'), 'LinkedIn');
    assert.equal(anchorWords('GitHub 2'), 'GitHub');
    assert.equal(anchorWords('Live Demo 2'), 'Live Demo');
  });

  it('classifies URLs', () => {
    assert.equal(classifyUrl('https://www.linkedin.com/in/asha'), 'linkedin');
    assert.equal(classifyUrl('https://github.com/asha'), 'githubProfile');
    assert.equal(classifyUrl('https://github.com/asha/snappy'), 'repo');
    assert.equal(classifyUrl('https://snappy.vercel.app/'), 'web');
    assert.equal(classifyUrl('mailto:asha@example.com'), 'email');
    assert.equal(classifyUrl('tel:+91-9999999999'), 'phone');
  });

  it('fills empty contact and project links from the lines they are on', () => {
    const { lines } = placeLinks(text, annotations);
    const resume = emptyResume();
    resume.projects = [
      { name: 'Snappy - Chat App', description: null, techStack: [], link: null, repo: null },
      { name: 'Notes App', description: null, techStack: [], link: null, repo: null },
    ];
    attachLinks(resume, lines);
    assert.equal(resume.contact.linkedin, 'https://www.linkedin.com/in/asha');
    assert.equal(resume.contact.github, 'https://github.com/asha');
    assert.equal(resume.projects[0].link, 'https://snappy.vercel.app/');
    assert.equal(resume.projects[0].repo, 'https://github.com/asha/snappy');
    assert.equal(resume.projects[1].repo, 'https://github.com/asha/notes-app');
    assert.equal(resume.projects[1].link, null);
  });

  it('never overwrites a link the parser already found', () => {
    const { lines } = placeLinks(text, annotations);
    const resume = emptyResume();
    resume.contact.github = 'https://github.com/someone-else';
    attachLinks(resume, lines);
    assert.equal(resume.contact.github, 'https://github.com/someone-else');
  });

  it('removes "click here" words for the rule-based parser, but keeps bullets', () => {
    const cleaned = textWithoutLinkWords(placeLinks(text, annotations).lines);
    assert.match(cleaned, /^Snappy - Chat App \| React$/m);
    assert.match(cleaned, /^• Chat app with Socket\.IO\.$/m);
  });

  it('moves a repository given as a project link to "repo"', () => {
    const r = normalizeResume({ projects: [{ name: 'X', techStack: [], link: 'github.com/a/x' }] });
    assert.equal(r.projects[0].repo, 'https://github.com/a/x');
    assert.equal(r.projects[0].link, null);
  });

  it('finds hidden links in a real PDF (rule-based parser)', async () => {
    const { resume } = await processResume(fs.readFileSync(new URL('../../sample-resumes/rohan-mehta-mern.pdf', import.meta.url)));
    assert.equal(resume.contact.linkedin, 'https://www.linkedin.com/in/rohan-mehta-demo');
    assert.equal(resume.contact.github, 'https://github.com/rohanmehta-demo');
    const quickchat = resume.projects.find((p) => p.name.startsWith('QuickChat'));
    assert.equal(quickchat.link, 'https://quickchat-demo.vercel.app/');
    assert.equal(quickchat.repo, 'https://github.com/rohanmehta-demo/quickchat');
    assert.ok(!quickchat.techStack.includes('Live') && !quickchat.techStack.includes('GitHub'));
  });
});

describe('About summary for resumes without one', () => {
  const resume = normalizeResume({
    headline: 'MERN Stack Developer',
    skills: [{ category: 'Web', items: ['React', 'Node.js', 'Express', 'MongoDB'] }],
    experience: [{ role: 'Full Stack Developer Intern', company: 'Orbit EdTech', highlights: [] }],
    projects: [{ name: 'QuickChat - Real-Time Chat App', techStack: [] }, { name: 'PrepMate', techStack: [] }],
  });

  it('builds a template from the resume\'s own words', () => {
    assert.equal(
      templateSummary(resume),
      'MERN Stack Developer skilled in React, Node.js, Express and MongoDB. Experience as Full Stack Developer Intern at Orbit EdTech; projects include QuickChat and PrepMate.',
    );
    assert.equal(templateSummary(normalizeResume({})), null);
  });

  it('uses the AI summary when it only states resume facts', async () => {
    const ai = async () => ({ about: 'MERN stack developer who builds web apps with React, Node.js and MongoDB.' });
    assert.deepEqual(await writeSummary(resume, ai), {
      about: 'MERN stack developer who builds web apps with React, Node.js and MongoDB.',
      source: 'ai',
    });
  });

  it('falls back to the template when the AI adds facts or fails', async () => {
    const invents = async () => ({ about: 'MERN developer with 5 years of experience at Google.' });
    assert.equal((await writeSummary(resume, invents)).source, 'template');
    const fails = async () => {
      throw new Error('down');
    };
    assert.equal((await writeSummary(resume, fails)).source, 'template');
  });
});
