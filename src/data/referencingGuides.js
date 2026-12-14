// Short rules for each referencing style (used by the referencing guide pages).
export const STYLE_GUIDES = {
  apa: {
    about: 'APA (American Psychological Association) 7th edition is an author-date style used widely in psychology, education, nursing and the social sciences.',
    inText: [
      'Cite the author’s surname and the year: (Smith, 2020).',
      'Two authors: (Smith & Jones, 2020); in a sentence, write "Smith and Jones (2020)".',
      'Three or more authors: (Smith et al., 2020) from the first citation.',
      'For direct quotes add the page number: (Smith, 2020, p. 15).',
    ],
    list: [
      'Title the list "References" and order it alphabetically by the first author’s surname.',
      'Use a hanging indent and double line spacing.',
      'Italicise book titles, journal names and journal volume numbers.',
      'Give DOIs as https://doi.org/ links where available.',
    ],
  },
  mla: {
    about: 'MLA (Modern Language Association) 9th edition is used mainly in English literature, languages and the humanities.',
    inText: [
      'Cite the author’s surname and page number, with no comma: (Smith 45).',
      'Two authors: (Smith and Jones 45).',
      'Three or more authors: (Smith et al. 45).',
      'If there is no page number, cite the author only.',
    ],
    list: [
      'Title the list "Works Cited" and order it alphabetically.',
      'Use full first names as they appear in the source.',
      'Italicise containers such as books, journals and websites.',
      'Give URLs without "https://".',
    ],
  },
  harvard: {
    about: 'Harvard is an author-date style used by many India universities. This tool follows the popular Cite Them Right version; always check your own university’s guide.',
    inText: [
      'Cite the surname and year: (Smith, 2020).',
      'Two or three authors: (Smith and Jones, 2020).',
      'Four or more authors: (Smith et al., 2020).',
      'For quotes add the page number: (Smith, 2020, p. 15).',
    ],
    list: [
      'Title the list "Reference list" and order it alphabetically.',
      'Italicise book and journal titles, but not article titles.',
      'Put article titles in single quotation marks.',
      'For online sources add "Available at:" and the date you accessed the page.',
    ],
  },
  chicago: {
    about: 'Chicago (17th edition) notes and bibliography style is common in history and the arts. Sources are cited in footnotes and listed in a bibliography.',
    inText: [
      'Add a superscript number in the text and a matching footnote at the bottom of the page.',
      'First note: full details, e.g. 1. Jane Smith, Title (City: Publisher, 2020), 45.',
      'Later notes: a short form, e.g. 2. Smith, Short Title, 47.',
    ],
    list: [
      'Title the list "Bibliography" and order it alphabetically.',
      'Invert only the first author’s name.',
      'Put article titles in double quotation marks.',
      'Italicise book and journal titles.',
    ],
  },
  oxford: {
    about: 'Oxford referencing is a footnote style used in many India humanities and law courses. Each source is cited in a numbered footnote and listed in a bibliography.',
    inText: [
      'Insert a superscript number after the text you are citing.',
      'First footnote: full details of the source with page numbers.',
      'Later footnotes: a short form, or "Ibid." when citing the same source again straight away.',
    ],
    list: [
      'Title the list "Bibliography" and order it alphabetically by surname.',
      'Put article titles in single quotation marks.',
      'Italicise book and journal titles.',
      'Show URLs in angle brackets, followed by the date accessed.',
    ],
  },
  vancouver: {
    about: 'Vancouver is a numeric style used in medicine, nursing and the health sciences.',
    inText: [
      'Number sources in the order they first appear: [1] or a superscript ¹.',
      'Use the same number every time you cite the same source.',
    ],
    list: [
      'Title the list "References" and order it by number, not alphabetically.',
      'Write author names as surname then initials, with no full stops: Smith JA.',
      'List up to six authors, then add "et al.".',
      'Do not italicise titles; abbreviate journal names.',
    ],
  },
  ama: {
    about: 'AMA (American Medical Association) 11th edition is a numeric style used in medicine and health research.',
    inText: [
      'Use superscript numbers in the order sources are cited.',
      'Place the number after full stops and commas.',
    ],
    list: [
      'Title the list "References" and number it in citation order.',
      'List up to six authors; with more than six, list the first three and add "et al.".',
      'Italicise journal and book titles.',
      'End journal references with the DOI where available.',
    ],
  },
};
