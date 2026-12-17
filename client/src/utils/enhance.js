import { getAt } from './reviewForm.js';

/** Server limit on items per request. */
const MAX_ITEMS = 80;

/**
 * The texts worth rewording, taken from the review form:
 * the about text, each experience bullet, each project description and
 * each achievement. Removed entries are skipped.
 *
 * Ids are form paths; list fields (one item per line) add "#<line number>",
 * e.g. "experience.0.highlights#2".
 */
export function buildEnhanceItems(form) {
  const items = [];
  const add = (id, text) => {
    if (text && text.trim()) items.push({ id, text: text.trim() });
  };
  const addLines = (path, value) =>
    (value ?? '').split('\n').forEach((line, i) => add(`${path}#${i}`, line));

  add('about', form.about);
  form.experience.forEach((e, i) => !e._removed && addLines(`experience.${i}.highlights`, e.highlights));
  form.projects.forEach((p, i) => !p._removed && add(`projects.${i}.description`, p.description));
  addLines('achievements', form.achievements);
  return items.slice(0, MAX_ITEMS);
}

/**
 * Turns the server's suggestions into one suggestion per form field:
 *   { [fieldPath]: { base, value } }
 * `base` is the field's value when the suggestion was made. If the user edits
 * the field afterwards, the suggestion no longer applies and is hidden.
 */
export function suggestionsByField(form, suggestions) {
  const fields = {};
  for (const { id, text } of suggestions) {
    const [path, line] = id.split('#');
    const base = getAt(form, path) ?? '';
    const field = (fields[path] ??= { base, value: base });
    if (line === undefined) {
      field.value = text;
    } else {
      const lines = field.value.split('\n');
      const i = Number(line);
      if (i < lines.length) lines[i] = text.replace(/\s*\n\s*/g, ' ');
      field.value = lines.join('\n');
    }
  }
  // Never show a "suggestion" that is the same as what the user already has.
  const same = (a, b) => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim();
  for (const path of Object.keys(fields)) {
    if (same(fields[path].value, fields[path].base)) delete fields[path];
  }
  return fields;
}
