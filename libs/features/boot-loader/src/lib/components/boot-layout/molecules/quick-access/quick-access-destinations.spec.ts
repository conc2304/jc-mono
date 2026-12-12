import {
  QUICK_ACCESS_DEFAULT_TRAILING,
  QUICK_ACCESS_HEADER_PREFIX,
  getQuickAccessDestinations,
  getQuickAccessRows,
} from './quick-access-destinations';

describe('getQuickAccessDestinations', () => {
  const destinations = getQuickAccessDestinations();

  it('returns the available destinations in order without About', () => {
    expect(destinations.map((d) => d.id)).toEqual([
      'projects',
      'resume',
      'linkedin',
      'github',
      'contact',
    ]);
  });

  it('resolves Projects to the FileManager projects route', () => {
    const projects = destinations.find((d) => d.id === 'projects');
    expect(projects).toMatchObject({
      kind: 'internal',
      label: 'Projects',
      route: '/home/projects',
      statusMessage: 'MOUNT PROJECT DIRECTORY',
    });
  });

  it('resolves Résumé to the in-app resume window route', () => {
    const resume = destinations.find((d) => d.id === 'resume');
    expect(resume).toMatchObject({
      kind: 'internal',
      route: '/home/resume',
      statusMessage: 'ACCESS PERSONNEL RECORDS',
    });
  });

  it('uses canonical GitHub, LinkedIn, and contact URLs from the portfolio sources', () => {
    const byId = Object.fromEntries(destinations.map((d) => [d.id, d]));
    expect(byId.github).toMatchObject({
      kind: 'external',
      href: 'https://github.com/conc2304',
    });
    expect(byId.linkedin).toMatchObject({
      kind: 'external',
      href: 'https://www.linkedin.com/in/jose-conchello/',
    });
    expect(byId.contact).toMatchObject({
      kind: 'external',
      href: 'mailto:jose.conchello@gmail.com',
    });
  });

  it('exposes the default header copy', () => {
    expect(QUICK_ACCESS_HEADER_PREFIX).toBe('QUICK ACCESS //');
    expect(QUICK_ACCESS_DEFAULT_TRAILING).toBe('SELECT DESTINATION');
  });

  it('groups Projects/Résumé on top and LinkedIn/GitHub/Contact below', () => {
    expect(getQuickAccessRows().map((row) => row.map((d) => d.id))).toEqual([
      ['projects', 'resume'],
      ['linkedin', 'github', 'contact'],
    ]);
  });
});
