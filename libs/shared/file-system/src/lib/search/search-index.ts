import {
  foldDiacritics,
  isExtensionQuery,
  isMeaninglessQuery,
  normalizeSearchText,
  tokenizeNormalizedText,
  tokenizeSearchQuery,
} from './normalize';

import type {
  FileSystemSearchDocument,
  FileSystemSearchHit,
  QuerySearchIndexOptions,
  SearchIndex,
  SearchMatchKind,
  SearchQueryToken,
} from './types';

export type {
  FileSystemSearchDocument,
  FileSystemSearchHit,
  FileSystemSearchKind,
  FileSystemSearchMatchEvidence,
  QuerySearchIndexOptions,
  SearchIndex,
  SearchMatchKind,
  SearchQueryToken,
} from './types';
export {
  foldDiacritics,
  isExtensionQuery,
  normalizeSearchText,
  tokenizeSearchQuery,
} from './normalize';

/**
 * Field weights are the only ranking knobs. Technology and titles outrank
 * editorial keywords and résumé skills so a direct project match stays ahead
 * of a skills-only résumé hit.
 */
export const SEARCH_FIELD_WEIGHTS = {
  title: 10.0,
  filename: 9.5,
  slug: 7.5,
  organization: 7.2,
  technology: 7.0,
  extension: 6.5,
  subtitle: 6.2,
  role: 5.5,
  category: 5.2,
  keyword: 4.8,
  tag: 4.5,
  description: 3.6,
  highlights: 3.4,
  caption: 3.2,
  resumeExperience: 3.0,
  resumeSkill: 2.8,
  credits: 2.8,
  year: 2.0,
  path: 1.8,
} as const;

export const SEARCH_FIELD_LABELS: Record<string, string> = {
  title: 'Title',
  filename: 'Filename',
  slug: 'Alias',
  organization: 'Company',
  technology: 'Technology',
  extension: 'File type',
  subtitle: 'Subtitle',
  role: 'Role',
  category: 'Category',
  keyword: 'Keyword',
  tag: 'Tag',
  description: 'Description',
  highlights: 'Works',
  caption: 'Caption',
  resumeExperience: 'Experience',
  resumeSkill: 'Skill',
  credits: 'Credits',
  year: 'Year',
  path: 'Location',
};

const PRIMARY_FIELDS = new Set([
  'title',
  'filename',
  'slug',
  'organization',
  'technology',
  'subtitle',
  'category',
  'tag',
  'keyword',
  'resumeExperience',
]);

const PROSE_FIELDS = new Set(['description', 'highlights', 'caption']);

const MATCH_KIND_RANK: Record<SearchMatchKind, number> = {
  exact_filename: 0,
  exact_title: 1,
  exact_extension: 2,
  phrase: 3,
  exact_token: 4,
  prefix: 5,
  substring: 6,
  fuzzy: 7,
};

const MATCH_KIND_MULTIPLIER: Record<SearchMatchKind, number> = {
  exact_filename: 16,
  exact_title: 14,
  exact_extension: 8,
  phrase: 1.45,
  exact_token: 1,
  prefix: 0.72,
  substring: 0.42,
  fuzzy: 0.34,
};

const SECONDARY_WEIGHT = 0.12;
const SECONDARY_CAP = 0.3;
const SCORE_PRECISION = 1_000_000;

interface IndexedValue {
  original: string;
  phrase: string;
  tokens: readonly string[];
}

interface IndexedField {
  name: string;
  weight: number;
  values: readonly IndexedValue[];
}

interface IndexedDocument<TItem> {
  document: FileSystemSearchDocument<TItem>;
  filenameExact: string;
  titleExact: string;
  extension: string | null;
  fields: readonly IndexedField[];
}

interface InternalSearchIndex<TItem> extends SearchIndex<TItem> {
  readonly indexed: readonly IndexedDocument<TItem>[];
}

interface FieldMatch {
  field: string;
  value: string;
  queryTerm: string;
  matchKind: SearchMatchKind;
  score: number;
}

function roundScore(score: number): number {
  return Math.round(score * SCORE_PRECISION) / SCORE_PRECISION;
}

function fieldWeight(name: string): number {
  return SEARCH_FIELD_WEIGHTS[name as keyof typeof SEARCH_FIELD_WEIGHTS] ?? 3;
}

function fieldLabel(name: string): string {
  return SEARCH_FIELD_LABELS[name] ?? name;
}

function indexValue(original: string): IndexedValue {
  const phrase = normalizeSearchText(original);
  return {
    original,
    phrase,
    tokens: tokenizeNormalizedText(phrase),
  };
}

function uniqueStrings(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (!trimmed) continue;
    const key = normalizeSearchText(trimmed);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export function createSearchIndex<TItem>(
  documents: readonly FileSystemSearchDocument<TItem>[]
): SearchIndex<TItem> {
  const indexed: IndexedDocument<TItem>[] = documents.map((document) => {
    const fields: IndexedField[] = [];
    for (const [name, values] of Object.entries(document.fields ?? {})) {
      const unique = uniqueStrings(values);
      if (unique.length === 0) continue;
      fields.push({
        name,
        weight: fieldWeight(name),
        values: unique.map(indexValue),
      });
    }

    return {
      document,
      filenameExact: foldDiacritics(document.filename).toLowerCase(),
      titleExact: foldDiacritics(document.title).toLowerCase(),
      extension: document.extension
        ? document.extension.replace(/^\./, '').toLowerCase()
        : null,
      fields,
    };
  });

  const index: InternalSearchIndex<TItem> = {
    size: indexed.length,
    documents: documents.map((document) => document),
    indexed,
  };
  return index;
}

function boundedDamerauLevenshtein(
  left: string,
  right: string,
  maxDist: number
): number {
  const lenA = left.length;
  const lenB = right.length;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (left === right) return 0;

  const prev2 = new Array<number>(lenB + 1);
  const prev1 = new Array<number>(lenB + 1);
  const curr = new Array<number>(lenB + 1);

  for (let j = 0; j <= lenB; j += 1) prev1[j] = j;

  for (let i = 1; i <= lenA; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = left.charCodeAt(i - 1);

    for (let j = 1; j <= lenB; j += 1) {
      const cb = right.charCodeAt(j - 1);
      const cost = ca === cb ? 0 : 1;
      let value = Math.min(prev1[j] + 1, curr[j - 1] + 1, prev1[j - 1] + cost);
      if (
        i > 1 &&
        j > 1 &&
        ca === right.charCodeAt(j - 2) &&
        left.charCodeAt(i - 2) === cb
      ) {
        value = Math.min(value, prev2[j - 2] + 1);
      }
      curr[j] = value;
      if (value < rowMin) rowMin = value;
    }

    if (rowMin > maxDist) return maxDist + 1;
    for (let j = 0; j <= lenB; j += 1) {
      prev2[j] = prev1[j];
      prev1[j] = curr[j];
    }
  }

  return prev1[lenB];
}

function betterMatch(current: FieldMatch | null, next: FieldMatch): FieldMatch {
  if (!current) return next;
  if (next.score !== current.score) {
    return next.score > current.score ? next : current;
  }
  return MATCH_KIND_RANK[next.matchKind] < MATCH_KIND_RANK[current.matchKind]
    ? next
    : current;
}

function matchTokenAgainstValue(
  token: SearchQueryToken,
  field: IndexedField,
  value: IndexedValue
): FieldMatch | null {
  let best: FieldMatch | null = null;

  for (const form of token.forms) {
    if (value.tokens.includes(form) || value.phrase === form) {
      best = betterMatch(best, {
        field: field.name,
        value: value.original,
        queryTerm: token.raw,
        matchKind: 'exact_token',
        score: field.weight * MATCH_KIND_MULTIPLIER.exact_token,
      });
      continue;
    }

    const allowLoose = !PROSE_FIELDS.has(field.name);
    if (allowLoose) {
      const prefixHit = value.tokens.some(
        (docToken) =>
          form.length >= 1 &&
          docToken.length > form.length &&
          docToken.startsWith(form)
      );
      if (prefixHit) {
        best = betterMatch(best, {
          field: field.name,
          value: value.original,
          queryTerm: token.raw,
          matchKind: 'prefix',
          score: field.weight * MATCH_KIND_MULTIPLIER.prefix,
        });
      } else if (form.length >= 4 && value.phrase.includes(form)) {
        best = betterMatch(best, {
          field: field.name,
          value: value.original,
          queryTerm: token.raw,
          matchKind: 'substring',
          score: field.weight * MATCH_KIND_MULTIPLIER.substring,
        });
      }
    }

    if (
      PRIMARY_FIELDS.has(field.name) &&
      form.length >= 4 &&
      /^[a-z0-9]+$/.test(form)
    ) {
      const fuzzyHit = value.tokens.some((docToken) => {
        if (docToken.length < 4) return false;
        return boundedDamerauLevenshtein(form, docToken, 1) === 1;
      });
      if (fuzzyHit) {
        best = betterMatch(best, {
          field: field.name,
          value: value.original,
          queryTerm: token.raw,
          matchKind: 'fuzzy',
          score: field.weight * MATCH_KIND_MULTIPLIER.fuzzy,
        });
      }
    }
  }

  return best;
}

function matchTerm(
  token: SearchQueryToken,
  fields: readonly IndexedField[]
): FieldMatch | null {
  let best: FieldMatch | null = null;
  for (const field of fields) {
    let fieldBest: FieldMatch | null = null;
    for (const value of field.values) {
      const match = matchTokenAgainstValue(token, field, value);
      if (match) {
        fieldBest = betterMatch(fieldBest, match);
      }
    }
    if (fieldBest) {
      best = betterMatch(best, fieldBest);
    }
  }
  return best;
}

function phraseMatch(
  phrase: string,
  fields: readonly IndexedField[]
): FieldMatch | null {
  if (!phrase || !phrase.includes(' ')) return null;
  let best: FieldMatch | null = null;
  for (const field of fields) {
    for (const value of field.values) {
      if (value.phrase.includes(phrase)) {
        best = betterMatch(best, {
          field: field.name,
          value: value.original,
          queryTerm: phrase,
          matchKind: 'phrase',
          score: field.weight * MATCH_KIND_MULTIPLIER.phrase,
        });
      }
    }
  }
  return best;
}

function collectFieldMatches(
  tokens: readonly SearchQueryToken[],
  fields: readonly IndexedField[]
): FieldMatch[] | null {
  const matches: FieldMatch[] = [];
  for (const token of tokens) {
    const match = matchTerm(token, fields);
    if (!match) {
      return null;
    }
    matches.push(match);
  }
  return matches;
}

function scoreMatches(matches: readonly FieldMatch[]): {
  score: number;
  best: FieldMatch;
} {
  const ranked = [...matches].sort((a, b) => b.score - a.score);
  const primary = ranked[0];
  const secondary = ranked
    .slice(1)
    .reduce((sum, match) => sum + match.score * SECONDARY_WEIGHT, 0);
  const cappedSecondary = Math.min(secondary, primary.score * SECONDARY_CAP);
  return {
    score: roundScore(primary.score + cappedSecondary),
    best: primary,
  };
}

function isInFolderScope(path: string, folderPath: string): boolean {
  const folder =
    folderPath.endsWith('/') && folderPath.length > 1
      ? folderPath.slice(0, -1)
      : folderPath;
  if (!folder || folder === '/') {
    return path !== '/';
  }
  return path.startsWith(`${folder}/`);
}

function compareHits<TItem>(
  left: FileSystemSearchHit<TItem>,
  right: FileSystemSearchHit<TItem>
): number {
  if (left.score !== right.score) {
    return right.score - left.score;
  }
  const tierDelta =
    MATCH_KIND_RANK[left.matchTier] - MATCH_KIND_RANK[right.matchTier];
  if (tierDelta !== 0) {
    return tierDelta;
  }
  const titleDelta = left.title.localeCompare(right.title);
  if (titleDelta !== 0) {
    return titleDelta;
  }
  return left.targetKey.localeCompare(right.targetKey);
}

/**
 * Equal-score/equal-tier groups stay in stable title/key order, then only the
 * project slots inside that group are reordered by editorial rank.
 */
function applyProjectTieBreak<TItem>(
  hits: FileSystemSearchHit<TItem>[],
  documentsByKey: ReadonlyMap<string, FileSystemSearchDocument<TItem>>
): FileSystemSearchHit<TItem>[] {
  const ordered = [...hits].sort(compareHits);
  const result: FileSystemSearchHit<TItem>[] = [];
  let index = 0;

  while (index < ordered.length) {
    let end = index + 1;
    while (
      end < ordered.length &&
      ordered[end].score === ordered[index].score &&
      ordered[end].matchTier === ordered[index].matchTier
    ) {
      end += 1;
    }

    const group = ordered.slice(index, end);
    const projectSlots: number[] = [];
    const projects: FileSystemSearchHit<TItem>[] = [];
    group.forEach((hit, slot) => {
      if (hit.kind === 'project') {
        projectSlots.push(slot);
        projects.push(hit);
      }
    });

    projects.sort((left, right) => {
      const leftRank = documentsByKey.get(left.targetKey)?.editorialRank;
      const rightRank = documentsByKey.get(right.targetKey)?.editorialRank;
      const leftRanked = leftRank !== undefined;
      const rightRanked = rightRank !== undefined;
      if (leftRanked && rightRanked && leftRank !== rightRank) {
        return (leftRank as number) - (rightRank as number);
      }
      if (leftRanked !== rightRanked) {
        return leftRanked ? -1 : 1;
      }
      const titleDelta = left.title.localeCompare(right.title);
      if (titleDelta !== 0) return titleDelta;
      return left.targetKey.localeCompare(right.targetKey);
    });

    projectSlots.forEach((slot, projectIndex) => {
      group[slot] = projects[projectIndex];
    });

    result.push(...group);
    index = end;
  }

  return result;
}

function toHit<TItem>(
  indexed: IndexedDocument<TItem>,
  score: number,
  match: FieldMatch,
  matchTier: SearchMatchKind
): FileSystemSearchHit<TItem> {
  const document = indexed.document;
  return {
    targetKey: document.targetKey,
    runtimeId: document.runtimeId,
    kind: document.kind,
    title: document.title,
    filename: document.filename,
    extension: document.extension,
    path: document.path,
    parentPath: document.parentPath,
    subtitle: document.subtitle,
    score,
    matchTier,
    match: {
      field: match.field,
      fieldLabel: fieldLabel(match.field),
      value: match.value,
      queryTerm: match.queryTerm,
      matchKind: match.matchKind,
      reason: `${fieldLabel(match.field)} · ${match.value}`,
    },
    sourceItem: document.sourceItem,
  };
}

export function querySearchIndex<TItem>(
  index: SearchIndex<TItem>,
  query: string,
  options: QuerySearchIndexOptions = {}
): FileSystemSearchHit<TItem>[] {
  if (isMeaninglessQuery(query)) {
    return [];
  }

  const internal = index as InternalSearchIndex<TItem>;
  const indexedDocs = internal.indexed ?? [];
  const scope = options.scope ?? 'all';
  const documentsByKey = new Map(
    index.documents.map((document) => [document.targetKey, document])
  );

  const extensionQuery = isExtensionQuery(query);
  const trimmedExact = foldDiacritics(String(query ?? '').trim()).toLowerCase();
  const tokens = tokenizeSearchQuery(query);
  const phrase = normalizeSearchText(query);
  const hits: FileSystemSearchHit<TItem>[] = [];

  for (const indexed of indexedDocs) {
    const document = indexed.document;
    if (scope !== 'all' && !isInFolderScope(document.path, scope.folderPath)) {
      continue;
    }

    if (extensionQuery) {
      if (indexed.extension !== extensionQuery) {
        continue;
      }
      hits.push(
        toHit(
          indexed,
          roundScore(
            SEARCH_FIELD_WEIGHTS.extension *
              MATCH_KIND_MULTIPLIER.exact_extension
          ),
          {
            field: 'extension',
            value: `.${extensionQuery}`,
            queryTerm: query.trim(),
            matchKind: 'exact_extension',
            score:
              SEARCH_FIELD_WEIGHTS.extension *
              MATCH_KIND_MULTIPLIER.exact_extension,
          },
          'exact_extension'
        )
      );
      continue;
    }

    if (indexed.filenameExact === trimmedExact) {
      hits.push(
        toHit(
          indexed,
          roundScore(
            SEARCH_FIELD_WEIGHTS.filename * MATCH_KIND_MULTIPLIER.exact_filename
          ),
          {
            field: 'filename',
            value: document.filename,
            queryTerm: query.trim(),
            matchKind: 'exact_filename',
            score:
              SEARCH_FIELD_WEIGHTS.filename *
              MATCH_KIND_MULTIPLIER.exact_filename,
          },
          'exact_filename'
        )
      );
      continue;
    }

    if (indexed.titleExact === trimmedExact) {
      hits.push(
        toHit(
          indexed,
          roundScore(
            SEARCH_FIELD_WEIGHTS.title * MATCH_KIND_MULTIPLIER.exact_title
          ),
          {
            field: 'title',
            value: document.title,
            queryTerm: query.trim(),
            matchKind: 'exact_title',
            score:
              SEARCH_FIELD_WEIGHTS.title * MATCH_KIND_MULTIPLIER.exact_title,
          },
          'exact_title'
        )
      );
      continue;
    }

    const termMatches = collectFieldMatches(tokens, indexed.fields);
    if (!termMatches) {
      continue;
    }

    const phraseHit = phraseMatch(phrase, indexed.fields);
    if (phraseHit) {
      termMatches.push(phraseHit);
    }

    const scored = scoreMatches(termMatches);
    const bestKind =
      phraseHit &&
      MATCH_KIND_RANK.phrase < MATCH_KIND_RANK[scored.best.matchKind]
        ? 'phrase'
        : scored.best.matchKind;
    hits.push(toHit(indexed, scored.score, scored.best, bestKind));
  }

  const ranked = applyProjectTieBreak(hits, documentsByKey);
  if (typeof options.limit === 'number' && options.limit >= 0) {
    return ranked.slice(0, options.limit);
  }
  return ranked;
}

export function resolveSearchHitItem<TItem>(
  hit: FileSystemSearchHit<TItem>
): TItem {
  return hit.sourceItem;
}
