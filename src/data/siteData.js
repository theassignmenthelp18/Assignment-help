// Central content for the homepage. Edit text here instead of inside components.

const WHATSAPP_NUMBER = '919876543210'; // placeholder number (not connected)

// Disconnected placeholder link (does not connect to WhatsApp).
export const whatsappLink = () => '#whatsapp';

// Social profile link (top bar + footer). Replace the placeholder with the page URL,
// e.g. 'https://www.instagram.com/yourpage'. Full https:// links open in a new tab.
export const socialLinks = {
  instagram: '#instagram',
};

export const contact = {
  phone: '+91 98765 43210',
  phoneHref: 'tel:+919876543210',
  email: 'support@assignment.com',
  whatsappHref: whatsappLink('I need help in assignment! Can you help me?'),
  promoCode: 'INSTANT25',
};

// Main menu. Links are [label, path]; paths are the same URLs as the original site.
// `primary` items show in the desktop navbar; every item shows in the side drawer.
export const navMenu = [
  {
    label: 'Services',
    primary: true,
    mega: [
      {
        title: 'Assignment Services',
        links: [
          ['Do My Assignment', '/do-my-assignment'],
          ['Write My Assignment', '/write-my-assignment'],
          ['Online Exam Help', '/online-exam-help'],
          ['Assignment Expert', '/assignment-expert'],
          ['Assignment Editing', '/assignment-editing-services'],
          ['Proofreading Service', '/assignment-proofreading-service'],
          ['Report Writing', '/report-writing'],
          ['Research Paper Help', '/research-paper-help'],
          ['Personal Statement', '/personal-statement-writing-service'],
        ],
      },
      {
        title: 'Essay Writing Help',
        to: '/essay-writing-help-India',
        links: [
          ['Essay Writing Help India', '/essay-writing-help-India'],
          ['Do My Essay', '/do-my-essay'],
          ['Online Essay Help', '/online-essay-help'],
          ['MBA Essay', '/mba-essay-writing-service'],
          ['Marketing Essay', '/marketing-essay-help'],
          ['Nursing Essay', '/nursing-essay-writing-service'],
          ['Business Essay', '/business-essay-writing-help'],
          ['Law Essay', '/law-essay-writing-help'],
        ],
      },
      {
        title: 'Dissertation Help',
        to: '/dissertation-help',
        links: [
          ['Dissertation Help', '/dissertation-help'],
          ['Write My Dissertation', '/write-my-dissertation'],
          ['PhD Dissertation', '/phd-dissertation-help'],
          ['Dissertation Proposal', '/dissertation-proposal-help'],
          ['Dissertation Structure', '/dissertation-structure'],
          ['Dissertation Format', '/dissertation-format'],
          ['Dissertation Topics', '/dissertation-topics'],
        ],
      },
      {
        title: 'Coursework Help',
        to: '/coursework-help',
        links: [
          ['Coursework Help', '/coursework-help'],
          ['Accounting Coursework', '/accounting-coursework-help'],
          ['Business Coursework', '/business-coursework-help'],
          ['Finance Coursework', '/finance-coursework-help'],
          ['Law Coursework', '/law-coursework-help'],
          ['Economics Coursework', '/economics-coursework-help'],
          ['Psychology Coursework', '/psychology-coursework-help'],
        ],
      },
      {
        title: 'Do My Homework',
        to: '/do-my-homework',
        links: [
          ['Do My Homework', '/do-my-homework'],
          ['Math Homework', '/math-homework-help'],
          ['Science Homework', '/science-homework-help'],
          ['Law Homework', '/law-homework-help'],
          ['Geometry Homework', '/geometry-homework-help'],
          ['English Homework', '/english-homework-help'],
          ['Primary Homework', '/primary-homework-help'],
        ],
      },
      {
        title: 'Case Study',
        to: '/case-study-help',
        links: [
          ['Case Study Help', '/case-study-help'],
          ['Apple', '/apple-case-study-help'],
          ['IKEA', '/ikea-case-study-help'],
          ["McDonald's", '/mcdonalds-case-study-help'],
          ['Zara', '/zara-case-study-help'],
          ['Nike', '/nike-case-study'],
          ['TESCO', '/tesco-case-study'],
          ['Tesla', '/tesla-case-study'],
        ],
      },
    ],
    // Quick links under the mega menu
    footer: [
      ['All Services', '/services'],
      ['All Subjects', '/assignment-subjects'],
      ['By Country', '/assignment-by-countries'],
      ['By City', '/assignment-by-cities'],
      ['US Services', '/us'],
    ],
  },
  {
    label: 'Resources',
    primary: true,
    links: [
      ['Free Samples', '/free-samples'],
      ['Answers', '/answers'],
      ['Referencing Guides', '/referencing'],
    ],
  },
  { label: 'Blogs', primary: true, to: '/blog' },
  {
    label: 'Academic Tools',
    primary: true,
    links: [
      ['All Tools', '/tools'],
      ['Paraphrasing Tool', '/paraphrasing-tool'],
      ['Grammar Checker', '/grammar-checker'],
      ['Plagiarism Checker', '/plagiarism-checker'],
      ['Essay Typer', '/essay-typer'],
      ['Dissertation Outline Generator', '/dissertation-outline-generator'],
      ['Dissertation Topic Generator', '/generate-dissertation-topics'],
      ['Thesis Statement Generator', '/thesis-statement-generator'],
      ['Referencing Tool', '/referencing'],
      ['AI Essay Writer', '/ai-essay-writer'],
      ['AI Humanizer', '/ai-humanizer'],
    ],
  },
  {
    label: 'Company',
    links: [
      ['About Us', '/about-us'],
      ['Why Choose Us', '/why-choose-us'],
      ['Vision & Mission', '/vision-and-mission'],
      ['Guarantees', '/guarantee'],
      ['How It Works', '/how-it-works'],
      ['FAQ', '/faq'],
      ['Offers', '/offers'],
      ['Download App', '/download-app'],
      ['Contact Us', '/contact-us'],
    ],
  },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Reviews', to: '/reviews' },
];

// Hero slider. `title` is [before, bold, after] so one word can be emphasised.
export const heroSlides = [
  {
    title: ['A clearer way to get ', 'assignment support', ''],
    sub: 'Start with your brief. See your options and estimated price before you decide.',
    points: [
      { icon: 'plag', strong: 'Brief-led', text: 'Support shaped around your task' },
      { icon: 'writer', strong: 'Subject-aware', text: 'Options for your area of study' },
      { icon: 'ai', strong: 'Clear pricing', text: 'Estimate before you continue' },
    ],
    image: '/images/hero-happy-student.webp',
    imageAlt: 'Happy student holding papers next to a laptop',
    badges: [
      { icon: 'check', text: 'Start with your brief' },
      { icon: 'file', text: 'See your estimate first' },
    ],
  },
  {
    title: ['Make sense of your ', 'next deadline', ''],
    sub: 'Choose the service, subject and turnaround that fit your assignment.',
    points: [
      { icon: 'clock', strong: 'Set a timeline', text: 'Choose from available deadlines' },
      { icon: 'revise', strong: 'Add context', text: 'Include your notes and instructions' },
      { icon: 'lock', strong: 'Stay informed', text: 'Follow your order in one place' },
    ],
    image: '/images/hero-library-girl.webp',
    imageAlt: 'Student writing notes in a library',
    badges: [
      { icon: 'grad', text: 'Choose your subject' },
      { icon: 'file', text: 'Add your requirements' },
    ],
  },
  {
    title: ['Good support starts with ', 'the right details', ''],
    sub: 'Share what you need and get a quote tailored to your choices.',
    points: [
      { icon: 'tag', strong: 'Your brief', text: 'Tell us what the task requires' },
      { icon: 'support', strong: 'Your choices', text: 'Pick service and deadline' },
      { icon: 'secure', strong: 'Your estimate', text: 'Review the price before ordering' },
    ],
    image: '/images/hero-students.webp',
    imageAlt: 'Two students working together on a laptop',
    badges: [
      { icon: 'gift', text: 'A quote based on your brief' },
      { icon: 'bolt', text: 'A simple next step' },
    ],
  },
];

// Scrolling "trusted by" strip under the hero.
export const universities = [
  'University of Cambridge',
  'University of Liverpool',
  'Durham University',
  'University of Greenwich',
  'University of Manchester',
  'University of Leeds',
  'University of Glasgow',
  'UCSI University',
  'University Canada West',
  'University of Canterbury',
  'Australian Catholic University',
  'Regent University',
];

// Poster cards that rotate inside the limited-time-offer popup.
export const offerCards = [
  {
    kicker: 'Exclusive',
    title: 'Library Membership',
    text: '10,000+ free samples & study guides',
    image: '/images/blog-reading.webp',
  },
  {
    kicker: 'Free',
    title: '$300 Wallet Balance',
    text: 'Use it on any assignment, essay or dissertation',
  },
  {
    kicker: 'Up to',
    title: '51% OFF',
    text: 'On your very first order',
    image: '/images/graduates.webp',
  },
];

// Right-edge "FLAT 35% OFF" sidebar (same offer structure as the original site).
export const sidebarOffer = {
  tab: 'FLAT 35% OFF',
  base: 'FLAT 25% OFF',
  extra: '+ Extra 10% OFF',
  perk: 'FREE PLAGIARISM REPORT',
  code: 'EXTRA10',
  note: 'Applicable on all orders',
  image: '/images/graduates.webp',
};

export const calculator = {
  basePrice: 762.08,
  discount: 0.25,
  services: [
    { label: 'Assignment Help', factor: 1 },
    { label: 'Essay Writing', factor: 1 },
    { label: 'Coursework Help', factor: 1.05 },
    { label: 'Homework Help', factor: 0.9 },
    { label: 'Dissertation Help', factor: 1.35 },
    { label: 'Thesis Writing', factor: 1.4 },
    { label: 'Case Study', factor: 1.1 },
    { label: 'Research Paper', factor: 1.2 },
    { label: 'Proofreading & Editing', factor: 0.6 },
  ],
  urgency: [
    { label: '10 Days', factor: 1 },
    { label: '7 Days', factor: 1.05 },
    { label: '5 Days', factor: 1.12 },
    { label: '3 Days', factor: 1.25 },
    { label: '2 Days', factor: 1.4 },
    { label: '24 Hours', factor: 1.6 },
    { label: '12 Hours', factor: 1.85 },
  ],
  maxPages: 30,
};

export const stats = [
  { value: 182532, suffix: '+', label: 'Delivered Orders' },
  { value: 60000, suffix: '+', label: 'Happy Clients' },
  { value: 4.8, suffix: '/5', label: 'Client Rating', decimals: 1 },
  { value: 4500, suffix: '+', label: 'Ph.D. Experts' },
];

export const writers = [
  {
    name: 'Mason Barton',
    rating: 4,
    orders: 298,
    subject: 'English Literature',
    bio: 'PhD in English with years of experience delivering assignments, essays and dissertations that meet strict India university standards.',
  },
  {
    name: 'Olivia Power',
    rating: 4,
    orders: 789,
    subject: 'Database Management',
    bio: 'A database management professional and part-time professor who turns complex technical briefs into clear, well-structured work.',
  },
  {
    name: 'Joe Roberts',
    rating: 3,
    orders: 650,
    subject: 'Computer Science',
    bio: 'Professor with a database management background, helping students with programming, IT and systems analysis tasks.',
  },
  {
    name: 'Emma Nelson',
    rating: 5,
    orders: 890,
    subject: 'Information Systems',
    bio: 'Holds a India university diploma in database management and is known for detailed, on-time, plagiarism-free submissions.',
  },
  {
    name: 'Billy Chambers',
    rating: 5,
    orders: 1500,
    subject: 'Creative Writing',
    bio: "Master's in creative writing who has served more than 1500 students with essays, reports and reflective writing.",
  },
  {
    name: 'Lara Price',
    rating: 5,
    orders: 610,
    subject: 'Nursing & Healthcare',
    bio: 'Nursing graduate with clinical experience who writes evidence-based care plans, reflections and case studies.',
  },
  {
    name: 'Toby Patel',
    rating: 4,
    orders: 540,
    subject: 'Finance & Accounting',
    bio: 'Chartered accountant specialising in financial analysis, accounting reports and corporate finance coursework.',
  },
];

export const modules = [
  'Marketing',
  'Accounting',
  'Management',
  'Business',
  'Law',
  'CRM',
  'Information Technology',
  'Culture',
  'Operation Management',
  'Travel & Tourism',
  'Political Science',
  'Business Environment',
  'Computer Architecture',
  'HR',
  'Database',
  'Nursing',
  'History',
  'Economics',
  'Finance',
  'MBA',
  'Psychology',
  'Statistics',
  'Public Economics',
  'Fashion',
  'Science',
  'English',
  'Biology',
  'Computer Science',
];

export const services = [
  {
    tab: 'Assignments',
    title: 'Assignment Writing Help',
    cta: 'Do My Assignment',
    to: '/do-my-assignment',
    service: 'Assignment Help',
    description:
      'From short reports to complex projects, our India subject specialists research, write and polish every assignment so it is ready to submit.',
    features: [
      'In-depth Research',
      'Flawless Writing',
      'Professional Editing',
      'Keen Proofreading',
      'Experienced Assistance',
      'Accurate Formatting',
    ],
  },
  {
    tab: 'Coursework',
    title: 'Coursework Writing Help',
    cta: 'Academic Assistance',
    to: '/coursework-help',
    service: 'Coursework Help',
    description:
      'Get structured, original coursework that follows your module guidelines, marking rubric and referencing style.',
    features: [
      'Zero Plagiarism',
      'Full Privacy',
      'Complete Authenticity',
      'Purely Informative',
      'Customised Assistance',
      'Cyber-crime Safe',
    ],
  },
  {
    tab: 'Essay',
    title: 'Essay Writing Help',
    cta: 'Write My Essay',
    to: '/essay-writing-help-India',
    service: 'Essay Writing',
    description:
      'Persuasive arguments, clear structure and solid evidence. Our essay experts handle every type of essay at every academic level.',
    features: [
      'Narrative',
      'Expository',
      'Descriptive',
      'Exploratory',
      'Compare and Contrast',
      'Illustrative',
    ],
  },
  {
    tab: 'Dissertation',
    title: 'Dissertation Writing Help',
    cta: 'Get Dissertation Help',
    to: '/dissertation-help',
    service: 'Dissertation Help',
    description:
      'Chapter-by-chapter support from proposal to final draft, written by Ph.D. holders who know what examiners look for.',
    features: [
      'Title Page',
      'Acknowledgement',
      'Table of Content',
      'References',
      'Appendix',
      'Bibliography',
    ],
  },
  {
    tab: 'Homework',
    title: 'Homework Writing Help',
    cta: 'Do My Homework',
    to: '/do-my-homework',
    service: 'Homework Help',
    description:
      'Quick, accurate homework solutions with step-by-step explanations so you understand the work as well as submit it.',
    features: [
      'Topic Selection',
      'In-depth Research',
      'Outline Drafting',
      'Flawless Writing',
      'Keen Editing',
      'A1 Proofreading',
    ],
  },
];

// "How it works" steps. Each step plays its own short looping video (public/videos).
export const steps = [
  {
    title: 'Share Your Requirements',
    text: 'Upload your assignment details, university guidelines and any instructions from your tutor. Our experts review everything carefully before they start.',
    video: '/videos/step-1-requirements.mp4',
    poster: '/videos/step-1-requirements.webp',
  },
  {
    title: 'Place Your Order',
    text: 'Get an instant quote and confirm your order with a quick, 100% secure payment. Your writer starts work as soon as it is confirmed.',
    video: '/videos/step-2-payment.mp4',
    poster: '/videos/step-2-payment.webp',
  },
  {
    title: 'Receive Your Assignment',
    text: 'Get the finished work delivered straight to your inbox, or download it any time from your dashboard — on time, every time.',
    video: '/videos/step-3-delivered.mp4',
    poster: '/videos/step-3-delivered.webp',
  },
];

export const guarantees = [
  {
    title: 'Affordable Prices',
    text: 'Student-friendly pricing with seasonal offers and up to 51% off on your first order.',
    icon: 'price',
  },
  {
    title: 'Timely Submission',
    text: 'We plan every order around your deadline, so your work arrives on time, every time.',
    icon: 'clock',
  },
  {
    title: '24/7 Customer Support',
    text: 'Reach us by call, email or WhatsApp any time of the day, including weekends.',
    icon: 'support',
  },
  {
    title: '100% Privacy',
    text: 'Your personal details and documents stay confidential and are never shared.',
    icon: 'lock',
  },
];

export const tools = [
  { title: 'Paraphrasing Tool', text: 'Rewrite sentences in fresh words while keeping the meaning.', icon: 'para', to: '/paraphrasing-tool' },
  { title: 'Plagiarism Tool', text: 'Scan your work for copied or unoriginal passages before you submit.', icon: 'plag', to: '/plagiarism-checker' },
  { title: 'Essay Typer Tool', text: 'Generate a quick essay draft on any topic in seconds.', icon: 'essay', to: '/essay-typer' },
  { title: 'Grammar Checker', text: 'Fix grammar, spelling and punctuation mistakes instantly.', icon: 'grammar', to: '/grammar-checker' },
  { title: 'Thesis Tool', text: 'Create a strong, focused thesis statement for your paper.', icon: 'thesis', to: '/thesis-statement-generator' },
  { title: 'Dissertation Tool', text: 'Build a clear chapter-wise outline for your dissertation.', icon: 'diss', to: '/dissertation-outline-generator' },
  { title: 'Referencing Tool', text: 'Cite sources in APA, MLA, Harvard, Chicago, Oxford and more.', icon: 'ref', to: '/referencing' },
];

export const samples = [
  { slug: 'accounting-dissertation-example', type: 'Dissertation Examples', subject: 'Accounting', topic: 'IFRS 16 and lease reporting in India retail', pages: 9, words: 2221, downloads: 1266 },
  { slug: 'innovation-and-commercialisation-case-study', type: 'Case Study Examples', subject: 'Innovation and Commercialisation', topic: 'Bringing a health-tech product to market', pages: 23, words: 4637, downloads: 650 },
  { slug: 'accounting-coursework-example', type: 'Coursework Examples', subject: 'Accounting', topic: 'Budgeting and variance analysis', pages: 14, words: 3418, downloads: 12548 },
  { slug: 'research-methodologies-assignment-example', type: 'Examples of Assignment', subject: 'Research Methodologies', topic: 'Choosing between qualitative and quantitative methods', pages: 9, words: 2223, downloads: 2140 },
  { slug: 'accounting-essay-example', type: 'Essay Examples', subject: 'Accounting', topic: 'The role of ethics in financial reporting', pages: 23, words: 5807, downloads: 970 },
  { slug: 'business-thesis-example', type: 'Thesis Examples', subject: 'Business', topic: 'Remote work and employee productivity', pages: 12, words: 3096, downloads: 25701 },
];

export const testimonials = [
  {
    name: 'Zoya',
    location: 'India',
    rating: 5,
    text: 'My marketing assignment was delivered two days early and the writer followed every point in my brief. I got a distinction!',
  },
  {
    name: 'George Thomas',
    location: 'San Francisco, USA',
    rating: 5,
    text: 'Support answered at 2 AM and helped me with a last-minute finance report. Clear, well-referenced and completely original.',
  },
  {
    name: 'Arlene Lloyd',
    location: 'Liverpool, India',
    rating: 4,
    text: 'The dissertation chapter was well researched and the revisions were quick. Great value with the first-order discount.',
  },
  {
    name: 'Alice',
    location: 'New York, USA',
    rating: 5,
    text: 'I was worried about AI content, but the essay came with a plagiarism report and read like it was written by a real expert.',
  },
  {
    name: 'Priya Sharma',
    location: 'Manchester, India',
    rating: 5,
    text: 'The nursing case study followed the exact marking rubric. My writer even explained the references so I could defend it in class.',
  },
  {
    name: 'Daniel Okafor',
    location: 'Leeds, India',
    rating: 4,
    text: 'Quick replies on WhatsApp and a well-structured accounting report. The price calculator quote was exactly what I paid.',
  },
];

// `slug` matches the original site's blog URLs (/blog/<slug>).
export const blogs = [
  {
    slug: 'research-paper-topics',
    title: 'Research Paper Topics for College Students (2026)',
    tag: 'Research',
    date: '18 Nov 2026',
    read: '9 min',
    views: 1240,
    image: '/images/blog-reading.webp',
  },
  {
    slug: 'essay-writing/informative-essay-topics',
    title: '120+ Informative Essay Topics for Students',
    tag: 'Essay Writing',
    date: '12 Nov 2026',
    read: '11 min',
    views: 980,
    image: '/images/library-notes.webp',
  },
  {
    slug: 'compare-and-contrast-essays-topics-to-write',
    title: '120+ Compare and Contrast Essay Topics for Students (2026)',
    tag: 'Essay Writing',
    date: '05 Nov 2026',
    read: '10 min',
    views: 1532,
    image: '/images/blog-notebook.webp',
  },
  {
    slug: 'debate-topics-for-students',
    title: '80+ Debate Topics for Students in 2026',
    tag: 'Debate',
    date: '29 Oct 2026',
    read: '8 min',
    views: 2104,
    image: '/images/blog-team.webp',
  },
  {
    slug: 'essay-writing/how-to-write-a-reflective-essay',
    title: 'How to Write a Reflective Essay: A Step-by-Step Guide',
    tag: 'Essay Writing',
    date: '21 Oct 2026',
    read: '7 min',
    views: 3410,
    image: '/images/blog-pen.webp',
  },
];

export const faqs = [
  {
    q: 'Is Assignment Help Legal in India?',
    a: 'Yes. Using a professional service for guidance, model answers and reference material is legal. Use the work we deliver as a study aid in line with your university policy.',
  },
  {
    q: 'What Type of Services Do You Offer?',
    a: 'We help with assignments, essays, coursework, homework, dissertations, theses, case studies, research papers, proofreading and editing across 100+ subjects.',
  },
  {
    q: 'Do You Follow All University Guidelines?',
    a: 'Yes. Share your rubric and guidelines when you order and your writer will follow the required structure, word count and referencing style.',
  },
  {
    q: 'How Much Time Will You Need to Deliver My Work?',
    a: 'It depends on length and complexity. We deliver anywhere from a minimum of 48 hours to a maximum of 30 days, and urgent orders can be arranged.',
  },
  {
    q: 'How to Get Help with Assignments?',
    a: 'Fill in the order form or price calculator, upload your files, make a secure payment and track progress from your dashboard.',
  },
  {
    q: 'Is My Identity Safe with You?',
    a: 'Absolutely. We never share your personal details or documents with third parties, and all payments are processed through secure gateways.',
  },
  {
    q: 'Where Can I Get Help with My Assignment?',
    a: 'Right here. Our experts are available 24/7 by phone, email and WhatsApp, and you can place an order online at any time.',
  },
  {
    q: 'Is Using Assignment Help Considered Plagiarism?',
    a: 'Every piece is written from scratch and checked for plagiarism. Use it as a reference and always follow your institution’s academic integrity rules.',
  },
  {
    q: 'Will You Reuse My Assignments?',
    a: 'No. Your work is written only for you and is never resold, reused or published.',
  },
  {
    q: 'Can I Directly Share My Details with the Writers?',
    a: 'Yes. You can message your assigned writer through your dashboard to share extra details or ask questions.',
  },
  {
    q: 'Can ChatGPT Do My Assignment?',
    a: 'AI tools can produce generic text, but they often miss module-specific requirements and can be flagged by AI detectors. Our writers produce human-written, AI-free work.',
  },
  {
    q: 'How Much Does an Assignment Cost in India?',
    a: 'Prices usually range from £5 to £10 per page (250 words), depending on subject, academic level and deadline.',
  },
];

// Footer links are [label, path].
export const footer = {
  topSearches: [
    ['Do My Assignment', '/do-my-assignment'],
    ['Essay Writing Services', '/essay-writing-help-India'],
    ['College Assignment', '/college-assignment-service'],
    ['Do My Homework', '/do-my-homework'],
    ['Dissertation Writing Services', '/best-dissertation-writing-services'],
    ['Write My Assignment', '/write-my-assignment'],
    ['Coursework Help', '/coursework-help'],
    ['Thesis Help', '/thesis-help'],
  ],
  columns: [
    {
      title: 'Company',
      links: [
        ['About Us', '/about-us'],
        ['Reviews', '/reviews'],
        ['Contact Us', '/contact-us'],
        ['Blogs', '/blog'],
        ['Experts', '/writers'],
        ['Samples', '/free-samples'],
      ],
    },
    {
      title: 'Assignment by Countries',
      links: [
        ['United States', '/us'],
        ['Malaysia', '/my'],
        ['Canada', '/ca'],
        ['New Zealand', '/nz'],
        ['Singapore', '/sg'],
        ['United Arab Emirates', '/uae'],
      ],
    },
    {
      title: 'Let Us Help You',
      links: [
        ['Refund Policy', '/refund-policy'],
        ['Cancellation Policy', '/cancellation-policy'],
        ['Terms & Conditions', '/terms-conditions'],
        ['Privacy Policy', '/privacy-policy'],
        ['Fair Usage Policy', '/fair-usage-policy'],
        ['Sitemap', '/sitemap'],
      ],
    },
  ],
};
