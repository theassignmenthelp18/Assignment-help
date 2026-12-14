// Reference formatter for the referencing generators and guides.
// Builds a reference-list entry + in-text citation for 7 styles and 3 source types.

export const CITATION_STYLES = [
  { id: 'apa', name: 'APA', full: 'APA 7th edition', system: 'author-date' },
  { id: 'mla', name: 'MLA', full: 'MLA 9th edition', system: 'author-page' },
  { id: 'harvard', name: 'Harvard', full: 'Harvard (Cite Them Right)', system: 'author-date' },
  { id: 'chicago', name: 'Chicago', full: 'Chicago 17th (notes & bibliography)', system: 'notes' },
  { id: 'oxford', name: 'Oxford', full: 'Oxford (footnote style)', system: 'notes' },
  { id: 'vancouver', name: 'Vancouver', full: 'Vancouver', system: 'numeric' },
  { id: 'ama', name: 'AMA', full: 'AMA 11th edition', system: 'numeric' },
];

// sessionStorage key for references generated during the visit (/referencing-result).
export const REF_LIST_KEY = 'referencing-list';

export const SOURCE_TYPES = [
  { id: 'book', label: 'Book' },
  { id: 'journal', label: 'Journal article' },
  { id: 'website', label: 'Website' },
];

export const SOURCE_FIELDS = {
  book: ['authors', 'year', 'title', 'edition', 'place', 'publisher', 'doi', 'url'],
  journal: ['authors', 'year', 'title', 'journal', 'volume', 'issue', 'pages', 'doi', 'url'],
  website: ['authors', 'published', 'title', 'siteName', 'url', 'accessed'],
};

export const FIELD_LABELS = {
  authors: 'Authors (one per line, as "Last, First")',
  year: 'Year',
  title: 'Title',
  edition: 'Edition number',
  place: 'Place of publication',
  publisher: 'Publisher',
  journal: 'Journal name',
  volume: 'Volume',
  issue: 'Issue',
  pages: 'Pages (e.g. 45-67)',
  doi: 'DOI (e.g. 10.1000/xyz123)',
  url: 'URL',
  siteName: 'Website name',
  published: 'Date published',
  accessed: 'Date accessed',
};

export const SAMPLE_SOURCES = {
  book: {
    authors: 'Bryman, Alan\nBell, Emma',
    year: '2022',
    title: 'Business Research Methods',
    edition: '6',
    place: 'Oxford',
    publisher: 'Oxford University Press',
  },
  journal: {
    authors: 'Kotler, Philip\nLevy, Sidney J.',
    year: '1969',
    title: 'Broadening the concept of marketing',
    journal: 'Journal of Marketing',
    volume: '33',
    issue: '1',
    pages: '10-15',
    doi: '10.1177/002224296903300103',
  },
  website: {
    authors: 'World Health Organization',
    published: '2023-07-12',
    title: 'Mental health at work',
    siteName: 'World Health Organization',
    url: 'https://www.who.int/news-room/fact-sheets/detail/mental-health-at-work',
    accessed: '2024-03-05',
  },
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MLA_MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
const SHORT_MONTHS = MONTHS.map((m) => m.slice(0, 3));

const I0 = '\u0001'; // italic start marker
const I1 = '\u0002'; // italic end marker
const it = (text) => (text ? `${I0}${text}${I1}` : '');

function parseDate(value) {
  if (!value) return null;
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { y: Number(m[1]), m: Number(m[2]) - 1, d: Number(m[3]) };
}

const ordinal = (n) => {
  const v = Number(n);
  if (!v) return '';
  const s = ['th', 'st', 'nd', 'rd'];
  const r = v % 100;
  return `${v}${s[(r - 20) % 10] || s[r] || s[0]}`;
};

export function parseAuthors(text = '') {
  return String(text)
    .split(/\n|;/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.includes(',')) {
        const [last, ...rest] = line.split(',');
        return { last: last.trim(), first: rest.join(',').trim() };
      }
      return { last: line, first: '', org: true };
    });
}

const initials = (first = '', dots = true, spaced = true) =>
  first
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + (dots ? '.' : ''))
    .join(dots && spaced ? ' ' : '');

const natural = (a) => (a.org ? a.last : `${a.first} ${a.last}`.trim());
const inverted = (a) => (a.org || !a.first ? a.last : `${a.last}, ${a.first}`);

function joinList(items, { sep = ', ', last = ', and ', two = ' and ' } = {}) {
  if (items.length <= 1) return items.join('');
  if (items.length === 2) return items.join(two);
  return items.slice(0, -1).join(sep) + last + items[items.length - 1];
}

function authorString(style, authors) {
  if (!authors.length) return '';
  switch (style) {
    case 'apa': {
      const names = authors.map((a) => (a.org ? a.last : `${a.last}, ${initials(a.first)}`));
      if (names.length > 20) return `${names.slice(0, 19).join(', ')}, . . . ${names[names.length - 1]}`;
      return joinList(names, { sep: ', ', last: ', & ', two: ', & ' });
    }
    case 'mla':
      if (authors.length === 1) return inverted(authors[0]);
      if (authors.length === 2) return `${inverted(authors[0])}, and ${natural(authors[1])}`;
      return `${inverted(authors[0])}, et al`;
    case 'harvard': {
      const names = authors.map((a) => (a.org ? a.last : `${a.last}, ${initials(a.first, true, false)}`));
      if (names.length >= 4) return `${names[0]} et al.`;
      return joinList(names, { sep: ', ', last: ' and ', two: ' and ' });
    }
    case 'chicago': {
      const names = authors.map((a, i) => (i === 0 ? inverted(a) : natural(a)));
      if (names.length > 10) return `${names.slice(0, 7).join(', ')}, et al`;
      return joinList(names, { sep: ', ', last: ', and ', two: ', and ' });
    }
    case 'oxford': {
      const names = authors.map((a, i) => (i === 0 ? inverted(a) : natural(a)));
      if (names.length > 3) return `${names[0]}, et al.`;
      return joinList(names, { sep: ', ', last: ', and ', two: ' and ' });
    }
    case 'vancouver': {
      const names = authors.map((a) => (a.org ? a.last : `${a.last} ${initials(a.first, false)}`));
      return names.length > 6 ? `${names.slice(0, 6).join(', ')}, et al` : names.join(', ');
    }
    case 'ama': {
      const names = authors.map((a) => (a.org ? a.last : `${a.last} ${initials(a.first, false)}`));
      return names.length > 6 ? `${names.slice(0, 3).join(', ')}, et al` : names.join(', ');
    }
    default:
      return authors.map(natural).join(', ');
  }
}

const doiUrl = (doi) => (doi ? `https://doi.org/${String(doi).replace(/^https?:\/\/(dx\.)?doi\.org\//, '')}` : '');

function buildEntry(style, type, f, authors) {
  const A = authorString(style, authors);
  const year = f.year || (parseDate(f.published)?.y ?? '') || 'n.d.';
  const pub = parseDate(f.published);
  const acc = parseDate(f.accessed);
  const ed = Number(f.edition) > 1 ? f.edition : '';
  const link = doiUrl(f.doi) || f.url || '';
  const title = (f.title || 'Untitled').replace(/[.\s]+$/, '');

  switch (style) {
    case 'apa': {
      const who = A || f.siteName || '';
      if (type === 'book') return `${A} (${year}). ${it(title)}${ed ? ` (${ordinal(ed)} ed.)` : ''}. ${f.publisher || ''}. ${link}`;
      if (type === 'journal')
        return `${A} (${year}). ${title}. ${it(f.journal)}, ${it(f.volume)}${f.issue ? `(${f.issue})` : ''}${f.pages ? `, ${f.pages.replace('-', '–')}` : ''}. ${link}`;
      const date = pub ? `${pub.y}, ${MONTHS[pub.m]} ${pub.d}` : year;
      return `${who} (${date}). ${it(title)}. ${f.siteName && f.siteName !== who ? `${f.siteName}. ` : ''}${f.url || ''}`;
    }
    case 'mla': {
      if (type === 'book') return `${A}. ${it(title)}. ${ed ? `${ordinal(ed)} ed., ` : ''}${f.publisher || ''}, ${year}.`;
      if (type === 'journal')
        return `${A}. "${title}." ${it(f.journal)}, ${f.volume ? `vol. ${f.volume}, ` : ''}${f.issue ? `no. ${f.issue}, ` : ''}${year}${f.pages ? `, pp. ${f.pages.replace('-', '–')}` : ''}. ${link}`;
      const date = pub ? `${pub.d} ${MLA_MONTHS[pub.m]} ${pub.y}` : '';
      return `${A ? `${A}. ` : ''}"${title}." ${it(f.siteName)}${date ? `, ${date}` : ''}, ${(f.url || '').replace(/^https?:\/\//, '')}.`;
    }
    case 'harvard': {
      const who = A || f.siteName || '';
      if (type === 'book') return `${A} (${year}) ${it(title)}. ${ed ? `${ordinal(ed)} edn. ` : ''}${f.place ? `${f.place}: ` : ''}${f.publisher || ''}.`;
      if (type === 'journal')
        return `${A} (${year}) '${title}', ${it(f.journal)}, ${f.volume || ''}${f.issue ? `(${f.issue})` : ''}${f.pages ? `, pp. ${f.pages.replace('-', '–')}` : ''}.${f.doi ? ` Available at: ${doiUrl(f.doi)}.` : ''}`;
      const accessed = acc ? ` (Accessed: ${acc.d} ${MONTHS[acc.m]} ${acc.y})` : '';
      return `${who} (${year}) ${it(title)}. Available at: ${f.url || ''}${accessed}.`;
    }
    case 'chicago': {
      if (type === 'book') return `${A}. ${it(title)}. ${ed ? `${ordinal(ed)} ed. ` : ''}${f.place ? `${f.place}: ` : ''}${f.publisher || ''}, ${year}.`;
      if (type === 'journal')
        return `${A}. "${title}." ${it(f.journal)} ${f.volume || ''}${f.issue ? `, no. ${f.issue}` : ''} (${year})${f.pages ? `: ${f.pages.replace('-', '–')}` : ''}. ${link}`;
      const date = pub ? `${MONTHS[pub.m]} ${pub.d}, ${pub.y}` : '';
      return `${A ? `${A}. ` : ''}"${title}." ${f.siteName || ''}. ${date ? `${date}. ` : ''}${f.url || ''}.`;
    }
    case 'oxford': {
      if (type === 'book') return `${A}, ${it(title)} (${ed ? `${ordinal(ed)} edn, ` : ''}${f.place ? `${f.place}: ` : ''}${f.publisher || ''}, ${year}).`;
      if (type === 'journal')
        return `${A}, '${title}', ${it(f.journal)}, ${f.volume || ''}${f.issue ? `/${f.issue}` : ''} (${year})${f.pages ? `, ${f.pages.replace('-', '–')}` : ''}.`;
      const accessed = acc ? `, accessed ${acc.d} ${MONTHS[acc.m]} ${acc.y}` : '';
      return `${A ? `${A}, ` : ''}'${title}', ${it(f.siteName)}, ${year}, <${f.url || ''}>${accessed}.`;
    }
    case 'vancouver': {
      if (type === 'book') return `${A}. ${title}. ${ed ? `${ordinal(ed)} ed. ` : ''}${f.place ? `${f.place}: ` : ''}${f.publisher || ''}; ${year}.`;
      if (type === 'journal')
        return `${A}. ${title}. ${f.journal || ''}. ${year};${f.volume || ''}${f.issue ? `(${f.issue})` : ''}${f.pages ? `:${f.pages}` : ''}.${f.doi ? ` doi:${f.doi}` : ''}`;
      const cited = acc ? ` [cited ${acc.y} ${SHORT_MONTHS[acc.m]} ${acc.d}]` : '';
      return `${A ? `${A}. ` : ''}${title} [Internet]. ${f.siteName || ''}; ${year}${cited}. Available from: ${f.url || ''}`;
    }
    case 'ama': {
      if (type === 'book') return `${A}. ${it(title)}. ${ed ? `${ordinal(ed)} ed. ` : ''}${f.publisher || ''}; ${year}.`;
      if (type === 'journal')
        return `${A}. ${title}. ${it(f.journal)}. ${year};${f.volume || ''}${f.issue ? `(${f.issue})` : ''}${f.pages ? `:${f.pages}` : ''}.${f.doi ? ` doi:${f.doi}` : ''}`;
      const published = pub ? ` Published ${MONTHS[pub.m]} ${pub.d}, ${pub.y}.` : '';
      const accessed = acc ? ` Accessed ${MONTHS[acc.m]} ${acc.d}, ${acc.y}.` : '';
      return `${A ? `${A}. ` : ''}${title}. ${f.siteName || ''}.${published}${accessed} ${f.url || ''}`;
    }
    default:
      return title;
  }
}

function inTextCitation(style, type, f, authors) {
  const year = f.year || (parseDate(f.published)?.y ?? '') || 'n.d.';
  const lasts = authors.map((a) => a.last);
  const who =
    lasts.length === 0
      ? f.siteName || 'Anon.'
      : lasts.length === 1
        ? lasts[0]
        : lasts.length === 2
          ? `${lasts[0]} ${style === 'apa' ? '&' : 'and'} ${lasts[1]}`
          : `${lasts[0]} et al.`;
  const title = (f.title || '').replace(/[.\s]+$/, '');
  switch (style) {
    case 'apa':
      return `(${who}, ${year})`;
    case 'harvard':
      return `(${who}, ${year})`;
    case 'mla':
      return `(${who})`;
    case 'chicago':
    case 'oxford':
      return `Footnote: ${who}, ${type === 'journal' ? `"${title}"` : it(title)}.`;
    default:
      return 'Numbered in text, e.g. [1] or a superscript ¹';
  }
}

function tidy(text) {
  return text
    .replace(/\s+/g, ' ')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/([?!])(\u0002?)\./g, '$1$2')
    .replace(/\.{2,}/g, '.')
    .replace(/,\s*\./g, '.')
    .replace(/,\s*,/g, ',')
    .trim();
}

function toParts(text) {
  const parts = [];
  const re = new RegExp(`${I0}([^${I1}]*)${I1}`, 'g');
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index), italic: false });
    if (m[1]) parts.push({ text: m[1], italic: true });
    last = re.lastIndex;
  }
  if (last < text.length) parts.push({ text: text.slice(last), italic: false });
  return parts;
}

/**
 * formatCitation('apa', 'book', fields) -> { parts, text, inTextParts, inText }
 * `parts` is [{ text, italic }] for rendering; `text` is plain text for copying.
 */
export function formatCitation(style, type, fields = {}) {
  const authors = parseAuthors(fields.authors);
  const entry = tidy(buildEntry(style, type, fields, authors));
  const inText = tidy(inTextCitation(style, type, fields, authors));
  const strip = (s) => s.replace(/[\u0001\u0002]/g, '');
  return { parts: toParts(entry), text: strip(entry), inTextParts: toParts(inText), inText: strip(inText) };
}
