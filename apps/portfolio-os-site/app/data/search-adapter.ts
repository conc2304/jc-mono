import {
  FileSystemItem,
  FileSystemSearchDocument,
  FileSystemSearchKind,
} from '@jc/file-system';

import { getProjectRank } from './coding-projects/project-order';
import {
  PROJECT_SEARCH_TERMS,
  validateProjectSearchTerms,
} from './search-editorial-terms';

const IGNORED_TAGS = new Set([
  'featured',
  'work',
  'personal',
  'school',
  'graduate',
  'professional',
  'important',
]);

type SearchableItem = FileSystemItem;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => asString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function unique(values: readonly (string | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    if (!value) continue;
    const key = value.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(value.trim());
  }
  return out;
}

function parentPathOf(path: string): string {
  if (!path || path === '/') return '/';
  const idx = path.lastIndexOf('/');
  return idx <= 0 ? '/' : path.slice(0, idx);
}

function deriveExtension(item: SearchableItem): string | null {
  if (item.extension) {
    return item.extension.replace(/^\./, '').toLowerCase();
  }
  if (item.type === 'folder') return null;
  const dot = item.name.lastIndexOf('.');
  if (dot > 0 && dot < item.name.length - 1) {
    return item.name.slice(dot + 1).toLowerCase();
  }
  return null;
}

function basename(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
}

export function isHiddenOrRestricted(
  item: SearchableItem | undefined
): boolean {
  if (!item) return true;
  if ((item as { hidden?: boolean }).hidden === true) return true;
  const custom = item.metadata?.customProperties;
  if (custom?.hidden === true) return true;
  const accessLevel =
    custom?.accessLevel ??
    (isRecord(item.fileData)
      ? (item.fileData.osIntegration as { accessLevel?: string } | undefined)
          ?.accessLevel
      : undefined);
  return Boolean(accessLevel && accessLevel !== 'public');
}

export function isExcludedSystemLink(item: SearchableItem): boolean {
  if (item.type !== 'link') return false;
  const tags = item.metadata?.tags ?? [];
  const linkUrl = item.metadata?.customProperties?.linkUrl;
  return tags.includes('system') && (linkUrl === '/' || linkUrl === '/nope');
}

function isProjectData(data: unknown): data is {
  id: string;
  projectName: string;
  projectSubtitle?: string;
  slug?: string;
  basics?: {
    description?: string;
    context?: string;
    category?: string;
    subcategories?: string[];
  };
  technical?: {
    technologies?: string[];
    myRole?: string;
    collaborators?: Array<{ name?: string; role?: string }>;
    timeline?: { startDate?: string; endDate?: string };
  };
  metadata?: { tags?: string[] };
} {
  return (
    isRecord(data) &&
    typeof data.id === 'string' &&
    typeof data.projectName === 'string' &&
    isRecord(data.basics)
  );
}

function isResumeData(data: unknown): data is {
  title?: string;
  summary?: string;
  coreCompetencies?: { categories?: string[] };
  technicalSkills?: Record<string, string[]>;
  workExperience?: Array<{
    company?: string;
    position?: string;
    description?: string;
  }>;
  education?: Array<{ institution?: string; degree?: string }>;
} {
  return (
    isRecord(data) &&
    isRecord(data.contactInfo) &&
    Array.isArray(data.workExperience) &&
    isRecord(data.technicalSkills)
  );
}

function isSculptureList(data: unknown): data is Array<{
  title?: string;
  subtitle?: string;
  materials?: string;
  date?: string;
}> {
  return (
    Array.isArray(data) &&
    data.length > 0 &&
    isRecord(data[0]) &&
    typeof data[0].title === 'string' &&
    typeof data[0].materials === 'string'
  );
}

function kindOf(item: SearchableItem): FileSystemSearchKind {
  if (item.type === 'folder') return 'folder';
  if (item.type === 'link') return 'link';
  if (isProjectData(item.fileData)) return 'project';
  if (item.type === 'Site Color Themes') return 'app';
  return 'file';
}

function targetKeyOf(item: SearchableItem, kind: FileSystemSearchKind): string {
  if (kind === 'project' && isProjectData(item.fileData)) {
    return `project:${item.fileData.id}`;
  }
  return `${kind}:${item.path}`;
}

function yearsFrom(values: readonly (string | Date | undefined)[]): string[] {
  const years = new Set<string>();
  for (const value of values) {
    if (!value) continue;
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      years.add(String(value.getFullYear()));
      continue;
    }
    if (typeof value === 'string') {
      const matches = value.match(/\b(?:19|20)\d{2}\b/g);
      matches?.forEach((year) => years.add(year));
    }
  }
  return [...years];
}

function splitLabeledList(value: string, label: string): string[] {
  const prefix = `${label}:`;
  if (!value.toLowerCase().startsWith(prefix.toLowerCase())) return [];
  return value
    .slice(prefix.length)
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

function galleryTermsFromImage(image: Record<string, unknown>): string[] {
  const terms: string[] = [
    ...asStringArray(image.tags),
    ...asStringArray(image.categories),
  ];
  const medium = asString(image.medium);
  if (medium) {
    terms.push(medium, ...medium.split(/\s*-\s*/).map((part) => part.trim()));
  }

  // Converted gallery images keep public mediums/tags on detailedCaption.
  const detailed = asString(image.detailedCaption);
  if (detailed) {
    const parts = detailed
      .split('|')
      .map((part) => part.trim())
      .filter(Boolean);
    for (const part of parts.slice(1)) {
      if (/^\d{4}$/.test(part)) continue;
      const labeledTags = splitLabeledList(part, 'Tags');
      const labeledCategories = splitLabeledList(part, 'Categories');
      if (labeledTags.length || labeledCategories.length) {
        terms.push(...labeledTags, ...labeledCategories);
        continue;
      }
      terms.push(part, ...part.split(/\s*-\s*/).map((token) => token.trim()));
    }
  }

  return terms;
}

function gallerySummary(item: SearchableItem): {
  categories: string[];
  highlights: string[];
} {
  const props = (item.renderer?.props ?? {}) as Record<string, unknown>;
  const images = Array.isArray(props.images) ? props.images : [];
  const categories: string[] = [];
  for (const image of images) {
    if (!isRecord(image)) continue;
    categories.push(...galleryTermsFromImage(image));
  }
  const highlight = isRecord(props?.highlightVideo)
    ? asString(props.highlightVideo.title)
    : undefined;
  return {
    categories: unique(categories),
    highlights: unique([highlight]),
  };
}

function projectFields(
  item: SearchableItem,
  project: NonNullable<ReturnType<typeof asProject>>
): Record<string, string[]> {
  const editorial = PROJECT_SEARCH_TERMS[project.id]?.keywords ?? [];
  const tags = unique([
    ...(item.metadata.tags ?? []).filter(
      (tag) => !IGNORED_TAGS.has(tag.toLowerCase())
    ),
    ...(project.metadata?.tags ?? []).filter(
      (tag) => !IGNORED_TAGS.has(tag.toLowerCase())
    ),
  ]);

  return {
    title: unique([project.projectName, item.name]),
    filename: unique([item.name, basename(item.name)]),
    slug: unique([project.slug]),
    organization: unique([project.basics?.context]),
    technology: unique(project.technical?.technologies ?? []),
    extension: unique([deriveExtension(item) ?? undefined]),
    subtitle: unique([project.projectSubtitle]),
    role: unique([project.technical?.myRole]),
    category: unique([
      project.basics?.category,
      ...(project.basics?.subcategories ?? []),
    ]),
    tag: tags,
    keyword: unique([...editorial]),
    description: unique([
      project.basics?.description,
      item.metadata.description,
    ]),
    credits: unique(
      (project.technical?.collaborators ?? []).flatMap((person) => [
        person.name,
        person.role,
      ])
    ),
    year: yearsFrom([
      project.technical?.timeline?.startDate,
      project.technical?.timeline?.endDate,
      item.dateModified,
    ]),
    path: unique([item.path, parentPathOf(item.path)]),
  };
}

function asProject(data: unknown) {
  return isProjectData(data) ? data : null;
}

function resumeFields(
  item: SearchableItem,
  resume: NonNullable<ReturnType<typeof asResume>>
): Record<string, string[]> {
  const skills = Object.values(resume.technicalSkills ?? {}).flat();
  return {
    title: unique([item.name, resume.title]),
    filename: unique([item.name]),
    extension: unique([deriveExtension(item) ?? undefined]),
    subtitle: unique([resume.title]),
    description: unique([item.metadata.description, resume.summary]),
    category: unique(resume.coreCompetencies?.categories ?? []),
    resumeExperience: unique(
      (resume.workExperience ?? []).flatMap((job) => [
        job.company,
        job.position,
        job.description,
      ])
    ),
    resumeSkill: unique(skills),
    credits: unique(
      (resume.education ?? []).flatMap((entry) => [
        entry.institution,
        entry.degree,
      ])
    ),
    tag: unique(
      (item.metadata.tags ?? []).filter(
        (tag) => !IGNORED_TAGS.has(tag.toLowerCase())
      )
    ),
    path: unique([item.path]),
  };
}

function asResume(data: unknown) {
  return isResumeData(data) ? data : null;
}

function sculptureFields(
  item: SearchableItem,
  sculptures: NonNullable<ReturnType<typeof asSculptures>>
): Record<string, string[]> {
  return {
    title: unique([item.name]),
    filename: unique([item.name]),
    description: unique([item.metadata.description]),
    tag: unique(item.metadata.tags ?? []),
    category: unique(sculptures.map((piece) => piece.materials)),
    highlights: unique(
      sculptures.flatMap((piece) => [piece.title, piece.subtitle])
    ),
    year: yearsFrom(sculptures.map((piece) => piece.date)),
    path: unique([item.path]),
  };
}

function asSculptures(data: unknown) {
  return isSculptureList(data) ? data : null;
}

function defaultFields(item: SearchableItem): Record<string, string[]> {
  const gallery = gallerySummary(item);
  const caption = asString(item.metadata.thumbnail?.caption);
  return {
    title: unique([item.name]),
    filename: unique([item.name, basename(item.name)]),
    extension: unique([deriveExtension(item) ?? undefined]),
    description: unique([item.metadata.description]),
    tag: unique(
      (item.metadata.tags ?? []).filter(
        (tag) => !IGNORED_TAGS.has(tag.toLowerCase())
      )
    ),
    category: unique([
      item.type !== 'file' && item.type !== 'folder' && item.type !== 'link'
        ? item.type
        : undefined,
      ...gallery.categories,
    ]),
    highlights: gallery.highlights,
    caption: unique([caption]),
    year: yearsFrom([item.dateModified, item.dateCreated]),
    path: unique([item.path, parentPathOf(item.path)]),
  };
}

function fieldsFor(item: SearchableItem): Record<string, string[]> {
  const project = asProject(item.fileData);
  if (project) return projectFields(item, project);
  const resume = asResume(item.fileData);
  if (resume) return resumeFields(item, resume);
  const sculptures = asSculptures(item.fileData);
  if (sculptures) return sculptureFields(item, sculptures);
  return defaultFields(item);
}

/**
 * `customProperties.searchTargets` on an app item: extra results that deep-link into that one app
 * (e.g. a scene of a multi-scene app). They are links to the app's URL, never separate tree items,
 * so opening one focuses the existing window instead of creating another.
 */
function addSearchTargets(
  item: SearchableItem,
  documents: Map<string, FileSystemSearchDocument<SearchableItem>>
): void {
  const targets = item.metadata?.customProperties?.searchTargets;
  if (!Array.isArray(targets)) return;
  for (const target of targets) {
    if (!isRecord(target)) continue;
    const key = asString(target.key);
    const title = asString(target.title);
    const url = asString(target.url);
    if (!key || !title || !url) continue;
    const description = asString(target.description);
    const tags = asStringArray(target.tags);
    const targetKey = `link:${item.id}:${key}`;
    const sourceItem: SearchableItem = {
      ...item,
      id: `${item.id}:${key}`,
      name: title,
      type: 'link',
      children: undefined,
      metadata: {
        ...item.metadata,
        description,
        tags,
        customProperties: { linkUrl: url },
      },
    };
    documents.set(targetKey, {
      targetKey,
      runtimeId: sourceItem.id,
      kind: 'link',
      title,
      filename: title,
      extension: null,
      path: item.path,
      parentPath: parentPathOf(item.path),
      subtitle: item.name,
      fields: {
        title: unique([title]),
        filename: unique([title]),
        description: unique([description]),
        tag: unique(tags),
        path: unique([item.path]),
      },
      sourceItem,
    });
  }
}

export function buildPortfolioSearchDocuments(
  items: readonly SearchableItem[]
): FileSystemSearchDocument<SearchableItem>[] {
  const documents = new Map<string, FileSystemSearchDocument<SearchableItem>>();
  const aliases: SearchableItem[] = [];
  const visited = new Set<SearchableItem>();

  const visit = (list: readonly SearchableItem[]) => {
    for (const item of list) {
      if (visited.has(item)) continue;
      visited.add(item);

      if (isHiddenOrRestricted(item)) {
        continue;
      }

      if (isExcludedSystemLink(item)) {
        continue;
      }

      const custom = item.metadata?.customProperties;
      if (custom?.isAlias === true) {
        aliases.push(item);
        continue;
      }

      const kind = kindOf(item);
      const targetKey = targetKeyOf(item, kind);
      const project = asProject(item.fileData);
      documents.set(targetKey, {
        targetKey,
        runtimeId: item.id,
        kind,
        title: project?.projectName ?? item.name,
        filename: item.name,
        extension: deriveExtension(item),
        path: item.path,
        parentPath: parentPathOf(item.path),
        subtitle: project?.projectSubtitle ?? asResume(item.fileData)?.title,
        editorialRank: project ? getProjectRank(project.id) : undefined,
        fields: fieldsFor(item),
        sourceItem: item,
      });

      addSearchTargets(item, documents);

      if (item.children?.length) {
        visit(item.children as SearchableItem[]);
      }
    }
  };

  visit(items);

  for (const alias of aliases) {
    if (isHiddenOrRestricted(alias)) continue;
    const targetKey = asString(alias.metadata.customProperties?.aliasTargetKey);
    if (!targetKey) continue;
    const target = documents.get(targetKey);
    if (!target) continue;
    const label =
      asString(alias.metadata.customProperties?.aliasLabel) ?? alias.name;
    target.fields = {
      ...target.fields,
      slug: unique([...(target.fields.slug ?? []), label, alias.name]),
    };
  }

  const projectIds = [...documents.values()]
    .filter((doc) => doc.kind === 'project')
    .map((doc) => doc.targetKey.replace(/^project:/, ''));
  const stale = validateProjectSearchTerms(projectIds);
  if (stale.length > 0 && typeof console !== 'undefined') {
    console.warn(
      `[search-adapter] editorial terms reference unknown project IDs: ${stale.join(
        ', '
      )}`
    );
  }

  return [...documents.values()];
}
