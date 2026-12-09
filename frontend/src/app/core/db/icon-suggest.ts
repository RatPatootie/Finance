import { KEYWORD_ICONS, WHOLE_WORD_ICONS } from './category-icon-keywords';
import { isCategoryIcon } from './category-icons';
import { Category } from './models';

export type IndexEntry = [emoji: string, group: number, order: number, labels: string[][], tags: string[][]];

export interface EmojiIndexFile {
  version: number;
  entries: IndexEntry[];
}

interface Hit {
  entry: number;
  lang: number;
  label: boolean;
}

export interface EmojiIndex {
  entries: IndexEntry[];
  words: Map<string, Hit[]>;
  sorted: string[];
  byFirst: Map<string, string[]>;
}

const SMILEYS_AND_PEOPLE = new Set([0, 1]);
const OWN_PREFIX = 4;
const MIN_PREFIX = 3;
const MIN_TYPO = 5;

export function normalizeWords(text: string): string[] {
  return text
    .toLocaleLowerCase('uk')
    .replace(/ё/g, 'е')
    .replace(/['’ʼ`]/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

export function buildEmojiIndex(file: EmojiIndexFile): EmojiIndex {
  const words = new Map<string, Hit[]>();
  file.entries.forEach(([, , , labels, tags], entry) => {
    const add = (word: string, lang: number, label: boolean) => {
      const hits = words.get(word) ?? [];
      hits.push({ entry, lang, label });
      words.set(word, hits);
    };
    labels.forEach((ws, lang) => ws.forEach((w) => add(w, lang, true)));
    tags.forEach((ws, lang) => ws.forEach((w) => add(w, lang, false)));
  });
  const sorted = [...words.keys()].sort();
  return { entries: file.entries, words, sorted, byFirst: bucket(sorted) };
}

export function suggestIcon(name: string, own: readonly Category[], index?: EmojiIndex): string | undefined {
  for (const word of normalizeWords(name)) {
    const hit = fromOwn(word, own) ?? fromKeywords(word) ?? (index && fromIndex(word, index)) ?? fromTypo(word, index);
    if (hit) return hit;
  }
  return undefined;
}

function fromOwn(word: string, own: readonly Category[]): string | undefined {
  let best: Category | undefined;
  for (const c of own) {
    if (c.isDeleted || !isCategoryIcon(c.icon)) continue;
    if (!normalizeWords(c.name).some((w) => sameStem(w, word))) continue;
    if (!best || c.updatedAt > best.updatedAt) best = c;
  }
  return best?.icon;
}

function sameStem(a: string, b: string): boolean {
  if (a.length < OWN_PREFIX || b.length < OWN_PREFIX) return a === b;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i >= OWN_PREFIX;
}

const STEMS: [stem: string, icon: string][] = Object.entries(KEYWORD_ICONS).flatMap(([icon, stems]) => stems.map((s) => [s, icon] as [string, string]));
const WHOLE = new Map(Object.entries(WHOLE_WORD_ICONS).flatMap(([icon, words]) => words.map((w) => [w, icon] as [string, string])));
const KEYWORD_WORDS = bucket([...new Set([...STEMS.map(([s]) => s), ...WHOLE.keys()])]);

function fromKeywords(word: string): string | undefined {
  const whole = WHOLE.get(word);
  if (whole) return whole;
  let best: [string, string] | undefined;
  for (const pair of STEMS) {
    if (word.startsWith(pair[0]) && (!best || pair[0].length > best[0].length)) best = pair;
  }
  return best?.[1];
}

function fromIndex(word: string, index: EmojiIndex): string | undefined {
  const scores = new Scores();
  scores.add(index.words.get(word), true);
  if (word.length >= MIN_PREFIX) {
    for (const longer of wordsStartingWith(index.sorted, word)) if (longer !== word) scores.add(index.words.get(longer), false);
    for (let n = word.length - 1; n >= OWN_PREFIX; n--) scores.add(index.words.get(word.slice(0, n)), false);
  }
  return best(scores.totals(), index);
}

function fromTypo(word: string, index?: EmojiIndex): string | undefined {
  if (word.length < MIN_TYPO) return undefined;
  for (const candidate of near(word, KEYWORD_WORDS)) {
    const hit = WHOLE.get(candidate) ?? fromKeywords(candidate);
    if (hit) return hit;
  }
  if (!index) return undefined;
  const scores = new Scores();
  for (const candidate of near(word, index.byFirst)) scores.add(index.words.get(candidate), true);
  return best(scores.totals(), index);
}

// Each language counts once, with its best match, so an emoji that repeats a word in many tags does not win.
class Scores {
  private readonly perLang = new Map<number, number[]>();

  add(hits: Hit[] | undefined, exact: boolean): void {
    for (const h of hits ?? []) {
      const points = h.label ? (exact ? 3 : 2) : exact ? 2 : 1;
      const langs = this.perLang.get(h.entry) ?? [];
      langs[h.lang] = Math.max(langs[h.lang] ?? 0, points);
      this.perLang.set(h.entry, langs);
    }
  }

  totals(): Map<number, number> {
    const totals = new Map<number, number>();
    for (const [entry, langs] of this.perLang) totals.set(entry, langs.reduce((sum, p) => sum + (p ?? 0), 0));
    return totals;
  }
}

function best(scores: Map<number, number>, index: EmojiIndex): string | undefined {
  let top: number | undefined;
  for (const [entry, points] of scores) {
    if (top === undefined || better(entry, points, top, scores.get(top)!, index)) top = entry;
  }
  return top === undefined ? undefined : index.entries[top][0];
}

function better(a: number, pa: number, b: number, pb: number, index: EmojiIndex): boolean {
  if (pa !== pb) return pa > pb;
  const sa = SMILEYS_AND_PEOPLE.has(index.entries[a][1]);
  const sb = SMILEYS_AND_PEOPLE.has(index.entries[b][1]);
  if (sa !== sb) return !sa;
  return index.entries[a][2] < index.entries[b][2];
}

function wordsStartingWith(sorted: string[], prefix: string): string[] {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < prefix) lo = mid + 1;
    else hi = mid;
  }
  const found: string[] = [];
  for (let i = lo; i < sorted.length && sorted[i].startsWith(prefix); i++) found.push(sorted[i]);
  return found;
}

function bucket(words: string[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const w of words) {
    const list = map.get(w[0]) ?? [];
    list.push(w);
    map.set(w[0], list);
  }
  return map;
}

function near(word: string, byFirst: Map<string, string[]>): string[] {
  return (byFirst.get(word[0]) ?? []).filter((w) => Math.abs(w.length - word.length) <= 1 && w.length >= MIN_TYPO - 1 && withinOneEdit(word, w));
}

// Damerau-Levenshtein distance of at most 1: one insert, delete, substitution or swap of neighbours.
export function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
