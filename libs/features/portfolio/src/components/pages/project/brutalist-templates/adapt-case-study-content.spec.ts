import {
  adaptCaseStudyContent,
  type CaseStudyAdaptInput,
} from './adapt-case-study-content';

const baseInput = (
  overrides: Partial<CaseStudyAdaptInput> = {}
): CaseStudyAdaptInput => ({
  heroDescription: 'A short hero one-liner about the product for recruiters.',
  context: 'Client engagement for Acme — sole developer through handoff',
  myRole: 'Lead developer',
  content: {
    overview: [
      'Acme needed a marketing site their team could update without developers.',
      'I built a Next.js + Sanity site with a block page builder and handoff.',
    ],
    process: [
      'Started from a starter, then replaced models with real-estate documents.',
      'Implemented shared-layout hero transitions with Framer Motion.',
    ],
    challenges: [
      'Webflow could not support the custom transitions the brand needed.',
    ],
    results: [
      'Shipped a live marketing site the client updates in Studio without developers.',
    ],
    learnings: [
      'CMS success for a non-technical team is mostly desk structure and constrained inputs.',
    ],
  },
  ...overrides,
});

describe('adaptCaseStudyContent', () => {
  it('maps complete legacy data to Overview, Solution, and Impact with numbered titles', () => {
    const result = adaptCaseStudyContent(baseInput());

    expect(result.sections.map((s) => s.id)).toEqual([
      'overview',
      'solution',
      'impact',
    ]);
    expect(result.sections.map((s) => s.displayIndex)).toEqual([1, 2, 3]);
    expect(result.sections.map((s) => s.title)).toEqual([
      'Overview',
      'Solution',
      'Impact',
    ]);

    const overview = result.sections[0].markdown;
    expect(overview).toContain('Client engagement for Acme');
    expect(overview).toContain('Acme needed a marketing site');
    expect(overview).toContain('Lead developer');

    const solution = result.sections[1].markdown;
    expect(solution).toContain('Started from a starter');
    expect(solution).toContain('Webflow could not support');
    expect(solution).toContain('CMS success for a non-technical team');

    const impact = result.sections[2].markdown;
    expect(impact).toContain('Shipped a live marketing site');
    expect(impact).not.toContain('CMS success for a non-technical team');
  });

  it('omits Impact when results are missing and renumbers visible sections', () => {
    const result = adaptCaseStudyContent(
      baseInput({
        content: {
          overview: ['Built a tool for designers.'],
          process: ['Used Three.js for the viewport.'],
          challenges: undefined,
          results: undefined,
          learnings: ['Keep shaders simple at first.'],
        },
      })
    );

    expect(result.sections.map((s) => s.id)).toEqual(['overview', 'solution']);
    expect(result.sections.map((s) => s.displayIndex)).toEqual([1, 2]);
    expect(result.sections.find((s) => s.id === 'impact')).toBeUndefined();
  });

  it('never uses learnings as an Impact substitute when results are absent', () => {
    const result = adaptCaseStudyContent(
      baseInput({
        content: {
          overview: ['A creative experiment.'],
          process: ['Sketched interactions in p5.'],
          results: undefined,
          learnings: ['I grew as an artist.'],
        },
      })
    );

    expect(result.sections.find((s) => s.id === 'impact')).toBeUndefined();
    expect(
      result.sections.find((s) => s.id === 'solution')?.markdown
    ).toContain('I grew as an artist.');
  });

  it('skips whitespace-only and empty fields', () => {
    const result = adaptCaseStudyContent(
      baseInput({
        context: '   ',
        myRole: undefined,
        heroDescription: '',
        content: {
          overview: ['  ', 'Real overview paragraph.'],
          process: [],
          challenges: ['\n\t'],
          results: '   ',
          learnings: undefined,
        },
      })
    );

    expect(result.sections.map((s) => s.id)).toEqual(['overview']);
    expect(result.sections[0].markdown).toBe('Real overview paragraph.');
    expect(result.sections[0].displayIndex).toBe(1);
  });

  it('preserves embedded markdown without rewriting body text', () => {
    const process = [
      '**Haunted Room**: Built from primitives.\n\n- camera path\n- lighting pass',
      '```js\nconst x = 1;\n```',
    ];
    const result = adaptCaseStudyContent(
      baseInput({
        content: {
          overview: ['Coursework overview.'],
          process,
          results: ['Shown in class critique.'],
        },
      })
    );

    const solution = result.sections.find((s) => s.id === 'solution')!;
    expect(solution.markdown).toContain(
      '**Haunted Room**: Built from primitives.'
    );
    expect(solution.markdown).toContain('```js\nconst x = 1;\n```');
    expect(solution.markdown).toContain('- camera path');
  });

  it('avoids repeating the hero one-liner inside Overview', () => {
    const hero =
      'A custom marketing site for Andian Group with Next.js and Sanity.';
    const result = adaptCaseStudyContent(
      baseInput({
        heroDescription: hero,
        context: undefined,
        myRole: undefined,
        content: {
          overview: [
            hero,
            'They needed a site their team could update without a developer.',
          ],
          process: ['Built the CMS models.'],
        },
      })
    );

    const overview = result.sections.find((s) => s.id === 'overview')!;
    expect(overview.markdown).toBe(
      'They needed a site their team could update without a developer.'
    );
    expect(overview.markdown).not.toContain(
      'A custom marketing site for Andian'
    );
  });

  it('uses authored section titles when provided without inferring from project type', () => {
    const result = adaptCaseStudyContent(
      baseInput({
        sectionTitles: {
          overview: 'Concept',
          solution: 'Execution',
          impact: 'Experience',
        },
      })
    );

    expect(result.sections.map((s) => s.title)).toEqual([
      'Concept',
      'Execution',
      'Experience',
    ]);
    expect(result.sections.map((s) => s.id)).toEqual([
      'overview',
      'solution',
      'impact',
    ]);
  });

  it('prefers rewritten case-study fields over legacy content when both exist', () => {
    const result = adaptCaseStudyContent(
      baseInput({
        content: {
          overview: ['Legacy overview that should not appear.'],
          process: ['Legacy process that should not appear.'],
          challenges: ['Legacy challenge.'],
          results: ['Legacy results.'],
          learnings: ['Legacy learning.'],
          caseStudyOverview: ['Rewritten overview only.'],
          caseStudySolution: ['Rewritten solution only.'],
          caseStudyImpact: ['Rewritten impact only.'],
        },
      })
    );

    expect(result.sections[0].markdown).toBe('Rewritten overview only.');
    expect(result.sections[0].markdown).not.toContain('Legacy overview');
    expect(result.sections[1].markdown).toBe('Rewritten solution only.');
    expect(result.sections[1].markdown).not.toContain('Legacy process');
    expect(result.sections[1].markdown).not.toContain('Legacy learning');
    expect(result.sections[2].markdown).toBe('Rewritten impact only.');
  });

  it('omits Impact when rewritten Overview/Solution exist without caseStudyImpact even if legacy results remain', () => {
    const result = adaptCaseStudyContent(
      baseInput({
        content: {
          overview: ['Legacy overview.'],
          process: ['Legacy process.'],
          results: ['Legacy results that must not become Impact.'],
          caseStudyOverview: ['Rewritten overview.'],
          caseStudySolution: ['Rewritten solution.'],
        },
      })
    );

    expect(result.sections.map((s) => s.id)).toEqual(['overview', 'solution']);
    expect(result.sections.find((s) => s.id === 'impact')).toBeUndefined();
  });

  it('flags repetitive learnings that already appear in process', () => {
    const shared =
      'Shared-layout animations need explicit state handling on the carousel.';
    const result = adaptCaseStudyContent(
      baseInput({
        content: {
          overview: ['Site rewrite.'],
          process: [shared],
          results: ['Shipped.'],
          learnings: [shared, 'Unique closing note about Studio UX.'],
        },
      })
    );

    const solution = result.sections.find((s) => s.id === 'solution')!;
    expect(solution.markdown.match(/Shared-layout animations/g)?.length).toBe(
      1
    );
    expect(solution.markdown).toContain('Unique closing note about Studio UX.');
    expect(result.editorialFlags.some((f) => /repetitive/i.test(f))).toBe(true);
  });

  it('flags reflection-only learnings for editorial review', () => {
    const result = adaptCaseStudyContent(
      baseInput({
        content: {
          overview: ['Built a visualizer.'],
          process: ['Used WebGL.'],
          results: ['Exhibited at the show.'],
          learnings: ['Looking back, I am proud of how far I have come.'],
        },
      })
    );

    expect(result.editorialFlags.some((f) => /reflection/i.test(f))).toBe(true);
  });
});
