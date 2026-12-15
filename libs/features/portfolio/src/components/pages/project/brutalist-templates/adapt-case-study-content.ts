/**
 * Pure adapter: legacy ProjectData content → Overview / Solution / Impact sections.
 * Does not mutate source data. Word counts are editorial guidance only (never truncate).
 */

export type CaseStudySectionId = 'overview' | 'solution' | 'impact';

export type CaseStudySection = {
  id: CaseStudySectionId;
  title: string;
  displayIndex: number;
  markdown: string;
};

export type CaseStudySectionTitles = {
  overview?: string;
  solution?: string;
  impact?: string;
};

/** Optional rewritten fields — when present, take precedence over legacy keys. */
export type CaseStudyContentFields = {
  overview?: string | string[];
  process?: string | string[];
  challenges?: string | string[];
  results?: string | string[];
  learnings?: string | string[];
  caseStudyOverview?: string | string[];
  caseStudySolution?: string | string[];
  caseStudyImpact?: string | string[];
};

export type CaseStudyAdaptInput = {
  heroDescription?: string | null;
  /** Public engagement string (basics.context). Not internal metadata. */
  context?: string | null;
  myRole?: string | null;
  content?: CaseStudyContentFields | null;
  sectionTitles?: CaseStudySectionTitles | null;
};

export type CaseStudyAdaptResult = {
  sections: CaseStudySection[];
  editorialFlags: string[];
};

const DEFAULT_TITLES: Record<CaseStudySectionId, string> = {
  overview: 'Overview',
  solution: 'Solution',
  impact: 'Impact',
};

const REFLECTION_ONLY =
  /\b(looking back|i am proud|i'm proud|personally fulfilling|grew as (an )?artist|emotional journey|self-discovery)\b/i;

function normalizeBlocks(value?: string | string[] | null): string[] {
  if (value == null) return [];
  const list = Array.isArray(value) ? value : [value];
  return list
    .map((block) => (typeof block === 'string' ? block.trim() : ''))
    .filter((block) => block.length > 0);
}

function joinBlocks(blocks: string[]): string {
  return blocks.join('\n\n');
}

function includesNormalized(haystack: string, needle: string): boolean {
  const h = haystack.replace(/\s+/g, ' ').trim().toLowerCase();
  const n = needle.replace(/\s+/g, ' ').trim().toLowerCase();
  if (!n) return false;
  return h.includes(n);
}

function isNearDuplicate(a: string, b: string): boolean {
  const na = a.replace(/\s+/g, ' ').trim().toLowerCase();
  const nb = b.replace(/\s+/g, ' ').trim().toLowerCase();
  if (!na || !nb) return false;
  if (na === nb) return true;
  // Exact block equality only for “hero one-liner” skip — also treat as dup if one equals the other
  return false;
}

function filterHeroRepeat(
  overviewBlocks: string[],
  heroDescription?: string | null
): string[] {
  const hero = heroDescription?.trim();
  if (!hero) return overviewBlocks;
  return overviewBlocks.filter((block) => !isNearDuplicate(block, hero));
}

function appendUniqueLearnings(
  solutionBlocks: string[],
  learnings: string[],
  flags: string[]
): string[] {
  const solutionText = joinBlocks(solutionBlocks);
  const closing: string[] = [];

  for (const learning of learnings) {
    if (
      includesNormalized(solutionText, learning) ||
      closing.some((c) => isNearDuplicate(c, learning))
    ) {
      flags.push(
        `Repetitive learning omitted from Solution (already present in process/challenges): “${learning.slice(
          0,
          80
        )}${learning.length > 80 ? '…' : ''}”`
      );
      continue;
    }
    if (REFLECTION_ONLY.test(learning)) {
      flags.push(
        `Reflection-only learning flagged for editorial review: “${learning.slice(
          0,
          80
        )}${learning.length > 80 ? '…' : ''}”`
      );
      // Still preserve unique material so content is not silently dropped
      closing.push(learning);
      continue;
    }
    closing.push(learning);
  }

  return [...solutionBlocks, ...closing];
}

function buildOverviewMarkdown(input: CaseStudyAdaptInput): string | null {
  const content = input.content;
  const rewritten = normalizeBlocks(content?.caseStudyOverview);
  if (rewritten.length) {
    return joinBlocks(rewritten);
  }

  const parts: string[] = [];
  const context = input.context?.trim();
  if (context) parts.push(context);

  const role = input.myRole?.trim();
  // Role is shown in sidebar; only fold into Overview when it adds contribution clarity
  // and is not already covered by context/overview. Prefer a short contribution line.
  const overviewBlocks = filterHeroRepeat(
    normalizeBlocks(content?.overview),
    input.heroDescription
  );

  const overviewJoined = joinBlocks(overviewBlocks);
  if (
    role &&
    !includesNormalized(context || '', role) &&
    !includesNormalized(overviewJoined, role)
  ) {
    parts.push(`Jose’s role: ${role}`);
  }

  parts.push(...overviewBlocks);

  const markdown = joinBlocks(parts);
  return markdown.length ? markdown : null;
}

function buildSolutionMarkdown(
  input: CaseStudyAdaptInput,
  flags: string[]
): string | null {
  const content = input.content;
  const rewritten = normalizeBlocks(content?.caseStudySolution);
  if (rewritten.length) {
    return joinBlocks(rewritten);
  }

  const process = normalizeBlocks(content?.process);
  const challenges = normalizeBlocks(content?.challenges);
  const learnings = normalizeBlocks(content?.learnings);

  let blocks = [...process, ...challenges];
  if (learnings.length) {
    blocks = appendUniqueLearnings(blocks, learnings, flags);
  }

  const markdown = joinBlocks(blocks);
  return markdown.length ? markdown : null;
}

function hasAuthoredCaseStudyCopy(
  content?: CaseStudyContentFields | null
): boolean {
  return (
    normalizeBlocks(content?.caseStudyOverview).length > 0 ||
    normalizeBlocks(content?.caseStudySolution).length > 0 ||
    normalizeBlocks(content?.caseStudyImpact).length > 0
  );
}

function buildImpactMarkdown(input: CaseStudyAdaptInput): string | null {
  const content = input.content;
  const rewritten = normalizeBlocks(content?.caseStudyImpact);
  if (rewritten.length) {
    return joinBlocks(rewritten);
  }

  // When any rewritten case-study field is authored, do not fall back to legacy
  // results — allows Overview/Solution-only rewrites without a forced Impact.
  if (hasAuthoredCaseStudyCopy(content)) {
    return null;
  }

  // Never substitute learnings for results
  const results = normalizeBlocks(content?.results);
  const markdown = joinBlocks(results);
  return markdown.length ? markdown : null;
}

export function adaptCaseStudyContent(
  input: CaseStudyAdaptInput
): CaseStudyAdaptResult {
  const flags: string[] = [];
  const titles = input.sectionTitles || {};

  const candidates: Array<{
    id: CaseStudySectionId;
    markdown: string | null;
  }> = [
    { id: 'overview', markdown: buildOverviewMarkdown(input) },
    { id: 'solution', markdown: buildSolutionMarkdown(input, flags) },
    { id: 'impact', markdown: buildImpactMarkdown(input) },
  ];

  const sections: CaseStudySection[] = [];
  let displayIndex = 0;
  for (const candidate of candidates) {
    if (!candidate.markdown) continue;
    displayIndex += 1;
    sections.push({
      id: candidate.id,
      title: titles[candidate.id]?.trim() || DEFAULT_TITLES[candidate.id],
      displayIndex,
      markdown: candidate.markdown,
    });
  }

  return { sections, editorialFlags: flags };
}
