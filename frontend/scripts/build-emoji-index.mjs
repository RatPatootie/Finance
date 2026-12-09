import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const modules = join(root, 'node_modules');
const out = join(root, 'public', 'emoji');
const LANGS = ['uk', 'ru', 'en'];
const COMPONENT_GROUP = 2;
// Gendered and direction variants repeat a base emoji, so they only add noise to suggestions.
const VARIANT_MARKS = /[♀♂➡]|\u{1F468}‍|\u{1F469}‍/u;

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));

export function normalizeWords(text) {
  return text
    .toLocaleLowerCase('uk')
    .replace(/ё/g, 'е')
    .replace(/['’ʼ`]/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

const unique = (words) => [...new Set(words)];

const data = Object.fromEntries(LANGS.map((lang) => [lang, new Map(read(join(modules, 'emojibase-data', lang, 'compact.json')).map((e) => [e.hexcode, e]))]));

const entries = [];
for (const base of data.en.values()) {
  if (base.group === undefined || base.group === COMPONENT_GROUP || VARIANT_MARKS.test(base.unicode)) continue;
  const labels = [];
  const tags = [];
  for (const lang of LANGS) {
    const e = data[lang].get(base.hexcode);
    labels.push(unique(normalizeWords(e?.label ?? '')));
    tags.push(unique((e?.tags ?? []).flatMap(normalizeWords)));
  }
  entries.push([base.unicode, base.group, base.order, labels, tags]);
}
entries.sort((a, b) => a[2] - b[2]);

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'suggest-index.json'), JSON.stringify({ version: 1, entries }) + '\n');
copyFileSync(join(modules, 'emoji-picker-element-data', 'uk', 'cldr', 'data.json'), join(out, 'picker-uk.json'));
console.log(`emoji index: ${entries.length} entries`);
