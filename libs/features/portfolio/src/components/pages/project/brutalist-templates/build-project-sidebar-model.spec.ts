import { buildProjectSidebarModel } from './build-project-sidebar-model';

import type { ProjectData } from '../types';

const base = (overrides: Partial<ProjectData> = {}): ProjectData => {
  const {
    basics: basicsOverride,
    technical: technicalOverride,
    media: mediaOverride,
    links: linksOverride,
    metadata: metadataOverride,
    ...rest
  } = overrides;

  return {
    id: 'test',
    projectName: 'Test',
    basics: {
      type: 'professional',
      category: 'web',
      description: 'Hero',
      context: 'Acme Corp engagement',
      subcategories: ['cms'],
      ...basicsOverride,
    },
    technical: {
      myRole: 'Lead developer',
      technologies: ['React', 'TypeScript'],
      timeline: {
        startDate: '2024-01',
        endDate: '2024-06',
        duration: '6 months',
      },
      collaborators: [
        { name: 'Ada', role: 'Design', url: 'https://example.com/ada' },
      ],
      ...technicalOverride,
    },
    media: {
      hero: { relativePath: 'x.jpg', alt: 'x' },
      ...mediaOverride,
    },
    links: {
      liveDemo: 'https://demo.example',
      repository: 'https://github.com/example/repo',
      additionalLinks: [
        { title: 'Docs', url: 'https://docs.example' },
        { title: 'Dup', url: 'https://demo.example' },
      ],
      ...linksOverride,
    },
    metadata: {
      status: 'live',
      difficulty: 'advanced',
      tags: ['web'],
      ...metadataOverride,
    },
    ...rest,
  } as ProjectData;
};

describe('buildProjectSidebarModel', () => {
  it('lists resources first with deduped URLs and prioritizes role/context/dates', () => {
    const model = buildProjectSidebarModel(
      base({
        caseStudy: {
          organizationLabel: 'Company',
          resourceLabels: {
            liveDemo: 'Visit site',
            repository: 'View source on GitHub',
          },
        },
      })
    );

    expect(model.resources.map((r) => r.label)).toEqual([
      'Visit site',
      'View source on GitHub',
      'Docs',
    ]);
    expect(model.details.map((d) => d.id)).toEqual([
      'role',
      'context',
      'design-Ada',
      'dates',
    ]);
    expect(model.details.find((d) => d.id === 'context')?.label).toBe(
      'Company'
    );
    expect(model.details.find((d) => d.id === 'dates')?.value).toBe(
      'Jan 2024 – Jun 2024'
    );
    expect(model.details.find((d) => d.id === 'design-Ada')?.value).toBe('Ada');
    expect(model.technologies).toEqual(['React', 'TypeScript']);
    expect(model.collaborators).toEqual([]);
  });

  it('omits redundant type and live status; shows category for non-professional', () => {
    const model = buildProjectSidebarModel(
      base({
        basics: {
          type: 'personal',
          category: 'creative-coding',
          description: 'Hero',
          context: 'Weekend experiment',
        },
        metadata: { status: 'live' },
      })
    );

    expect(model.details.find((d) => d.id === 'category')?.value).toBe(
      'creative coding'
    );
    expect(model.details.find((d) => d.id === 'status')).toBeUndefined();
    expect(model.details.find((d) => d.label === 'Type')).toBeUndefined();
  });

  it('promotes Character rig credits into details', () => {
    const model = buildProjectSidebarModel(
      base({
        technical: {
          myRole: '3D generalist',
          collaborators: [{ name: 'Eleven', role: 'Character rig' }],
        },
      })
    );

    expect(model.details.find((d) => d.label === 'Character rig')?.value).toBe(
      'Eleven'
    );
    expect(model.collaborators).toEqual([]);
  });
});
