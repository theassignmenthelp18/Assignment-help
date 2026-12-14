import { SERVICE_ROUTES, US_ROUTES } from './routes.generated.js';
import { TOOLS } from './tools.js';
import { CITATION_STYLES } from '../lib/citations.js';

// Registry of every route on the site (mirrors the original site's sitemap).

const toEntry = ([slug, title, kind, topic]) => ({ slug, title, kind, topic });
export const SERVICE_PAGES = SERVICE_ROUTES.map(toEntry);
export const US_PAGES = US_ROUTES.map(toEntry);

const BY_SLUG = new Map(SERVICE_PAGES.map((p) => [p.slug, p]));
const US_BY_SLUG = new Map(US_PAGES.map((p) => [p.slug, p]));

export const findServicePage = (slug, region) => (region === 'us' ? US_BY_SLUG : BY_SLUG).get(slug) || null;
export const servicePath = (entry, region) => (region === 'us' ? `/us/${entry.slug}` : `/${entry.slug}`);

export const KIND_INFO = {
  subject: { label: 'Assignment Subjects', noun: 'assignment', hub: '/assignment-subjects' },
  essay: { label: 'Essay Writing', noun: 'essay', hub: '/essay-writing-help-uk' },
  dissertation: { label: 'Dissertation Help', noun: 'dissertation', hub: '/dissertation-help' },
  'dissertation-topics': { label: 'Dissertation Topics', noun: 'dissertation', hub: '/dissertation-topics' },
  coursework: { label: 'Coursework Help', noun: 'coursework', hub: '/coursework-help' },
  homework: { label: 'Homework Help', noun: 'homework', hub: '/do-my-homework' },
  thesis: { label: 'Thesis Help', noun: 'thesis', hub: '/thesis-help' },
  'case-study': { label: 'Case Study Help', noun: 'case study', hub: '/case-study-help' },
  city: { label: 'Assignment Help by City', noun: 'assignment', hub: '/assignment-by-cities' },
  country: { label: 'Assignment Help by Country', noun: 'assignment', hub: '/assignment-by-countries' },
  service: { label: 'Services', noun: 'assignment', hub: '/services' },
  hub: { label: 'Browse', noun: 'assignment', hub: '/services' },
  policy: { label: 'Policies', noun: '', hub: '/sitemap' },
};

// Which calculator service each page type pre-selects.
export const SERVICE_FOR_KIND = {
  essay: 'Essay Writing',
  dissertation: 'Dissertation Help',
  'dissertation-topics': 'Dissertation Help',
  coursework: 'Coursework Help',
  homework: 'Homework Help',
  thesis: 'Thesis Writing',
  'case-study': 'Case Study',
};

// Each section of the Services menu has its own page design. Other page types (subjects,
// cities, countries) keep the standard service page layout.
export const DESIGN_FOR_KIND = {
  service: 'assignment',
  essay: 'essay',
  dissertation: 'dissertation',
  'dissertation-topics': 'dissertation',
  coursework: 'coursework',
  homework: 'homework',
  'case-study': 'case-study',
};
export const designFor = (entry, region) => (region === 'us' ? 'standard' : DESIGN_FOR_KIND[entry.kind] || 'standard');

export const pagesOfKind = (kind) => SERVICE_PAGES.filter((p) => p.kind === kind);

// Hub pages ("assignment-subjects", "law-subjects", ...) list other pages.
export function hubEntries(filter = 'all') {
  if (filter === 'all') return SERVICE_PAGES.filter((p) => !['hub', 'policy'].includes(p.kind));
  const [kind, keyword] = filter.split(':');
  return SERVICE_PAGES.filter((p) => p.kind === kind && (!keyword || p.slug.includes(keyword)));
}

export const EXTRA_POLICIES = [{ slug: 'ios-privacy-policy', title: 'iOS Privacy Policy', path: '/policies/ios-privacy-policy' }];

export const INFO_ROUTES = [
  { path: '/about-us', title: 'About Us' },
  { path: '/why-choose-us', title: 'Why Choose Us' },
  { path: '/guarantee', title: 'Our Guarantees' },
  { path: '/how-it-works', title: 'How It Works' },
  { path: '/vision-and-mission', title: 'Vision and Mission' },
  { path: '/faq', title: 'FAQ' },
  { path: '/download-app', title: 'Download Our App' },
];

// Every fixed (non-template) route, grouped for the sitemap and search.
export const STATIC_ROUTES = [
  { path: '/', title: 'Home', group: 'Main' },
  { path: '/order', title: 'Order Now', group: 'Main' },
  { path: '/pricing', title: 'Pricing', group: 'Main' },
  { path: '/offers', title: 'Offers', group: 'Main' },
  { path: '/reviews', title: 'Reviews', group: 'Main' },
  { path: '/contact-us', title: 'Contact Us', group: 'Main' },
  { path: '/search', title: 'Search', group: 'Main' },
  { path: '/writers', title: 'Hire Writers', group: 'Resources' },
  { path: '/free-samples', title: 'Free Samples', group: 'Resources' },
  { path: '/answers', title: 'Answers', group: 'Resources' },
  { path: '/blog', title: 'Blog', group: 'Resources' },
  ...INFO_ROUTES.map((r) => ({ ...r, group: 'Company' })),
  { path: '/tools', title: 'All Academic Tools', group: 'Tools' },
  ...TOOLS.map((t) => ({ path: `/${t.slug}`, title: t.title, group: 'Tools' })),
  { path: '/thesis-statement-result', title: 'Thesis Statement Result', group: 'Tools' },
  { path: '/referencing', title: 'Referencing Tool', group: 'Referencing' },
  { path: '/referencing-result', title: 'Referencing Result', group: 'Referencing' },
  ...CITATION_STYLES.map((s) => ({ path: `/${s.id}-referencing-generator`, title: `${s.name} Referencing Generator`, group: 'Referencing' })),
  ...CITATION_STYLES.map((s) => ({ path: `/${s.id}-referencing-guide`, title: `${s.name} Referencing Guide`, group: 'Referencing' })),
  { path: '/login', title: 'Login', group: 'Account' },
  { path: '/register', title: 'Register', group: 'Account' },
  { path: '/forgot-password', title: 'Forgot Password', group: 'Account' },
  { path: '/dashboard', title: 'My Dashboard', group: 'Account' },
  { path: '/dashboard/orders', title: 'My Orders', group: 'Account' },
  { path: '/dashboard/wallet', title: 'My Wallet', group: 'Account' },
  { path: '/dashboard/profile', title: 'My Profile', group: 'Account' },
];
