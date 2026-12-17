import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildReviewFlags } from '../src/services/reviewService.js';
import { normalizeResume } from '../src/utils/normalize.js';

const TEXT = `Jane Doe
Backend Developer
jane.doe@example.com | +91 99999-88888 | linkedin.com/in/janedoe
Experience
Backend Intern | Acme Corp | May 2024 - Jul 2024
• Built REST endpoints in Express for the billing service.
Skills
Go, JavaScript, Docker`;

const resume = (overrides = {}) =>
  normalizeResume({
    name: 'Jane Doe',
    headline: 'Backend Developer',
    contact: { email: 'jane.doe@example.com', phone: '+91 9999988888', linkedin: 'https://www.linkedin.com/in/janedoe' },
    experience: [
      {
        role: 'Backend Intern',
        company: 'Acme Corp',
        startDate: 'May 2024',
        endDate: 'Jul 2024',
        highlights: ['Built REST endpoints in Express for the billing service.'],
      },
    ],
    skills: [{ category: 'Skills', items: ['Go', 'JavaScript', 'Docker'] }],
    ...overrides,
  });

const paths = (r, text = TEXT) => buildReviewFlags(r, text).flags.map((f) => f.path);

test('values found in the resume text are not flagged', () => {
  // Phone and LinkedIn are written differently from the text but match once normalised.
  assert.deepEqual(paths(resume()), []);
});

test('an invented or misread value is flagged', () => {
  const r = resume();
  r.experience[0].company = 'Globex Inc';
  r.experience[0].endDate = 'Present';
  assert.deepEqual(paths(r), ['experience.0.company', 'experience.0.endDate']);
});

test('skills not in the resume are flagged by name', () => {
  const r = resume();
  r.skills[0].items.push('Kubernetes');
  const { flags } = buildReviewFlags(r, TEXT);
  assert.equal(flags.length, 1);
  assert.equal(flags[0].path, 'skills.0.items');
  assert.match(flags[0].reason, /Kubernetes/);
});

test('a rewritten bullet point is flagged', () => {
  const r = resume();
  r.experience[0].highlights = ['Architected a scalable microservices platform serving millions of users.'];
  assert.deepEqual(paths(r), ['experience.0.highlights']);
});

test('missing important fields are flagged', () => {
  const r = resume({ name: null, contact: {} });
  r.experience[0].role = null;
  assert.deepEqual(paths(r), ['name', 'contact.email', 'experience.0.role']);
});

test('without PDF text (scanned PDF) only missing fields are flagged', () => {
  const r = resume({ contact: {} });
  r.experience[0].company = 'Globex Inc';
  const review = buildReviewFlags(r, null);
  assert.equal(review.verified, false);
  assert.deepEqual(review.flags.map((f) => f.path), ['contact.email']);
});
