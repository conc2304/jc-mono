import { ProjectData } from '../../components';

export const andianGroupProject: ProjectData = {
  id: 'andian-group-real-estate-site',
  projectName: 'Andian Group',
  projectSubtitle:
    'A photography-led portfolio for luxury real estate in Miami',
  slug: 'andian-group',

  basics: {
    type: 'professional',
    category: 'web',
    subcategories: ['cms', 'animation', 'ui-ux', 'page-builder', 'seo'],
    description:
      'I built a website and a publishing tool that let Andian Group’s team add new properties while preserving the visual rhythm of the original design.',
    context: 'Andian Group',
  },

  technical: {
    technologies: [
      'Next.js',
      'TypeScript',
      'Sanity',
      'Framer Motion',
      'Tailwind CSS',
    ],
    timeline: {
      startDate: '2025-09',
      endDate: '2026-04',
      duration: '8 months',
    },
    myRole: 'Sole Developer',
    collaborators: [
      {
        name: 'Lucia Conchello',
        role: 'Design',
        url: undefined,
      },
    ],
  },

  caseStudy: {
    organizationLabel: 'Client',
    resourceLabels: {
      liveDemo: 'Website',
    },
  },

  media: {
    hero: {
      relativePath:
        'projects/andian-group/andian-group-hero-distinct-by-design.jpg',
      alt: 'Andian Group homepage hero with Distinct by Design headline over full-bleed waterfront villa photography and brand navigation',
      caption: 'Homepage hero — Distinct by Design',
      detailedCaption:
        'Full-bleed homepage hero featuring luxury waterfront property photography, the Distinct by Design brand message, Andian navigation, and CTA into the portfolio — the shared-element transition entry point into property browsing',
    },
    screenshots: [
      {
        relativePath:
          'projects/andian-group/andian-group-screenshot-portfolio-carousel.jpg',
        alt: 'Andian Group portfolio carousel page showing Our Portfolio title and a featured residential project card with Coming Soon at N Bay Rd',
        caption: 'Portfolio carousel — property browse UI',
        detailedCaption:
          'Dark-themed /portfolio carousel with editorial serif typography, property cards, and carousel navigation — the browse surface that morphs into a property detail hero via Framer Motion shared layout',
      },
      {
        relativePath:
          'projects/andian-group/andian-group-screenshot-property-north-bay-road.jpg',
        alt: 'North Bay Road residential property page with hero photography, project title, residential category, and image gallery preview',
        caption: 'Property detail — North Bay Road',
        detailedCaption:
          'Portfolio detail page for North Bay Road with full-bleed hero, project metadata from Sanity, and alternating image gallery rows that follow the firm’s editorial layout',
      },
    ],
    videos: [
      {
        relativePath: 'projects/andian-group/andian-group-demo_optimized.mp4',
        title: 'Andian Group site walkthrough',
        type: 'demo',
        caption:
          'Walkthrough — home to portfolio carousel to property detail hero transitions',
        detailedCaption:
          'Site walkthrough demonstrating homepage hero, portfolio carousel browsing, and Framer Motion shared-element transitions into property detail pages on the live Andian Group marketing site',
      },
    ],
  },

  links: {
    liveDemo: 'https://www.andiangroup.com/',
    repository: undefined,
    caseStudy: undefined,
  },

  content: {
    caseStudyOverview: [
      'Andian Group sells luxury real estate in Miami. Its portfolio pairs wide architectural shots with close-ups of design details, giving each property page the feel of a magazine spread. The team wanted to keep that presentation consistent as they added new listings.',
      'Lucia Conchello designed the site. As the sole developer, I built the frontend and the editing tools, deployed the site and walked the team through publishing.',
    ],
    caseStudySolution: [
      'The most demanding interaction was opening a property from the carousel. Browsing needed to feel immediate, but selecting a home had to carry the same photograph smoothly into the property page. I used Framer Motion to separate the browsing gestures from the page transition so the two animations wouldn’t compete.',
      'I also saw an opportunity to simplify the team’s work behind the scenes. The gallery design alternated one full-width photograph with a pair of half-width images. I built a custom editor in Sanity that guided the team through that sequence. Editors could concentrate on which photographs belonged together without having to recreate the layout row by row.',
    ],
    caseStudyImpact: [
      'Since launch, Andian Group’s team has independently published new property listings and added pages to the site. The custom gallery editor carries the original design into each new listing.',
    ],

    overview: [
      'Andian Group is a boutique construction and development firm known for ultra-luxury waterfront residences in Miami Beach and Sunset Islands. They needed a site that matched the quality of their builds and that their team could update without a developer.',
      'I turned the client’s design into a responsive multi-page site using Next.js, with Sanity as a headless CMS. Pages are built from reusable content blocks (text sections, team grids, press grids), so the client can create and rearrange pages themselves. Each project page follows the firm’s editorial layout: a full-bleed hero, image rows that alternate between paired and full-width shots, and a next-project link that keeps visitors moving through the portfolio.',
      'This was a fresh build outside Webflow and Webflow-like CMSes because custom page transition animations required a React stack. High-resolution property photography was central, so I built an image pipeline on Sanity’s image API with responsive sizing, modern formats, hotspot cropping, and lazy loading. Custom Framer Motion hero transitions move visitors seamlessly between main hero pages. Themes are driven from CMS color tokens via Tailwind. The site is mobile responsive, instrumented with Google Analytics, and I worked with the client through deployment and handoff — including custom Sanity Studio components and flows for their workflow.',
    ],

    process: [
      'Started from the Schema UI Next.js + Sanity starter, then replaced example content models with real-estate documents: portfolio projects, team members, services, press, a block-based page builder, plus singletons for settings, navigation, and related global content.',
      'Built a modular page-builder (text, galleries, team/services/press grids, heroes, split rows, contact) with GROQ fragments and TypeGen. Portfolio routes cover browse and property detail, with redirects from legacy paths where needed.',
      'Implemented Framer Motion shared-layout hero morphing so browsing the portfolio carousel and opening a property detail feel continuous rather than like a hard route change.',
      'CMS color variants map to CSS variables through a custom Studio color input so editors stay brand-safe without writing CSS. Studio UX includes orderable pages/portfolio, draft visibility, and Presentation/visual editing.',
      'SEO and sharing were set up from the start: CMS-managed meta titles, descriptions, and Open Graph images, plus canonical URLs, structured data, and environment-aware indexing via Next.js Metadata API. Analytics is GTM → GA4 and production-gated. Scope later expanded to CMS-driven team member profile pages from an extended team schema.',
    ],

    results: [
      'Shipped a live marketing site at andiangroup.com that the Andian Group team can update in Sanity Studio without developer involvement.',
      'Delivered block-based page building, custom shared-element page transitions, an optimized property image pipeline, technical SEO / Open Graph, and dynamic team profile pages.',
      'Completed client handoff covering Studio workflows, deployment configuration, and analytics enablement.',
    ],

    challenges: [
      'Webflow could not support the custom shared-element hero transitions the brand needed, so the stack had to move to React + Framer Motion with Sanity as CMS.',
      'Hero morphing versus instant carousel browsing on a shared layout required careful state handling so transitions and browse gestures did not fight each other.',
      'Editors needed brand-safe theming without raw CSS — solved with a constrained color-variant Studio input tied to design tokens.',
      'Studio had to match a real ops workflow: orderable portfolio/pages, draft visibility, singletons, and Presentation preview — not a generic blog schema.',
    ],

    learnings: [
      'Shared-layout animations need explicit state handling when the same visual is both a carousel and a route transition.',
      'CMS success for a non-technical team is mostly desk structure and constrained inputs, not more fields.',
      'Production gating and a clear analytics event contract matter as much as installing GTM.',
    ],
  },

  metadata: {
    featured: true,
    status: 'live',
    lastUpdated: '2026-04-01',
    tags: [
      'nextjs',
      'sanity',
      'framer-motion',
      'real-estate',
      'cms',
      'tailwind',
      'page-builder',
      'gtm',
      'seo',
      'miami',
      'professional',
    ],
    difficulty: 'advanced',
  },
};
