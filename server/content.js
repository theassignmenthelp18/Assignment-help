// Site content served by the API (writers, samples, answers, blog posts, offers, page text).
// Edit here to change what the pages show; a CMS or database can replace this file later.
import { writers as homeWriters, samples as homeSamples, testimonials, blogs as homeBlogs, modules } from '../src/data/siteData.js';
import { SERVICE_PAGES, US_PAGES, STATIC_ROUTES, servicePath, KIND_INFO, designFor } from '../src/data/routes.js';
import { slugify, seededRandom, pickOne } from '../src/lib/format.js';
import { SERVICE_COPY, defaultCopy } from './service-copy/index.js';

/* ------------------------------------------------------------------ Writers */

const UNIVERSITIES = [
  'University of Oxford', 'University of Manchester', 'University of Leeds', "King's College London",
  'University of Glasgow', 'University of Bristol', 'University of Edinburgh', 'University of Warwick',
  'University of Nottingham', 'Durham University',
];

const EXTRA_WRITERS = [
  ['Lilly Wincent', 'Sociology', 5, 712], ['Demi Flyinn', 'Law', 5, 954], ['Harry Collins', 'Engineering', 4, 433],
  ['Sophie Turner', 'Psychology', 5, 802], ['Daniel Brooks', 'Economics', 4, 389], ['Grace Mitchell', 'Marketing', 5, 1104],
  ['Oliver Reed', 'Computer Science', 4, 517], ['Chloe Adams', 'Nursing', 5, 668], ['Jack Morgan', 'Statistics', 4, 291],
  ['Amelia Hughes', 'History', 5, 455], ['Ethan Clarke', 'Finance', 4, 734], ['Isla Bennett', 'English', 5, 589],
  ['Noah Price', 'MBA', 5, 1240], ['Ruby Foster', 'Biology', 4, 376], ['Leo Ward', 'Accounting', 5, 821],
  ['Mia Russell', 'Education', 4, 344], ['Freya Simmons', 'Management', 4, 268],
];

const REVIEWERS = ['Aisha K.', 'Tom W.', 'Priya S.', 'Ben L.', 'Sara M.', 'Ravi P.', 'Hannah J.', 'Chen L.', 'Fatima A.', 'Jake D.'];
const WRITER_REVIEWS = [
  (s) => `Clear, well-structured ${s} work that followed every point of my brief. Delivered a day early.`,
  (s) => `Really knows ${s}. The explanations helped me understand the topic, not just submit it.`,
  () => 'Quick replies, fair revisions and excellent referencing. Would hire again.',
  (s) => `My ${s} report came back with a strong argument and up-to-date sources.`,
  () => 'Professional from start to finish and very easy to talk to.',
];

function buildWriter({ name, subject, rating, orders, bio }) {
  const rand = seededRandom(name);
  const experience = 3 + Math.floor(rand() * 10);
  const degree = rand() > 0.45 ? `PhD in ${subject}` : `Master's in ${subject}`;
  const others = modules.filter((m) => m !== subject);
  const subjects = [...new Set([subject, pickOne(rand, others), pickOne(rand, others)])];
  return {
    slug: slugify(name),
    name,
    subject,
    subjects,
    rating,
    orders,
    degree,
    university: pickOne(rand, UNIVERSITIES),
    experience,
    successRate: 94 + Math.floor(rand() * 6),
    responseTime: pickOne(rand, ['under 10 minutes', 'under 15 minutes', 'under 30 minutes']),
    joined: 2014 + Math.floor(rand() * 10),
    bio:
      bio ||
      `${degree} with ${experience} years of experience helping students with ${subject} assignments, essays and dissertations. Known for clear structure, careful referencing and on-time delivery.`,
    reviews: [0, 1, 2].map((i) => ({
      name: REVIEWERS[(Math.floor(rand() * REVIEWERS.length) + i) % REVIEWERS.length],
      rating: i === 2 && rating < 5 ? rating : Math.max(rating, 4),
      text: WRITER_REVIEWS[(Math.floor(rand() * WRITER_REVIEWS.length) + i) % WRITER_REVIEWS.length](subject),
    })),
  };
}

export const WRITERS = [
  ...homeWriters.map((w) => buildWriter(w)),
  ...EXTRA_WRITERS.map(([name, subject, rating, orders]) => buildWriter({ name, subject, rating, orders })),
];

/* ------------------------------------------------------------------ Samples */

const SAMPLE_TYPES = ['Dissertation', 'Case Study', 'Coursework', 'Assignment', 'Essay', 'Thesis', 'Report', 'Research Paper'];
const SAMPLE_TOPICS = {
  Accounting: ['IFRS adoption in UK small businesses', 'Creative accounting and audit quality'],
  Business: ['Digital transformation in family businesses', 'Brexit and UK supply chains'],
  Marketing: ['Influencer marketing and Gen Z buying decisions', 'Brand loyalty in subscription services'],
  Nursing: ['Patient-centred care in NHS wards', 'Burnout among newly qualified nurses'],
  Law: ['Data protection after the GDPR', 'Contract remedies for late delivery'],
  Finance: ['Green bonds and investor returns', 'Risk management in fintech lending'],
  Management: ['Leadership styles in remote teams', 'Change management in public services'],
  Economics: ['Minimum wage effects on small employers', 'Inflation and household spending'],
  Psychology: ['Social media use and adolescent self-esteem', 'Sleep quality and exam performance'],
  'Computer Science': ['Machine learning for fraud detection', 'Usability of mobile banking apps'],
  Education: ['Feedback and student motivation', 'Blended learning after 2020'],
  Engineering: ['Battery storage for renewable grids', 'Lean manufacturing in UK factories'],
};
const SAMPLE_SUBJECTS = Object.keys(SAMPLE_TOPICS);
const TOC = {
  Dissertation: ['Abstract', 'Introduction', 'Literature Review', 'Methodology', 'Findings and Analysis', 'Conclusion and Recommendations', 'References'],
  Thesis: ['Abstract', 'Introduction', 'Theoretical Framework', 'Research Design', 'Results', 'Discussion', 'References'],
  'Research Paper': ['Abstract', 'Introduction', 'Method', 'Results', 'Discussion', 'References'],
  'Case Study': ['Executive Summary', 'Background', 'Problem Identification', 'Analysis (SWOT and PESTLE)', 'Recommendations', 'References'],
  Report: ['Executive Summary', 'Introduction', 'Findings', 'Discussion', 'Recommendations', 'References'],
  default: ['Introduction', 'Main Discussion', 'Critical Analysis', 'Conclusion', 'References'],
};

function buildSample({ slug, type, subject, topic, pages, words, downloads }) {
  const rand = seededRandom(slug);
  const title = `${subject} ${type} Sample: ${topic}`;
  return {
    slug,
    title,
    type,
    subject,
    topic,
    level: pickOne(rand, ['Undergraduate', "Master's", 'Undergraduate', 'PhD']),
    style: pickOne(rand, ['Harvard', 'APA', 'Harvard', 'MLA']),
    pages,
    words,
    downloads,
    toc: TOC[type] || TOC.default,
    abstract: `This ${type.toLowerCase()} examines ${topic.toLowerCase()}. It reviews the key academic literature, applies relevant ${subject.toLowerCase()} theory and evaluates evidence from recent studies to reach practical conclusions.`,
    preview: [
      `${topic} has become an important issue for ${subject.toLowerCase()} researchers and practitioners. This work sets out the background to the topic, explains why it matters and defines the questions the ${type.toLowerCase()} answers.`,
      `The discussion draws on peer-reviewed journals, industry reports and government data. Each argument is supported by evidence and referenced in ${pickOne(rand, ['Harvard', 'APA'])} style, showing how a high-scoring ${type.toLowerCase()} is structured.`,
    ],
  };
}

const HOME_SAMPLE_TYPES = { 'Dissertation Examples': 'Dissertation', 'Case Study Examples': 'Case Study', 'Coursework Examples': 'Coursework', 'Examples of Assignment': 'Assignment', 'Essay Examples': 'Essay', 'Thesis Examples': 'Thesis' };

export const SAMPLES = [
  ...homeSamples.map((s) =>
    buildSample({ slug: s.slug, type: HOME_SAMPLE_TYPES[s.type] || 'Assignment', subject: s.subject, topic: s.topic, pages: s.pages, words: s.words, downloads: s.downloads })
  ),
  ...Array.from({ length: 36 }, (_, i) => {
    const subject = SAMPLE_SUBJECTS[i % SAMPLE_SUBJECTS.length];
    const type = SAMPLE_TYPES[(i * 5) % SAMPLE_TYPES.length];
    const rand = seededRandom(`sample-${i}`);
    const pages = 6 + Math.floor(rand() * 40);
    return buildSample({
      slug: `${slugify(subject)}-${slugify(type)}-sample-${i + 1}`,
      type,
      subject,
      topic: SAMPLE_TOPICS[subject][i % 2],
      pages,
      words: pages * 250 - Math.floor(rand() * 200),
      downloads: 120 + Math.floor(rand() * 9000),
    });
  }),
];

export const SAMPLE_FILTERS = { types: SAMPLE_TYPES, subjects: SAMPLE_SUBJECTS };

/* ------------------------------------------------------------------ Answers */

export const ANSWERS = [
  {
    slug: 'what-is-the-difference-between-primary-and-secondary-research',
    subject: 'Research Methods',
    question: 'What is the difference between primary and secondary research?',
    answer: [
      'Primary research is data you collect yourself for your own study, for example through surveys, interviews, experiments or observation. It is original and tailored to your research question, but it takes time and needs ethical approval.',
      'Secondary research uses data that someone else has already collected and published, such as journal articles, government statistics or company reports. It is quicker and cheaper, but the data may not fit your question exactly.',
      'Most dissertations combine both: secondary research for the literature review and primary research to answer the specific research question.',
    ],
  },
  {
    slug: 'how-do-you-calculate-net-present-value',
    subject: 'Finance',
    question: 'How do you calculate net present value (NPV)?',
    answer: [
      'NPV is the sum of all future cash flows discounted back to today, minus the initial investment: NPV = Σ CFt / (1 + r)^t − initial cost, where r is the discount rate and t is the year.',
      'For example, an investment of £10,000 that returns £4,000 a year for three years at a 10% discount rate has an NPV of £4,000/1.1 + £4,000/1.21 + £4,000/1.331 − £10,000 = −£52.59.',
      'A positive NPV means the project is expected to add value, so it should normally be accepted; a negative NPV means it should be rejected.',
    ],
  },
  {
    slug: 'what-is-the-4ps-marketing-mix',
    subject: 'Marketing',
    question: 'What are the 4Ps of the marketing mix?',
    answer: [
      'The 4Ps are Product (what you sell and its features), Price (how much customers pay and your pricing strategy), Place (where and how the product is distributed) and Promotion (how you communicate with customers).',
      'For services, the model is often extended to 7Ps by adding People, Process and Physical evidence, because the customer experience depends on staff and on how the service is delivered.',
    ],
  },
  {
    slug: 'what-is-the-difference-between-mean-median-and-mode',
    subject: 'Statistics',
    question: 'What is the difference between the mean, median and mode?',
    answer: [
      'The mean is the average: add all the values and divide by how many there are. The median is the middle value when the data is sorted. The mode is the value that appears most often.',
      'For 2, 3, 3, 5 and 12 the mean is 5, the median is 3 and the mode is 3. The median is often better than the mean for skewed data, because extreme values such as 12 pull the mean upwards.',
    ],
  },
  {
    slug: 'what-is-opportunity-cost',
    subject: 'Economics',
    question: 'What is opportunity cost?',
    answer: [
      'Opportunity cost is the value of the next best alternative you give up when you make a choice. Because resources are scarce, every decision has a cost beyond the money spent.',
      'For example, if a student spends an evening working a shift that pays £60 instead of revising, the opportunity cost of the shift is the revision time, and the opportunity cost of revising is the £60.',
    ],
  },
  {
    slug: 'what-are-the-stages-of-the-nursing-process',
    subject: 'Nursing',
    question: 'What are the stages of the nursing process?',
    answer: [
      'The nursing process has five stages, often remembered as ADPIE: Assessment (collecting information about the patient), Diagnosis (identifying nursing problems), Planning (setting goals and choosing interventions), Implementation (carrying out care) and Evaluation (checking whether the goals were met).',
      'The process is cyclical: evaluation feeds back into a new assessment, so care is continuously adjusted to the patient’s needs.',
    ],
  },
  {
    slug: 'what-is-the-difference-between-civil-and-criminal-law',
    subject: 'Law',
    question: 'What is the difference between civil and criminal law?',
    answer: [
      'Criminal law deals with offences against society, such as theft or assault. The state prosecutes, the standard of proof is "beyond reasonable doubt", and the outcome can be a fine or imprisonment.',
      'Civil law deals with disputes between individuals or organisations, such as contract or negligence claims. The claimant must prove their case "on the balance of probabilities", and the usual remedy is damages or an injunction.',
    ],
  },
  {
    slug: 'what-is-swot-analysis',
    subject: 'Management',
    question: 'What is a SWOT analysis?',
    answer: [
      'SWOT analysis reviews an organisation’s internal Strengths and Weaknesses and its external Opportunities and Threats. It is a quick way to summarise strategic position before making recommendations.',
      'A strong SWOT is evidence-based and specific. Rather than "good brand", write "brand ranked in the UK top 10 by Kantar in 2023", and link each point to a strategic action.',
    ],
  },
  {
    slug: 'what-is-maslows-hierarchy-of-needs',
    subject: 'Psychology',
    question: "What is Maslow's hierarchy of needs?",
    answer: [
      'Maslow (1943) proposed that human needs form a hierarchy: physiological needs, safety, love and belonging, esteem, and finally self-actualisation. Lower needs must largely be met before higher needs motivate behaviour.',
      'The model is widely used in management and education, but critics argue that the order of needs varies between cultures and that people can pursue several needs at once.',
    ],
  },
  {
    slug: 'what-is-the-difference-between-a-stack-and-a-queue',
    subject: 'Computer Science',
    question: 'What is the difference between a stack and a queue?',
    answer: [
      'A stack is Last In, First Out (LIFO): the last item added is the first removed, like a pile of plates. Its main operations are push and pop.',
      'A queue is First In, First Out (FIFO): items leave in the order they arrived, like a line at a shop. Its main operations are enqueue and dequeue. Stacks suit undo features and recursion; queues suit scheduling and breadth-first search.',
    ],
  },
  {
    slug: 'what-is-double-entry-bookkeeping',
    subject: 'Accounting',
    question: 'What is double-entry bookkeeping?',
    answer: [
      'In double-entry bookkeeping every transaction is recorded twice: as a debit in one account and a credit in another, for the same amount. This keeps the accounting equation (Assets = Liabilities + Equity) in balance.',
      'For example, buying £500 of stock for cash debits the inventory account and credits the cash account by £500. A trial balance then checks that total debits equal total credits.',
    ],
  },
  {
    slug: 'how-do-you-write-a-thesis-statement',
    subject: 'English',
    question: 'How do you write a strong thesis statement?',
    answer: [
      'A thesis statement is one or two sentences, usually at the end of the introduction, that states your main argument. It should be specific, arguable and give the reader a preview of your main points.',
      'Compare "Social media affects teenagers" with "Daily use of image-based social media lowers teenagers’ self-esteem by encouraging constant comparison, which schools should address through media literacy lessons." The second is focused and debatable.',
    ],
  },
];

/* ------------------------------------------------------------------ Blogs */

const BLOG_BODIES = {
  'research-paper-topics': {
    sections: [
      { h: 'How to choose a good research topic', p: 'A strong topic is narrow enough to cover in depth, has enough credible sources, and asks a question rather than stating a fact.', list: ['Match the topic to your assignment brief', 'Check that peer-reviewed sources exist', 'Pick a debate, not a description', 'Narrow broad themes to one group, place or period'] },
      { h: 'Technology topics', list: ['How is generative AI changing academic integrity policies?', 'Should social media platforms be legally responsible for misinformation?', 'The environmental cost of data centres and cloud computing', 'Can remote work help close the gender pay gap?'] },
      { h: 'Health topics', list: ['The impact of screen time on adolescent sleep', 'Are four-day working weeks good for mental health?', 'Ultra-processed food and long-term health outcomes', 'How effective are public health campaigns against vaping?'] },
      { h: 'Business and economics topics', list: ['How do subscription models change customer loyalty?', 'The effect of minimum wage rises on small businesses', 'Greenwashing: how consumers judge sustainability claims', 'Can cryptocurrency regulation protect retail investors?'] },
    ],
  },
  'essay-writing/informative-essay-topics': {
    sections: [
      { h: 'What is an informative essay?', p: 'An informative essay explains a topic clearly and objectively. It does not argue for one side: it defines, describes and explains, backed by reliable evidence.' },
      { h: 'Science topics', list: ['How vaccines train the immune system', 'Why the ocean is becoming more acidic', 'How electric car batteries work', 'What causes earthquakes and tsunamis'] },
      { h: 'History topics', list: ['How the printing press changed Europe', 'The causes of the First World War', 'The history of the NHS', 'How the Industrial Revolution reshaped cities'] },
      { h: 'Tips for writing it', list: ['Open with a clear, neutral thesis', 'Use one idea per paragraph', 'Define technical terms', 'Cite every statistic you use'] },
    ],
  },
  'compare-and-contrast-essays-topics-to-write': {
    sections: [
      { h: 'How compare and contrast essays work', p: 'You can organise the essay point by point (alternating between the two subjects for each criterion) or in blocks (all of subject A, then all of subject B). Point-by-point usually gives a sharper analysis.' },
      { h: 'Education topics', list: ['Online vs in-person learning', 'Public vs private universities', 'Exams vs coursework as assessment', 'Studying abroad vs studying at home'] },
      { h: 'Technology topics', list: ['iOS vs Android ecosystems', 'E-books vs printed books', 'Streaming vs cinema releases', 'Electric vs petrol cars'] },
      { h: 'Society topics', list: ['City life vs rural life', 'Renting vs buying a home', 'Traditional vs social media news', 'Working from home vs the office'] },
    ],
  },
  'debate-topics-for-students': {
    sections: [
      { h: 'What makes a good debate topic', p: 'Good motions are balanced, so both sides have strong evidence, and specific enough to argue in the time available.', list: ['Two clear, opposing positions', 'Enough research on both sides', 'Relevant to your audience'] },
      { h: 'Education motions', list: ['This house would abolish university tuition fees', 'Homework should be banned in primary schools', 'AI tools should be allowed in coursework'] },
      { h: 'Environment motions', list: ['Single-use plastics should be banned completely', 'Wealthy nations should pay climate reparations', 'Nuclear power is essential to reach net zero'] },
      { h: 'Society motions', list: ['Social media does more harm than good', 'The voting age should be lowered to 16', 'A four-day working week should be the law'] },
    ],
  },
  'essay-writing/how-to-write-a-reflective-essay': {
    sections: [
      { h: 'What is a reflective essay?', p: 'A reflective essay explores a personal experience and what you learned from it. It is written in the first person but still uses academic evidence and a clear structure.' },
      { h: "Use a reflective model: Gibbs' cycle", list: ['Description: what happened?', 'Feelings: what were you thinking and feeling?', 'Evaluation: what was good and bad?', 'Analysis: what sense can you make of it, using theory?', 'Conclusion: what else could you have done?', 'Action plan: what will you do next time?'] },
      { h: 'Step by step', list: ['Choose a specific experience', 'Describe it briefly, then move to reflection', 'Link your thoughts to theory and sources', 'End with concrete actions for the future'] },
      { h: 'Common mistakes', list: ['Too much description, too little reflection', 'No academic sources', 'Vague action plans'] },
    ],
  },
};

const EXTRA_BLOGS = [
  {
    slug: 'how-to-write-a-dissertation-introduction', title: 'How to Write a Dissertation Introduction', tag: 'Dissertation', image: '/images/hero-library-girl.webp',
    sections: [
      { h: 'What the introduction does', p: 'The introduction tells the reader what you studied, why it matters and how the dissertation is organised. It sets expectations for everything that follows.' },
      { h: 'What to include', list: ['Background and context', 'The research problem', 'Aim and objectives', 'Research questions', 'Significance of the study', 'Structure of the dissertation'] },
      { h: 'How long should it be?', p: 'Usually around 10% of the total word count. Write a draft early, then revise it last, once you know your findings.' },
    ],
  },
  {
    slug: 'apa-vs-harvard-referencing', title: 'APA vs Harvard Referencing: Key Differences', tag: 'Referencing', image: '/images/blog-notebook.webp',
    sections: [
      { h: 'What they have in common', p: 'Both are author-date systems: you cite the author and year in the text and list full references alphabetically at the end.' },
      { h: 'Key differences', list: ['APA uses "&" between authors; Harvard uses "and"', 'APA italicises journal volume numbers; Harvard does not', 'Harvard adds "Available at:" and an accessed date for websites', 'APA gives DOIs as https://doi.org links'] },
      { h: 'Which should you use?', p: 'Always follow your module handbook. Psychology and education often use APA; business and many UK humanities courses use Harvard. Our free referencing generators format both automatically.' },
    ],
  },
  {
    slug: 'how-to-avoid-plagiarism', title: 'How to Avoid Plagiarism in Academic Writing', tag: 'Academic Integrity', image: '/images/blog-pen.webp',
    sections: [
      { h: 'What counts as plagiarism', list: ['Copying text without quotation marks', 'Paraphrasing without a citation', 'Reusing your own previous work', 'Submitting AI-generated text as your own'] },
      { h: 'Paraphrase properly', p: 'Read the source, close it, and explain the idea in your own words and structure. Then add the citation: a good paraphrase still needs a reference.' },
      { h: 'Check before you submit', p: 'Run your work through a plagiarism checker, review any highlighted passages and fix missing citations before the deadline.' },
    ],
  },
  {
    slug: 'time-management-tips-for-students', title: 'Time Management Tips for University Students', tag: 'Study Tips', image: '/images/college-student.webp',
    sections: [
      { h: 'Plan backwards from deadlines', p: 'List every deadline for the term, then work backwards to set mini-deadlines for research, first draft and final edit.' },
      { h: 'Techniques that work', list: ['Pomodoro: 25 minutes of focus, 5 minutes of rest', 'Do the hardest task first each day', 'Block your study time in a calendar', 'Turn off notifications while you work'] },
      { h: 'Know when to ask for help', p: 'If several deadlines collide, talk to your tutor early about extensions, or get expert support so nothing is submitted late.' },
    ],
  },
  {
    slug: 'how-to-write-a-literature-review', title: 'How to Write a Literature Review', tag: 'Dissertation', image: '/images/blog-reading.webp',
    sections: [
      { h: 'The purpose of a literature review', p: 'A literature review shows what is already known, where researchers disagree, and the gap your research fills.' },
      { h: 'Search strategically', list: ['Use Google Scholar and your library databases', 'Combine keywords with AND / OR', 'Prioritise peer-reviewed and recent sources', 'Track everything in a reference manager'] },
      { h: 'Synthesise, do not summarise', p: 'Organise by themes rather than by author, and compare what different studies found. Each paragraph should make a point, supported by several sources.' },
    ],
  },
  {
    slug: 'argumentative-essay-outline', title: 'Argumentative Essay Outline with Examples', tag: 'Essay Writing', image: '/images/blog-team.webp',
    sections: [
      { h: 'The classic structure', list: ['Introduction with a clear thesis', 'Body paragraph 1: strongest argument', 'Body paragraph 2: second argument', 'Counterargument and rebuttal', 'Conclusion that restates the thesis'] },
      { h: 'Example: Should universities allow AI writing tools?', list: ['Thesis: universities should allow AI tools with clear rules', 'AI supports accessibility and feedback', 'Students need AI skills for work', 'Counter: risk of cheating; rebuttal: redesign assessments', 'Conclusion: regulate, do not ban'] },
    ],
  },
  {
    slug: 'case-study-analysis-guide', title: 'How to Analyse a Case Study Step by Step', tag: 'Case Study', image: '/images/expert-call.webp',
    sections: [
      { h: 'Read the case twice', p: 'First read for the story, then read again and note facts, figures and the main problem the organisation faces.' },
      { h: 'Use analysis frameworks', list: ['SWOT for internal and external position', 'PESTLE for the wider environment', "Porter's Five Forces for industry competition"] },
      { h: 'Recommend and justify', p: 'Evaluate two or three options, choose one, and explain how to implement it with a realistic timeline and costs.' },
    ],
  },
];

const BLOG_IMAGES = ['/images/blog-reading.webp', '/images/library-notes.webp', '/images/blog-notebook.webp', '/images/blog-team.webp', '/images/blog-pen.webp'];

const intro = (title) =>
  `${title} — a practical guide from the Assignment Help experts, with clear explanations, examples and tips you can use straight away.`;

export const BLOGS = [
  ...homeBlogs.map((b, i) => ({
    slug: b.slug,
    title: b.title,
    tag: b.tag,
    date: b.date,
    read: b.read,
    views: b.views,
    image: b.image || BLOG_IMAGES[i % BLOG_IMAGES.length],
    excerpt: intro(b.title),
    sections: BLOG_BODIES[b.slug]?.sections || [],
  })),
  ...EXTRA_BLOGS.map((b, i) => ({
    ...b,
    date: `${String(14 - i).padStart(2, '0')} Oct 2026`,
    read: `${6 + (i % 4)} min`,
    views: 600 + i * 173,
    excerpt: intro(b.title),
  })),
];

export const BLOG_CATEGORIES = [...new Set(BLOGS.map((b) => b.tag))];

/* ------------------------------------------------------------------ Reviews */

const REVIEW_NAMES = [
  ['Megan R.', 'Leeds, UK'], ['Callum T.', 'Glasgow, UK'], ['Yasmin H.', 'Birmingham, UK'], ['Kofi A.', 'London, UK'],
  ['Laura P.', 'Cardiff, UK'], ['Arjun M.', 'Leicester, UK'], ['Sophie W.', 'Bristol, UK'], ['Ahmed S.', 'Manchester, UK'],
  ['Ella G.', 'Nottingham, UK'], ['Jordan F.', 'Toronto, Canada'], ['Mei L.', 'Kuala Lumpur, Malaysia'], ['Hamza Q.', 'Dubai, UAE'],
  ['Olivia K.', 'Auckland, New Zealand'], ['Tyler B.', 'Austin, USA'], ['Niamh D.', 'Belfast, UK'], ['Rahul V.', 'Coventry, UK'],
  ['Grace O.', 'Sheffield, UK'], ['Daniel E.', 'Edinburgh, UK'],
];
const REVIEW_TEXTS = [
  (s) => `My ${s} was delivered before the deadline and followed the marking criteria closely. Great communication throughout.`,
  (s) => `I was struggling with my ${s} and the writer explained every section clearly. Got a 2:1!`,
  () => 'Support replied within minutes, and the revision I asked for was done the same day.',
  (s) => `Well-researched ${s} with proper Harvard referencing and a free plagiarism report.`,
  () => 'Fair price with the first-order discount. I will definitely use the service again.',
  (s) => `The ${s} needed a lot of data analysis and the expert handled it perfectly.`,
];
const REVIEW_SERVICES = ['assignment', 'dissertation chapter', 'essay', 'case study', 'coursework', 'report'];

export const REVIEWS = [
  ...testimonials.map((t, i) => ({ id: `r${i + 1}`, name: t.name, location: t.location, rating: t.rating, text: t.text, service: 'assignment', date: `${String(20 - i).padStart(2, '0')} Nov 2026` })),
  ...REVIEW_NAMES.map(([name, location], i) => {
    const rand = seededRandom(name);
    const service = pickOne(rand, REVIEW_SERVICES);
    return {
      id: `r${testimonials.length + i + 1}`,
      name,
      location,
      rating: rand() > 0.22 ? 5 : 4,
      text: pickOne(rand, REVIEW_TEXTS)(service),
      service,
      date: `${String(1 + Math.floor(rand() * 28)).padStart(2, '0')} ${pickOne(rand, ['Aug', 'Sep', 'Oct', 'Nov'])} 2026`,
    };
  }),
];

/* ------------------------------------------------------------------ Offers */

export const OFFERS = [
  { code: 'INSTANT25', title: '25% OFF your first order', percent: 25, description: 'Applied automatically for new customers.', terms: 'First order only. One code per order.' },
  { code: 'EXTRA10', title: 'Extra 10% OFF', percent: 10, description: 'An extra discount on any order, any subject.', terms: 'Cannot be combined with another code.' },
  { code: 'IND40', title: '40% OFF for students in India', percent: 40, description: 'Special pricing for students studying in India.', terms: 'Orders from India only.' },
  { code: 'LOYAL15', title: '15% OFF for returning customers', percent: 15, description: 'Thank-you discount from your second order onwards.', terms: 'Requires at least one completed order.' },
];

/* ------------------------------------------------------------------ Countries */

export const COUNTRIES = [
  ['GB', 'United Kingdom', '+44'], ['US', 'United States', '+1'], ['CA', 'Canada', '+1'], ['AU', 'Australia', '+61'],
  ['NZ', 'New Zealand', '+64'], ['IN', 'India', '+91'], ['MY', 'Malaysia', '+60'], ['SG', 'Singapore', '+65'],
  ['AE', 'United Arab Emirates', '+971'], ['SA', 'Saudi Arabia', '+966'], ['QA', 'Qatar', '+974'], ['IE', 'Ireland', '+353'],
  ['PK', 'Pakistan', '+92'], ['BD', 'Bangladesh', '+880'], ['NG', 'Nigeria', '+234'], ['GH', 'Ghana', '+233'],
  ['KE', 'Kenya', '+254'], ['ZA', 'South Africa', '+27'], ['CN', 'China', '+86'], ['HK', 'Hong Kong', '+852'],
  ['JP', 'Japan', '+81'], ['DE', 'Germany', '+49'], ['FR', 'France', '+33'], ['NL', 'Netherlands', '+31'],
].map(([iso, name, dial]) => ({ iso, name, dial }));

/* ------------------------------------------------------------------ Service page content (CMS) */

const NOUN = {
  subject: 'assignment', essay: 'essay', dissertation: 'dissertation', 'dissertation-topics': 'dissertation',
  coursework: 'coursework', homework: 'homework', thesis: 'thesis', 'case-study': 'case study',
};

const KIND_PARAGRAPH = {
  subject: (s) => `Our ${s || 'subject'} experts hold Master's and PhD degrees and have helped thousands of students with reports, essays, case studies and research projects. They explain their reasoning, so you can learn from the work as well as submit it.`,
  essay: () => 'From argumentative and reflective essays to critical reviews, our writers build a clear thesis, support it with credible sources and reference everything in your required style.',
  dissertation: () => 'Dissertations are long projects, so we support you chapter by chapter, from the topic and proposal to the literature review, methodology, analysis and final edit.',
  'dissertation-topics': (s) => `Choosing the right topic is the most important step. Below are ${s ? `${s.toLowerCase()} ` : ''}topic ideas you can adapt; our experts can help you refine one and write a proposal around it.`,
  coursework: () => 'Coursework counts towards your final grade, so our writers follow the marking rubric closely, show their working and keep you updated as each part is completed.',
  homework: () => 'Stuck on a problem set? Our tutors solve each question step by step and explain the method, so you can tackle similar questions with confidence.',
  thesis: () => 'Our thesis specialists help with the research design, data analysis and writing of every chapter, keeping your argument consistent from introduction to conclusion.',
  'case-study': (s) => `Our case study writers analyse ${s ? `${s}'s` : 'the organisation’s'} position with frameworks such as SWOT, PESTLE and Porter's Five Forces, then build realistic, evidence-based recommendations.`,
  city: (s) => `We work with students from universities in and around ${s}, so our writers know local academic expectations, referencing styles and assessment formats.`,
  country: (s) => `Students in ${s} use our service for assignments, essays, dissertations and more, with writers who understand local grading systems and deadlines.`,
  service: () => 'Whatever the task, you choose the deadline, share your brief and files, and track progress from your dashboard until delivery.',
};

const FEATURES = {
  default: [
    ['Subject specialists', 'Writers matched to your subject and academic level.'],
    ['Plagiarism-free', 'Written from scratch, with a free similarity report.'],
    ['On-time delivery', 'Deadlines from 12 hours, with progress updates.'],
    ['Free revisions', 'Changes made free of charge in the revision period.'],
    ['Any referencing style', 'APA, Harvard, MLA, Chicago, OSCOLA and more.'],
    ['100% confidential', 'Your details are never shared with anyone.'],
  ],
  dissertation: [
    ['Topic & proposal', 'A focused research question and a convincing proposal.'],
    ['Literature review', 'Thematic synthesis of current, peer-reviewed sources.'],
    ['Methodology', 'Justified research design, sampling and ethics.'],
    ['Data analysis', 'SPSS, NVivo, Excel or R, with clear interpretation.'],
    ['Discussion & conclusion', 'Findings linked back to your objectives.'],
    ['Editing & proofreading', 'Formatting, referencing and a final polish.'],
  ],
  homework: [
    ['Step-by-step solutions', 'Every answer shows the full working.'],
    ['Fast turnaround', 'Urgent problem sets solved in hours.'],
    ['Explained methods', 'Notes that help you learn the technique.'],
    ['Checked for accuracy', 'Calculations reviewed before delivery.'],
    ['All levels', 'From high school to university modules.'],
    ['Free revisions', 'Ask questions and get changes for free.'],
  ],
};

const TOPIC_TEMPLATES = [
  (s) => `The impact of artificial intelligence on ${s}`,
  (s) => `A comparative study of ${s} practices in the UK and the US`,
  (s) => `How sustainability is reshaping ${s} after 2020`,
  (s) => `Ethical challenges in ${s}: a critical review`,
  (s) => `The role of digital technology in modern ${s}`,
  (s) => `Small businesses and ${s}: barriers and opportunities`,
  (s) => `Post-pandemic changes in ${s}: a mixed-methods study`,
  (s) => `Evaluating government policy on ${s} in the UK`,
];

export function pageContent(entry, region) {
  const rand = seededRandom(`${entry.slug}-${region || 'uk'}`);
  const noun = NOUN[entry.kind] || 'assignment';
  const place = ['city', 'country'].includes(entry.kind) ? entry.topic : region === 'us' ? 'the US' : 'the UK';
  const subject = ['city', 'country'].includes(entry.kind) ? '' : entry.topic;
  const what = subject ? `${subject} ${noun}` : noun;
  const pool = region === 'us' ? US_PAGES : SERVICE_PAGES.filter((p) => p.kind === entry.kind && p.slug !== entry.slug);
  const related = [...pool]
    .filter((p) => p.slug !== entry.slug && !['hub', 'policy'].includes(p.kind))
    .sort(() => rand() - 0.5)
    .slice(0, 8)
    .map((p) => ({ title: p.title, path: servicePath(p, region) }));

  const page = {
    slug: entry.slug,
    title: entry.title,
    kind: entry.kind,
    topic: entry.topic,
    region: region || 'uk',
    lead: `Expert ${what} help from qualified writers in ${place}, written from scratch to your brief and delivered on time.`,
    intro: [
      `${entry.title} from Assignment Help connects students in ${place} with subject specialists who know exactly what markers look for. Every ${noun} is researched from scratch, written to your university's guidelines and checked for plagiarism before delivery.`,
      (KIND_PARAGRAPH[entry.kind] || KIND_PARAGRAPH.service)(entry.topic),
      'Prices start from INR 571.56 per page with your first-order discount, and every order includes free revisions, a plagiarism report and 24/7 support.',
    ],
    highlights: ['100% original, AI-free work', 'Ph.D. qualified subject experts', 'Free revisions and plagiarism report'],
    features: (FEATURES[entry.kind] || FEATURES[entry.kind?.startsWith('dissertation') ? 'dissertation' : 'default'] || FEATURES.default).map(([title, text]) => ({ title, text })),
    topics: entry.kind === 'dissertation-topics' ? TOPIC_TEMPLATES.map((t) => t(subject ? subject.toLowerCase() : 'business')) : [],
    faqs: [
      { q: `Can you help with my ${what}?`, a: `Yes. Share your brief, marking criteria and deadline when you order, and we will match you with a ${subject || 'subject'} specialist.` },
      { q: `How much does ${entry.title} cost?`, a: 'The price depends on your academic level, number of pages and deadline. Use the price calculator for an instant quote; first orders get 25% off.' },
      { q: 'How quickly can you deliver?', a: 'Standard orders take 3 to 10 days, and urgent orders can be completed in as little as 12 hours.' },
      { q: 'Is the work original?', a: 'Every order is written from scratch and comes with a free plagiarism report. We never reuse or resell your work.' },
      { q: 'Can I talk to my writer?', a: 'Yes. Use the messages section in your dashboard to share extra details or ask questions at any time.' },
    ],
    related,
    hub: KIND_INFO[entry.kind]?.hub || '/services',
  };

  // Services menu sections: their own design, and hand-written copy for the pages in the menu.
  const design = designFor(entry, region);
  if (design === 'standard') return { ...page, design };
  const own = SERVICE_COPY[entry.slug];
  const copy = own || defaultCopy(design, entry);
  return {
    ...page,
    design,
    unique: Boolean(own),
    lead: copy.lead || page.lead,
    intro: copy.intro || page.intro,
    faqs: copy.faqs || page.faqs,
    copy,
  };
}

/* ------------------------------------------------------------------ Search */

let INDEX = null;
function searchIndex() {
  if (INDEX) return INDEX;
  INDEX = [
    ...STATIC_ROUTES.map((r) => ({ type: 'Page', title: r.title, url: r.path })),
    ...SERVICE_PAGES.map((p) => ({ type: p.kind === 'policy' ? 'Policy' : 'Service', title: p.title, url: `/${p.slug}` })),
    ...US_PAGES.map((p) => ({ type: 'Service (US)', title: p.title, url: `/us/${p.slug}` })),
    ...BLOGS.map((b) => ({ type: 'Blog', title: b.title, url: `/blog/${b.slug}`, snippet: b.excerpt })),
    ...SAMPLES.map((s) => ({ type: 'Sample', title: s.title, url: `/free-samples/${s.slug}`, snippet: s.abstract })),
    ...ANSWERS.map((a) => ({ type: 'Answer', title: a.question, url: `/answers/${a.slug}`, snippet: a.answer[0] })),
  ];
  return INDEX;
}

// extraItems: entries that change at run time (writer profiles from the database).
export function searchSite(query = '', extraItems = []) {
  const q = query.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return [...searchIndex(), ...extraItems]
    .map((item) => {
      const title = item.title.toLowerCase();
      if (!words.every((w) => title.includes(w) || (item.snippet || '').toLowerCase().includes(w))) return null;
      const score = (title.startsWith(q) ? 5 : 0) + (title.includes(q) ? 3 : 0) + words.filter((w) => title.includes(w)).length;
      return { ...item, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 60)
    .map(({ score, ...item }) => item);
}
