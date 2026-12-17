import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { checkSuggestion, enhanceItems } from '../src/services/enhanceService.js';

describe('checkSuggestion: rewording is allowed, new facts are not', () => {
  it('accepts a better-worded version with the same facts', () => {
    const original = 'worked on building rest apis in node.js and express which made response time 35% faster';
    const better = 'Built REST APIs in Node.js and Express, cutting response time by 35%.';
    assert.equal(checkSuggestion(original, better), null);
  });

  it('accepts capital letters at the start of sentences and fixed casing of known names', () => {
    assert.equal(checkSuggestion('made a dashboard with react. used it daily', 'Built a dashboard with React. Used it daily.'), null);
  });

  it('rejects a new number or metric', () => {
    assert.match(checkSuggestion('Built a dashboard used by clients.', 'Built a dashboard used by 50 clients.'), /newNumber: 50/);
    assert.match(checkSuggestion('Cut load time by 35%.', 'Cut load time by 40%.'), /newNumber: 40/);
  });

  it('rejects a new technology or name', () => {
    assert.match(
      checkSuggestion('Deployed the app with Docker.', 'Deployed the app with Docker and Kubernetes.'),
      /newTerm: Kubernetes/,
    );
    assert.match(checkSuggestion('Wrote the backend in Java.', 'Wrote the backend in JavaScript.'), /newTerm: JavaScript/);
    assert.match(checkSuggestion('Built an API.', 'Built an AWS-hosted API.'), /newTerm: AWS/);
  });

  it('allows plurals of known words', () => {
    assert.equal(checkSuggestion('designed REST API endpoints for the app', 'Designed REST APIs for the app.'), null);
  });

  it('rejects a change from past to present tense', () => {
    assert.match(
      checkSuggestion('Developed and deployed 2+ apps.', 'Develop and deploy 2+ apps.'),
      /tenseChange: developed -> develop/,
    );
    assert.match(checkSuggestion('Optimized React components.', 'Optimize React components.'), /tenseChange/);
    assert.match(checkSuggestion('Built a chat app.', 'Build a chat app.'), /tenseChange: built -> build/);
    // A real rewording that keeps the tense is fine.
    assert.equal(checkSuggestion('Worked on a chat app with React.', 'Built a chat app with React.'), null);
  });

  it('rejects a suggestion that drops a number or a name', () => {
    assert.match(
      checkSuggestion('Built 7 REST endpoints with Express and Mongoose.', 'Built REST endpoints with Express and Mongoose.'),
      /removedNumber: 7/,
    );
    assert.match(
      checkSuggestion('Containerized the app with independent Dockerfiles and Docker Compose.', 'Containerized the app with Docker Compose.'),
      /removedTerm: Dockerfiles/,
    );
  });

  it('lets short headings turn into prose', () => {
    assert.equal(
      checkSuggestion('Message Persistence: Built a MongoDB message layer.', 'Built a MongoDB message layer for persistence.'),
      null,
    );
  });

  it('treats whitespace-only differences as unchanged', () => {
    assert.equal(checkSuggestion('Built a chat app\nwith React.', 'Built a chat app with React.'), 'unchanged');
  });

  it('rejects padding and reports unchanged text', () => {
    assert.equal(checkSuggestion('Fixed bugs.', 'Fixed bugs.'), 'unchanged');
    assert.equal(checkSuggestion('Fixed bugs.', `Fixed bugs ${'very '.repeat(20)}carefully.`), 'tooLong');
  });
});

describe('enhanceItems', () => {
  const items = [
    { id: 'about', text: 'i am developer who like building web apps' },
    { id: 'experience.0.highlights#0', text: 'Made dashboard in React for clients' },
    { id: 'projects.0.description', text: 'A todo app.' },
  ];

  it('keeps safe suggestions, drops unsafe ones and skips unchanged ones', async () => {
    const stub = async () => ({
      items: [
        { id: 'about', text: 'I am a developer who likes building web apps.' },
        { id: 'experience.0.highlights#0', text: 'Built a React dashboard used by 200+ clients' }, // invented number
        { id: 'projects.0.description', text: 'A todo app.' }, // unchanged
        { id: 'unknown', text: 'Ignored' },
      ],
    });
    const result = await enhanceItems(items, stub);
    assert.deepEqual(result.suggestions, [{ id: 'about', text: 'I am a developer who likes building web apps.' }]);
    assert.equal(result.dropped, 1);
  });
});

describe('POST /api/resume/enhance', () => {
  let server;
  let base;
  before(async () => {
    server = createApp().listen(0);
    await new Promise((r) => server.once('listening', r));
    base = `http://localhost:${server.address().port}/api`;
  });
  after(() => server.close());

  const post = (body) =>
    fetch(`${base}/resume/enhance`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });

  it('returns AI_UNAVAILABLE when no AI provider is set up', async () => {
    const res = await post(JSON.stringify({ items: [{ id: 'about', text: 'Hello there' }] }));
    assert.equal(res.status, 503);
    assert.equal((await res.json()).error.code, 'AI_UNAVAILABLE');
  });

  it('returns a clean 400 for invalid JSON', async () => {
    const res = await post('{not json');
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error.code, 'INVALID_JSON');
  });
});
