/**
 * Canonical URLs match ContactInfoWidget / ResumeData / seo.ts.
 * About is omitted — no registered route or desktop FS item exists.
 */

export const QUICK_ACCESS_HEADER_PREFIX = 'QUICK ACCESS //';
export const QUICK_ACCESS_DEFAULT_TRAILING = 'SELECT DESTINATION';

export type QuickAccessId =
  | 'projects'
  | 'resume'
  | 'github'
  | 'linkedin'
  | 'contact';

export type QuickAccessKind = 'internal' | 'external';

export type QuickAccessDestination = {
  id: QuickAccessId;
  label: string;
  statusMessage: string;
  kind: QuickAccessKind;
  route?: string;
  href?: string;
  openInNewTab?: boolean;
};

export function getQuickAccessDestinations(): QuickAccessDestination[] {
  return [
    {
      id: 'projects',
      label: 'Projects',
      statusMessage: 'MOUNT PROJECT DIRECTORY',
      kind: 'internal',
      route: '/home/projects',
    },
    {
      id: 'resume',
      label: 'Résumé',
      statusMessage: 'ACCESS PERSONNEL RECORDS',
      kind: 'internal',
      route: '/home/resume',
    },
    {
      id: 'github',
      label: 'GitHub',
      statusMessage: 'CONNECT TO SOURCE REPOSITORY',
      kind: 'external',
      href: 'https://github.com/conc2304',
      openInNewTab: true,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      statusMessage: 'ESTABLISH NETWORK CONNECTION',
      kind: 'external',
      href: 'https://www.linkedin.com/in/jose-conchello/',
      openInNewTab: true,
    },
    {
      id: 'contact',
      label: 'Contact',
      statusMessage: 'OPEN COMMUNICATION CHANNEL',
      kind: 'external',
      href: 'mailto:jose.conchello@gmail.com',
      openInNewTab: false,
    },
  ];
}
