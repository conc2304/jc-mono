import { SearchQueryToken } from './types';

const MAX_QUERY_LENGTH = 240;
const MAX_QUERY_TERMS = 12;

const DOTTED_TECH =
  /^(three|p5|d3|next|node|vue|stencil|nest|angular|tensorflow)[.-]?(js|ts)$/;
const COMPACT_TECH =
  /^(three|p5|d3|next|node|vue|stencil|nest|angular|tensorflow)(js|ts)$/;

export function foldDiacritics(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function splitCamelCase(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
}

function preserveTechnicalChunk(chunk: string): string | null {
  if (/^[a-z0-9]+[#+]+$/.test(chunk)) {
    return chunk;
  }
  const dotted = chunk.match(DOTTED_TECH);
  if (dotted) {
    return `${dotted[1]}.${dotted[2]}`;
  }
  const compact = chunk.match(COMPACT_TECH);
  if (compact) {
    return `${compact[1]}.${compact[2]}`;
  }
  return null;
}

export function normalizeSearchText(raw: string): string {
  const camelSplit = splitCamelCase(String(raw ?? ''));
  const folded = foldDiacritics(camelSplit)
    .toLowerCase()
    .replace(/[\u2018\u2019']/g, '')
    .replace(/[\u2013\u2014]/g, ' ');

  const chunks = folded.split(/[^a-z0-9#+.]+/).filter(Boolean);
  const normalized = chunks.map((chunk) => {
    const technical = preserveTechnicalChunk(chunk);
    if (technical) {
      return technical;
    }
    return chunk.replace(/^\.+|\.+$/g, '');
  });

  return normalized.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

function uniqueForms(forms: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const form of forms) {
    if (!form || seen.has(form)) continue;
    seen.add(form);
    out.push(form);
  }
  return out;
}

export function tokenizeNormalizedText(normalized: string): string[] {
  if (!normalized) return [];
  const tokens = new Set<string>();

  for (const chunk of normalized.split(/\s+/).filter(Boolean)) {
    const technical = preserveTechnicalChunk(chunk);
    if (technical) {
      tokens.add(technical);
      tokens.add(technical.replace('.', ''));
      continue;
    }

    if (/^[a-z0-9]+[#+]+$/.test(chunk)) {
      tokens.add(chunk);
      continue;
    }

    if (chunk.includes('.') || chunk.includes('-')) {
      for (const part of chunk.split(/[.-]+/).filter(Boolean)) {
        tokens.add(part);
      }
      const joined = chunk.replace(/[.-]+/g, '');
      if (joined.length > 0 && joined.length <= 24) {
        tokens.add(joined);
      }
      continue;
    }

    tokens.add(chunk);
  }

  return [...tokens];
}

export function tokenizeSearchQuery(query: string): SearchQueryToken[] {
  const clipped = String(query ?? '').slice(0, MAX_QUERY_LENGTH);
  const normalized = normalizeSearchText(clipped);
  if (!normalized) {
    return [];
  }

  const tokens: SearchQueryToken[] = [];
  for (const chunk of normalized.split(/\s+/).filter(Boolean)) {
    if (tokens.length >= MAX_QUERY_TERMS) break;

    const technical = preserveTechnicalChunk(chunk);
    if (technical) {
      tokens.push({
        raw: chunk,
        forms: uniqueForms([technical, technical.replace('.', '')]),
      });
      continue;
    }

    if (/^[a-z0-9]+[#+]+$/.test(chunk)) {
      tokens.push({ raw: chunk, forms: [chunk] });
      continue;
    }

    tokens.push({ raw: chunk, forms: [chunk] });
  }

  return tokens;
}

export function isExtensionQuery(query: string): string | null {
  const trimmed = String(query ?? '').trim();
  const match = trimmed.match(/^\.([A-Za-z0-9]+)$/);
  return match ? match[1].toLowerCase() : null;
}

export function isMeaninglessQuery(query: string): boolean {
  if (isExtensionQuery(query)) {
    return false;
  }
  return tokenizeSearchQuery(query).length === 0;
}
