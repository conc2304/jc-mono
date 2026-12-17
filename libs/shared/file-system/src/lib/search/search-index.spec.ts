import {
  SEARCH_FIELD_WEIGHTS,
  createSearchIndex,
  normalizeSearchText,
  querySearchIndex,
  tokenizeSearchQuery,
  type FileSystemSearchDocument,
  type FileSystemSearchHit,
} from './search-index';

type TestItem = { id: string; name: string };

function doc(
  partial: Partial<FileSystemSearchDocument<TestItem>> &
    Pick<
      FileSystemSearchDocument<TestItem>,
      'targetKey' | 'title' | 'filename' | 'path'
    >
): FileSystemSearchDocument<TestItem> {
  const filename = partial.filename;
  return {
    runtimeId: partial.runtimeId ?? `runtime-${partial.targetKey}`,
    kind: partial.kind ?? 'file',
    extension: partial.extension ?? null,
    parentPath: partial.parentPath ?? '/',
    fields: partial.fields ?? {},
    sourceItem: partial.sourceItem ?? {
      id: partial.runtimeId ?? partial.targetKey,
      name: filename,
    },
    ...partial,
  };
}

describe('normalizeSearchText', () => {
  it('folds diacritics and splits camel case before lowercasing', () => {
    expect(normalizeSearchText('AndianGroup')).toBe('andian group');
    expect(normalizeSearchText('résumé')).toBe('resume');
  });

  it('preserves significant technical forms', () => {
    expect(normalizeSearchText('C#')).toBe('c#');
    expect(normalizeSearchText('C++')).toBe('c++');
    expect(normalizeSearchText('p5.js')).toBe('p5.js');
    expect(normalizeSearchText('Three.js')).toBe('three.js');
    expect(normalizeSearchText('D3.js')).toBe('d3.js');
    expect(normalizeSearchText('Next.js')).toBe('next.js');
    expect(normalizeSearchText('3D')).toBe('3d');
    expect(normalizeSearchText('UI/UX')).toBe('ui ux');
    expect(normalizeSearchText('AR VR')).toBe('ar vr');
  });
});

describe('tokenizeSearchQuery', () => {
  it('returns no tokens for empty, whitespace, or punctuation-only input', () => {
    expect(tokenizeSearchQuery('')).toEqual([]);
    expect(tokenizeSearchQuery('   \t  ')).toEqual([]);
    expect(tokenizeSearchQuery('!!! --- ???')).toEqual([]);
  });

  it('treats dotted tech variants as one term with alternatives', () => {
    const tokens = tokenizeSearchQuery('p5.js');
    expect(tokens).toHaveLength(1);
    expect(tokens[0].forms).toEqual(expect.arrayContaining(['p5.js', 'p5js']));
  });

  it('keeps C# as a single meaningful token', () => {
    const tokens = tokenizeSearchQuery('C#');
    expect(tokens).toHaveLength(1);
    expect(tokens[0].forms).toContain('c#');
  });
});

describe('createSearchIndex / querySearchIndex', () => {
  const catalog = [
    doc({
      targetKey: 'project:lightform',
      kind: 'project',
      title: 'Lightform OAK',
      filename: 'Lightform-Controller.proj',
      extension: 'proj',
      path: '/Projects/Lightform-Controller.proj',
      parentPath: '/Projects',
      editorialRank: 0,
      fields: {
        title: ['Lightform OAK'],
        filename: ['Lightform-Controller.proj', 'Lightform-Controller'],
        technology: ['TypeScript', 'p5.js'],
        keyword: ['projection mapping'],
        description: ['Set up a Lightform projector'],
      },
    }),
    doc({
      targetKey: 'project:andian',
      kind: 'project',
      title: 'Andian Group',
      filename: 'AndianGroup.proj',
      extension: 'proj',
      path: '/Projects/AndianGroup.proj',
      parentPath: '/Projects',
      editorialRank: 1,
      fields: {
        title: ['Andian Group'],
        filename: ['AndianGroup.proj'],
        technology: ['Next.js', 'TypeScript', 'Sanity'],
        keyword: ['React', 'real estate', 'CMS'],
        subtitle: [
          'A photography-led portfolio for luxury real estate in Miami',
        ],
        organization: ['Andian Group'],
      },
    }),
    doc({
      targetKey: 'project:simplisafe',
      kind: 'project',
      title: 'SimpliSafe — Project Jawa',
      filename: 'Simplisafe-Jawa.proj',
      extension: 'proj',
      path: '/Projects/Simplisafe-Jawa.proj',
      parentPath: '/Projects',
      editorialRank: 3,
      fields: {
        title: ['SimpliSafe — Project Jawa'],
        filename: ['Simplisafe-Jawa.proj'],
        subtitle: ['Redesigning warehouse order fulfillment'],
        organization: ['SimpliSafe'],
        category: ['enterprise software', 'warehouse systems'],
      },
    }),
    doc({
      targetKey: 'project:solar',
      kind: 'project',
      title: 'Solar Thermal System Simulator',
      filename: 'SolarThermalSim.proj',
      extension: 'proj',
      path: '/Projects/SolarThermalSim.proj',
      parentPath: '/Projects',
      editorialRank: 4,
      fields: {
        title: ['Solar Thermal System Simulator'],
        technology: ['React', 'TypeScript', 'Three.js', 'React Three Fiber'],
      },
    }),
    doc({
      targetKey: 'project:atomic',
      kind: 'project',
      title: '3D Atomic Visualizer',
      filename: 'Atomic-Visualizer.proj',
      extension: 'proj',
      path: '/Projects/Atomic-Visualizer.proj',
      parentPath: '/Projects',
      editorialRank: 10,
      fields: {
        title: ['3D Atomic Visualizer'],
        technology: ['React Three Fiber', 'TypeScript', 'Three.js'],
        subtitle: ['An interactive guide to the periodic table'],
      },
    }),
    doc({
      targetKey: 'project:terrainify',
      kind: 'project',
      title: 'Terrainify',
      filename: 'Terrainify.proj',
      extension: 'proj',
      path: '/Projects/Terrainify.proj',
      parentPath: '/Projects',
      editorialRank: 9,
      fields: {
        title: ['Terrainify'],
        category: ['procedural generation'],
        technology: ['Autodesk Maya'],
      },
    }),
    doc({
      targetKey: 'file:/Resume',
      kind: 'file',
      title: 'Resume',
      filename: 'Resume',
      extension: 'pdf',
      path: '/Resume',
      parentPath: '/',
      fields: {
        title: ['Resume'],
        filename: ['Resume'],
        extension: ['pdf'],
        resumeSkill: ['React', 'Unity', 'Three.js', 'C#'],
        resumeExperience: ['Lightform', 'SimpliSafe'],
      },
    }),
    doc({
      targetKey: 'file:/Sculpture',
      kind: 'file',
      title: 'Sculpture',
      filename: 'Sculpture',
      path: '/Sculpture',
      parentPath: '/',
      fields: {
        title: ['Sculpture'],
        highlights: ['Hoodie Scarves', 'Audio Reactive LEDs'],
        category: ['Colorado Alabaster'],
      },
    }),
    doc({
      targetKey: 'file:/VJ Sets',
      kind: 'file',
      title: 'VJ Sets',
      filename: 'VJ Sets',
      path: '/VJ Sets',
      parentPath: '/',
      fields: {
        title: ['VJ Sets'],
        caption: ['Live VJ Set at Burning Man for Robot Heart Art Car'],
      },
    }),
    doc({
      targetKey: 'folder:/Projects',
      kind: 'folder',
      title: 'Projects',
      filename: 'Projects',
      path: '/Projects',
      parentPath: '/',
      fields: { title: ['Projects'], filename: ['Projects'] },
    }),
    doc({
      targetKey: 'file:/Projects2/readme',
      kind: 'file',
      title: 'Sibling Readme',
      filename: 'README.txt',
      path: '/Projects2/README.txt',
      parentPath: '/Projects2',
      fields: { title: ['Sibling Readme'], filename: ['README.txt'] },
    }),
    doc({
      targetKey: 'file:/Misc/Connect Four',
      kind: 'file',
      title: 'Connect Four',
      filename: 'Connect Four',
      path: '/Misc/Connect Four',
      parentPath: '/Misc',
      fields: { title: ['Connect Four'], filename: ['Connect Four'] },
    }),
    doc({
      targetKey: 'file:/Alpha/README.txt',
      kind: 'file',
      title: 'Alpha Notes',
      filename: 'README.txt',
      path: '/Alpha/README.txt',
      parentPath: '/Alpha',
      fields: { title: ['Alpha Notes'], filename: ['README.txt'] },
    }),
    doc({
      targetKey: 'file:/Beta/README.txt',
      kind: 'file',
      title: 'Beta Notes',
      filename: 'README.txt',
      path: '/Beta/README.txt',
      parentPath: '/Beta',
      fields: { title: ['Beta Notes'], filename: ['README.txt'] },
    }),
  ];

  const index = createSearchIndex(catalog);

  it('returns no hits for empty, whitespace, punctuation, or nonsense queries', () => {
    expect(querySearchIndex(index, '')).toEqual([]);
    expect(querySearchIndex(index, '   ')).toEqual([]);
    expect(querySearchIndex(index, '!!!')).toEqual([]);
    expect(querySearchIndex(index, 'qwertyzxcvbnm')).toEqual([]);
  });

  it('ranks an exact filename first and exposes a structured match reason', () => {
    const hits = querySearchIndex(index, 'Lightform-Controller.proj');
    expect(hits[0]?.targetKey).toBe('project:lightform');
    expect(hits[0]?.match.reason).toMatch(/Filename · /);
    expect(hits[0]?.sourceItem.name).toBe('Lightform-Controller.proj');
    expect(JSON.stringify(hits[0])).not.toContain('"fields"');
  });

  it('lets an alternate title reach the same target', () => {
    expect(querySearchIndex(index, 'OAK')[0]?.targetKey).toBe(
      'project:lightform'
    );
  });

  it('recovers bounded typos on primary identity terms', () => {
    expect(querySearchIndex(index, 'lightfrom')[0]?.targetKey).toBe(
      'project:lightform'
    );
    expect(querySearchIndex(index, 'simplisfe')[0]?.targetKey).toBe(
      'project:simplisafe'
    );
  });

  it('does not expand short tokens or extensions with fuzzy matching', () => {
    expect(querySearchIndex(index, 'oa')).toEqual(
      querySearchIndex(index, 'oa').filter(
        (hit: FileSystemSearchHit<TestItem>) => hit.match.matchKind !== 'fuzzy'
      )
    );
    expect(
      querySearchIndex(index, '.prok').some(
        (hit: FileSystemSearchHit<TestItem>) => hit.extension === 'proj'
      )
    ).toBe(false);
  });

  it('folds resume accents to the same target', () => {
    expect(querySearchIndex(index, 'résumé')[0]?.targetKey).toBe(
      'file:/Resume'
    );
    expect(querySearchIndex(index, 'resume')[0]?.targetKey).toBe(
      'file:/Resume'
    );
  });

  it('treats extension-only queries as file-type matches', () => {
    const projHits = querySearchIndex(index, '.proj');
    expect(
      projHits.every(
        (hit: FileSystemSearchHit<TestItem>) => hit.extension === 'proj'
      )
    ).toBe(true);
    expect(
      projHits.map((hit: FileSystemSearchHit<TestItem>) => hit.targetKey)
    ).toEqual([
      'project:lightform',
      'project:andian',
      'project:simplisafe',
      'project:solar',
      'project:terrainify',
      'project:atomic',
    ]);

    const pdfHits = querySearchIndex(index, '.pdf');
    expect(
      pdfHits.map((hit: FileSystemSearchHit<TestItem>) => hit.targetKey)
    ).toEqual(['file:/Resume']);
  });

  it('finds Andian through editorial React without treating it as displayed technology', () => {
    const hits = querySearchIndex(index, 'React');
    expect(
      hits.some(
        (hit: FileSystemSearchHit<TestItem>) =>
          hit.targetKey === 'project:andian'
      )
    ).toBe(true);
    const andian = hits.find(
      (hit: FileSystemSearchHit<TestItem>) => hit.targetKey === 'project:andian'
    );
    expect(andian?.match.field).toBe('keyword');
    expect(andian?.match.reason).toBe('Keyword · React');
    const solar = hits.find(
      (hit: FileSystemSearchHit<TestItem>) => hit.targetKey === 'project:solar'
    );
    expect(solar?.match.field).toBe('technology');
    expect(
      hits.findIndex(
        (hit: FileSystemSearchHit<TestItem>) =>
          hit.targetKey === 'project:solar'
      )
    ).toBeLessThan(
      hits.findIndex(
        (hit: FileSystemSearchHit<TestItem>) =>
          hit.targetKey === 'project:andian'
      )
    );
    const resumeIndex = hits.findIndex(
      (hit: FileSystemSearchHit<TestItem>) => hit.targetKey === 'file:/Resume'
    );
    const solarIndex = hits.findIndex(
      (hit: FileSystemSearchHit<TestItem>) => hit.targetKey === 'project:solar'
    );
    expect(resumeIndex).toBeGreaterThan(solarIndex);
  });

  it('does not match React from a prose-only reactive token', () => {
    const hits = querySearchIndex(index, 'React');
    expect(
      hits.some(
        (hit: FileSystemSearchHit<TestItem>) =>
          hit.targetKey === 'file:/Sculpture'
      )
    ).toBe(false);
  });

  it('requires every term for two- and three-term queries', () => {
    const r3f = querySearchIndex(index, 'React Three Fiber');
    expect(
      r3f.some(
        (hit: FileSystemSearchHit<TestItem>) => hit.targetKey === 'file:/Resume'
      )
    ).toBe(false);
    expect(
      r3f.map((hit: FileSystemSearchHit<TestItem>) => hit.targetKey)
    ).toEqual(expect.arrayContaining(['project:atomic', 'project:solar']));

    const robot = querySearchIndex(index, 'Robot Heart tracklist');
    expect(
      robot.some(
        (hit: FileSystemSearchHit<TestItem>) =>
          hit.targetKey === 'file:/VJ Sets'
      )
    ).toBe(false);
  });

  it('preserves dotted technology punctuation', () => {
    expect(
      querySearchIndex(index, 'three.js').some(
        (hit: FileSystemSearchHit<TestItem>) =>
          hit.targetKey === 'project:solar'
      )
    ).toBe(true);
    expect(
      querySearchIndex(index, 'p5.js').some(
        (hit: FileSystemSearchHit<TestItem>) =>
          hit.targetKey === 'project:lightform'
      )
    ).toBe(true);
    expect(
      querySearchIndex(index, 'C#').some(
        (hit: FileSystemSearchHit<TestItem>) => hit.targetKey === 'file:/Resume'
      )
    ).toBe(true);
  });

  it('defaults to all visible files and applies recursive folder scope before limiting', () => {
    const globalHits = querySearchIndex(index, 'Connect Four');
    expect(globalHits[0]?.targetKey).toBe('file:/Misc/Connect Four');

    const scoped = querySearchIndex(index, 'Connect Four', {
      scope: { folderPath: '/Projects' },
    });
    expect(scoped).toEqual([]);

    const projects = querySearchIndex(index, 'Lightform', {
      scope: { folderPath: '/Projects' },
      limit: 1,
    });
    expect(projects).toHaveLength(1);
    expect(projects[0]?.path.startsWith('/Projects/')).toBe(true);

    const sibling = querySearchIndex(index, 'README', {
      scope: { folderPath: '/Projects' },
    });
    expect(
      sibling.some((hit: FileSystemSearchHit<TestItem>) =>
        hit.path.startsWith('/Projects2/')
      )
    ).toBe(false);
  });

  it('excludes the scoped folder itself from descendant matches', () => {
    const hits = querySearchIndex(index, 'Projects', {
      scope: { folderPath: '/Projects' },
    });
    expect(
      hits.some(
        (hit: FileSystemSearchHit<TestItem>) =>
          hit.targetKey === 'folder:/Projects'
      )
    ).toBe(false);
  });

  it('keeps same-name files in different directories distinct', () => {
    const hits = querySearchIndex(index, 'README.txt');
    const keys = hits.map(
      (hit: FileSystemSearchHit<TestItem>) => hit.targetKey
    );
    expect(keys).toEqual(
      expect.arrayContaining([
        'file:/Alpha/README.txt',
        'file:/Beta/README.txt',
        'file:/Projects2/readme',
      ])
    );
  });

  it('uses editorial rank only for equally relevant project hits', () => {
    const hits = querySearchIndex(index, '.proj');
    expect(hits[0]?.targetKey).toBe('project:lightform');
    expect(hits[1]?.targetKey).toBe('project:andian');
  });

  it('lets a stronger standard-project match outrank a weaker flagship match', () => {
    const hits = querySearchIndex(index, 'procedural generation');
    expect(hits[0]?.targetKey).toBe('project:terrainify');
  });

  it('does not let repeated keywords swamp a strong title', () => {
    const stuffed = createSearchIndex([
      doc({
        targetKey: 'project:shader-lab',
        kind: 'project',
        title: 'Shader Lab',
        filename: 'Shader-Lab.proj',
        path: '/Projects/Shader-Lab.proj',
        fields: { title: ['Shader Lab'], technology: ['GLSL'] },
      }),
      doc({
        targetKey: 'project:generic-site',
        kind: 'project',
        title: 'Generic Site',
        filename: 'Generic-Site.proj',
        path: '/Projects/Generic-Site.proj',
        fields: {
          title: ['Generic Site'],
          description: Array.from({ length: 12 }, () => 'shader shader shader'),
        },
      }),
    ]);
    expect(querySearchIndex(stuffed, 'shader')[0]?.targetKey).toBe(
      'project:shader-lab'
    );
  });

  it('returns stable ordering for frozen and shuffled inputs', () => {
    const shuffled = [...catalog].reverse();
    Object.freeze(shuffled);
    const shuffledIndex = createSearchIndex(shuffled);
    const queries = ['React', '.proj', 'README.txt', 'Unity', '3D'];
    for (const query of queries) {
      expect(
        querySearchIndex(shuffledIndex, query).map(
          (hit: FileSystemSearchHit<TestItem>) => hit.targetKey
        )
      ).toEqual(
        querySearchIndex(index, query).map(
          (hit: FileSystemSearchHit<TestItem>) => hit.targetKey
        )
      );
    }
  });

  it('breaks mixed project and file ties deterministically without favorites', () => {
    const mixed = createSearchIndex([
      doc({
        targetKey: 'file:/Resume',
        kind: 'file',
        title: 'Resume',
        filename: 'Resume',
        path: '/Resume',
        fields: { title: ['Shared Term'] },
      }),
      doc({
        targetKey: 'project:b',
        kind: 'project',
        title: 'Bravo',
        filename: 'Bravo.proj',
        path: '/Projects/Bravo.proj',
        editorialRank: 1,
        fields: { title: ['Shared Term'] },
      }),
      doc({
        targetKey: 'project:a',
        kind: 'project',
        title: 'Alpha',
        filename: 'Alpha.proj',
        path: '/Projects/Alpha.proj',
        editorialRank: 0,
        fields: { title: ['Shared Term'] },
      }),
    ]);
    const keys = querySearchIndex(mixed, 'Shared Term').map(
      (hit: FileSystemSearchHit<TestItem>) => hit.targetKey
    );
    expect(keys).toEqual(['project:a', 'project:b', 'file:/Resume']);
  });

  it('does not stringify or inspect the source item during indexing', () => {
    const trap = {
      id: 'trap',
      name: 'Trap',
      toJSON() {
        throw new Error('source item was stringified');
      },
    };
    Object.defineProperty(trap, 'secret', {
      enumerable: true,
      get() {
        throw new Error('source item was inspected');
      },
    });
    const trapped = createSearchIndex([
      doc({
        targetKey: 'file:/Trap',
        title: 'Trap File',
        filename: 'Trap File',
        path: '/Trap',
        fields: { title: ['Trap File'] },
        sourceItem: trap as TestItem,
      }),
    ]);
    expect(querySearchIndex(trapped, 'Trap File')[0]?.sourceItem).toBe(trap);
  });

  it('exposes centralized field weights with technology above skills', () => {
    expect(SEARCH_FIELD_WEIGHTS.technology).toBeGreaterThan(
      SEARCH_FIELD_WEIGHTS.resumeSkill
    );
    expect(SEARCH_FIELD_WEIGHTS.technology).toBeGreaterThan(
      SEARCH_FIELD_WEIGHTS.keyword
    );
    expect(SEARCH_FIELD_WEIGHTS.title).toBeGreaterThan(
      SEARCH_FIELD_WEIGHTS.description
    );
  });

  it('returns finite scores and original display casing', () => {
    const hit = querySearchIndex(index, 'unity')[0];
    expect(hit).toBeDefined();
    expect(Number.isFinite(hit?.score)).toBe(true);
    expect(hit?.match.value).toBe('Unity');
  });
});
