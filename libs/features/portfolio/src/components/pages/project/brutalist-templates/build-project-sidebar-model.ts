import type { ProjectData } from '../types';

export type ProjectResourceLink = {
  id: string;
  label: string;
  url: string;
  kind: 'demo' | 'source' | 'additional';
};

export type ProjectDetailItem = {
  id: string;
  label: string;
  value: string;
  href?: string;
};

export type ProjectSidebarModel = {
  resources: ProjectResourceLink[];
  details: ProjectDetailItem[];
  technologies: string[];
  collaborators: Array<{ name: string; role?: string; url?: string }>;
  teamLabel: string;
};

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function formatMonthYear(value?: string | null): string | null {
  if (!value) return null;
  const match = String(value)
    .trim()
    .match(/^(\d{4})-(\d{2})/);
  if (!match) return null;
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return null;
  return `${MONTHS[monthIndex]} ${match[1]}`;
}

function yearFromProject(data: ProjectData): string | null {
  const candidates = [
    data.technical?.timeline?.endDate,
    data.metadata?.lastUpdated,
    data.technical?.timeline?.startDate,
  ];
  for (const c of candidates) {
    if (!c) continue;
    const y = String(c).slice(0, 4);
    if (/^\d{4}$/.test(y)) return y;
  }
  return null;
}

function dedupeByUrl<T extends { url: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const key = item.url.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/** Roles that become labeled detail rows (label from role, value = name). */
function detailCreditLabel(role?: string): string | null {
  if (!role?.trim()) return null;
  const normalized = role.trim();
  if (/^character\s*rig$/i.test(normalized)) return 'Character rig';
  if (/\bdesign\b/i.test(normalized)) return 'Design';
  return null;
}

/**
 * Sidebar / compact-mobile facts: resources first, then role, org, dates, etc.
 * Omits redundant type/difficulty/tags/subcategories and empty groups.
 */
export function buildProjectSidebarModel(
  data: ProjectData
): ProjectSidebarModel {
  const resourceLabels = data.caseStudy?.resourceLabels;
  const resources: ProjectResourceLink[] = [];

  if (data.links?.liveDemo) {
    resources.push({
      id: 'live-demo',
      label: resourceLabels?.liveDemo?.trim() || 'Live Demo',
      url: data.links.liveDemo,
      kind: 'demo',
    });
  }
  if (data.links?.repository) {
    resources.push({
      id: 'repository',
      label: resourceLabels?.repository?.trim() || 'Source Code',
      url: data.links.repository,
      kind: 'source',
    });
  }
  if (data.links?.caseStudy) {
    resources.push({
      id: 'case-study',
      label: 'Case Study',
      url: data.links.caseStudy,
      kind: 'additional',
    });
  }
  for (const [index, link] of (data.links?.additionalLinks || []).entries()) {
    if (!link?.url) continue;
    resources.push({
      id: `additional-${index}`,
      label: link.title || 'Link',
      url: link.url,
      kind: 'additional',
    });
  }

  const details: ProjectDetailItem[] = [];
  if (data.technical?.myRole?.trim()) {
    details.push({
      id: 'role',
      label: 'Role',
      value: data.technical.myRole.trim(),
    });
  }
  if (data.basics?.context?.trim()) {
    details.push({
      id: 'context',
      label: data.caseStudy?.organizationLabel || 'Context',
      value: data.basics.context.trim(),
    });
  }

  const allCollaborators = (data.technical?.collaborators || [])
    .filter((c) => c?.name?.trim())
    .map((c) => ({
      name: c.name.trim(),
      role: c.role?.trim() || undefined,
      url: c.url?.trim() || undefined,
    }));

  const detailCredits: typeof allCollaborators = [];
  const teamCollaborators: typeof allCollaborators = [];
  for (const collaborator of allCollaborators) {
    const creditLabel = detailCreditLabel(collaborator.role);
    if (creditLabel) {
      detailCredits.push(collaborator);
      details.push({
        id: `${creditLabel.toLowerCase().replace(/\s+/g, '-')}-${
          collaborator.name
        }`,
        label: creditLabel,
        value: collaborator.name,
        href: collaborator.url,
      });
    } else {
      teamCollaborators.push(collaborator);
    }
  }

  const startLabel = formatMonthYear(data.technical?.timeline?.startDate);
  const endLabel = formatMonthYear(data.technical?.timeline?.endDate);
  if (startLabel && endLabel) {
    details.push({
      id: 'dates',
      label: 'Dates',
      value: `${startLabel} – ${endLabel}`,
    });
  } else {
    const year = yearFromProject(data);
    if (year) {
      details.push({ id: 'year', label: 'Year', value: year });
    }
    const duration = data.technical?.timeline?.duration?.trim();
    if (duration && !/^(n\/?a|tbd|unknown)$/i.test(duration)) {
      details.push({ id: 'duration', label: 'Duration', value: duration });
    }
  }

  const category = data.basics?.category?.replace(/-/g, ' ');
  const orgLabel = data.caseStudy?.organizationLabel;
  if (category && data.basics?.type !== 'professional' && orgLabel !== 'Type') {
    details.push({ id: 'category', label: 'Category', value: category });
  }

  const status = data.metadata?.status;
  if (status && status !== 'live') {
    details.push({ id: 'status', label: 'Status', value: status });
  }

  const technologies = (data.technical?.technologies || [])
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    resources: dedupeByUrl(resources),
    details,
    technologies,
    collaborators: teamCollaborators,
    teamLabel: data.caseStudy?.teamLabel?.trim() || 'Team',
  };
}
