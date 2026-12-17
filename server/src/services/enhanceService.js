import { enhanceWithLlm } from './llm/index.js';

/**
 * "Improve wording with AI": rewrites resume text (about, bullets, project
 * descriptions) to read better, without changing any facts.
 *
 * Three safeguards keep the "never invent details" promise:
 *  1. the prompt forbids new facts (llm/enhancePrompt.js),
 *  2. checkSuggestion() below drops any suggestion that brings in a number or
 *     a name/technology that isn't in the original text,
 *  3. the user sees each suggestion next to the original and accepts or dismisses it.
 */
export async function enhanceItems(items, rewrite = enhanceWithLlm) {
  const result = await rewrite(items);
  const byId = new Map(result.items.map((item) => [item.id, item.text]));

  const suggestions = [];
  let dropped = 0;
  for (const { id, text } of items) {
    const suggestion = byId.get(id);
    if (typeof suggestion !== 'string') continue;
    const problem = checkSuggestion(text, suggestion);
    if (!problem) suggestions.push({ id, text: tidy(suggestion) });
    else if (problem !== 'unchanged') {
      dropped++;
      console.warn(`[enhance] dropped suggestion for ${id}: ${problem}`);
    }
  }
  return { suggestions, dropped };
}

/**
 * Returns null if `suggestion` is a safe rewording of `original`, otherwise a
 * short reason: "unchanged", "tooLong", "newNumber: 50", "newTerm: Kubernetes",
 * "removedNumber: 7", "removedTerm: Dockerfiles", "tenseChange: developed -> develop".
 */
export function checkSuggestion(original, suggestion) {
  const before = tidy(original);
  const after = tidy(suggestion);
  if (!after) return 'empty';
  if (after.replace(/\s+/g, ' ') === before.replace(/\s+/g, ' ')) return 'unchanged';
  if (after.length > Math.max(before.length * 1.5, before.length + 40)) return 'tooLong';

  const added = addedFacts(after, before);
  if (added) return added;

  // ...and nothing factual may be dropped either: every number and name stays.
  const keptNumbers = new Set(numbers(after));
  const lostNumber = numbers(before).find((n) => !keptNumbers.has(n));
  if (lostNumber) return `removedNumber: ${lostNumber}`;
  const keptWords = new Set(tokens(after).map(squash));
  const lostTerm = nameLikeTokens(before, { skipLabels: true }).find((t) => !isKnown(squash(t), keptWords));
  if (lostTerm) return `removedTerm: ${lostTerm}`;

  // "Developed" -> "Develop" reads as a to-do list, not as past work.
  const tense = tenseChange(before, after);
  if (tense) return `tenseChange: ${tense}`;

  return null;
}

/**
 * Returns "newNumber: 50" / "newTerm: Kubernetes" if `text` contains a number or
 * a name-like word (technology, company, product...) that `source` doesn't, else null.
 */
export function addedFacts(text, source) {
  const knownNumbers = new Set(numbers(source));
  const newNumber = numbers(text).find((n) => !knownNumbers.has(n));
  if (newNumber) return `newNumber: ${newNumber}`;

  const knownWords = new Set(tokens(source).map(squash));
  const newTerm = nameLikeTokens(text).find((t) => !isKnown(squash(t), knownWords));
  if (newTerm) return `newTerm: ${newTerm}`;
  return null;
}

/** Common irregular past-tense verbs on resumes, and their present forms. */
const IRREGULAR = { built: 'build', led: 'lead', wrote: 'write', ran: 'run', made: 'make', drove: 'drive', won: 'win', taught: 'teach', grew: 'grow' };

/**
 * Returns "Developed -> Develop" if a past-tense verb of the original was turned
 * into its present form (and the past form is gone), otherwise null.
 */
function tenseChange(before, after) {
  const oldWords = new Set(tokens(before).map((t) => t.toLowerCase()));
  const newWords = new Set(tokens(after).map((t) => t.toLowerCase()));
  for (const word of oldWords) {
    if (newWords.has(word)) continue;
    const presents = [];
    if (IRREGULAR[word]) presents.push(IRREGULAR[word]);
    else if (/[a-z]{3,}ed$/.test(word)) {
      presents.push(word.slice(0, -1), word.slice(0, -2)); // "optimized" -> "optimize", "deployed" -> "deploy"
      if (/([^aeiou])\1ed$/.test(word)) presents.push(word.slice(0, -3)); // "planned" -> "plan"
      if (word.endsWith('ied')) presents.push(`${word.slice(0, -3)}y`); // "applied" -> "apply"
    }
    const present = presents.find((p) => p.length > 2 && !oldWords.has(p) && newWords.has(p));
    if (present) return `${word} -> ${present}`;
  }
  return null;
}

// ---------------------------------------------------------------------------

const tidy = (s) => String(s ?? '').replace(/[ \t]+/g, ' ').trim();

/** "1,200" -> "1200"; "3.5" stays "3.5". */
const numbers = (s) => (s.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, ''));

/** Lower-case letters and digits only, so "Node.js" and "NodeJS" compare equal. */
const squash = (s) => s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Splits text into words, keeping "C++", "C#", "Node.js" and "Next.js" whole. */
const tokens = (s) =>
  s
    .split(/[\s/(),;:"“”‘’!?[\]{}|]+/)
    .map((t) => t.replace(/^[^A-Za-z0-9]+/, '').replace(/[^A-Za-z0-9+#]+$/, ''))
    .filter(Boolean);

/**
 * Words that look like names: "PostgreSQL", "AWS", "C++", "React" in the middle
 * of a sentence. A capital at the start of a sentence doesn't count.
 * skipLabels ignores short headings like "Message Persistence:", which an
 * edit may turn into prose.
 */
function nameLikeTokens(s, { skipLabels = false } = {}) {
  const out = [];
  for (const sentence of s.split(/(?<=[.!?:;])\s+|\n+/)) {
    if (skipLabels && /:$/.test(sentence) && tokens(sentence).length <= 4) continue;
    tokens(sentence).forEach((t, i) => {
      if (t === 'I' || /^I['’]/.test(t)) return;
      const special = /[0-9+#]/.test(t) || /[A-Z]/.test(t.slice(1));
      const capitalised = /^[A-Z]/.test(t) && i > 0;
      if (special || capitalised) out.push(t);
    });
  }
  return out;
}

/** Known if the original has the same word, allowing a plural "s"/"es". */
function isKnown(word, known) {
  if (!word) return true;
  return (
    known.has(word) ||
    known.has(`${word}s`) ||
    known.has(`${word}es`) ||
    (word.endsWith('s') && known.has(word.slice(0, -1))) ||
    (word.endsWith('es') && known.has(word.slice(0, -2)))
  );
}
