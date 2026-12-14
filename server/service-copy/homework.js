// Do My Homework: hand-written copy for each page in the Services menu (design "homework").
// Every worked example has been checked by hand.
export const HOMEWORK_COPY = {
  'do-my-homework': {
    lead: 'Step-by-step homework help with every method explained, so you can solve the next question on your own.',
    intro: [
      'Homework is practice, and practice only works if you understand the method. Our tutors solve your questions step by step, explain why each step works and point out the common mistakes, so the next problem set feels easier.',
      'We help with maths, science, English, law and more, from secondary school to university, and can work through a whole problem set or just the questions you are stuck on.',
    ],
    example: {
      subject: 'Percentages',
      question: 'A jacket costs £80. It is reduced by 15% in a sale. What is the sale price?',
      steps: ['Find 15% of £80: 0.15 × 80 = 12', 'Subtract the discount from the original price: 80 − 12 = 68'],
      answer: 'The sale price is £68.',
    },
    topicsTitle: 'Subjects we help with',
    topics: ['Maths', 'Physics', 'Chemistry', 'Biology', 'English', 'Law', 'Economics', 'Computer science'],
    tips: [
      { title: 'Try it first', text: 'Attempt each question before asking for help, so you know exactly where you got stuck.' },
      { title: 'Rework the method', text: 'Use a solved example on a fresh question to check you can do it alone.' },
      { title: 'Keep a mistakes list', text: 'Note each error you make; most students repeat the same two or three.' },
    ],
    faqs: [
      { q: 'Do you just give answers?', a: 'No. Every solution shows the full working and an explanation of the method.' },
      { q: 'Can you help with only part of a problem set?', a: 'Yes. Tell us which questions you are stuck on and we will focus on those.' },
      { q: 'Which levels do you cover?', a: 'From secondary school (GCSE and A level) to university modules.' },
    ],
  },

  'math-homework-help': {
    lead: 'Maths homework solved step by step, from algebra and trigonometry to calculus and statistics, with each method explained.',
    intro: [
      'In maths, one missed step can make the whole answer wrong. Our maths tutors write out every line of working, name the rule used at each step and check answers by substitution or estimation where possible.',
      'We cover school and university maths, including algebra, geometry, calculus, linear algebra, probability and statistics, and can typeset solutions neatly when you need them.',
    ],
    example: {
      subject: 'Quadratic equations',
      question: 'Solve x² − 5x + 6 = 0.',
      steps: ['Find two numbers that multiply to 6 and add to −5: −2 and −3', 'Factorise: (x − 2)(x − 3) = 0', 'Set each bracket equal to zero: x − 2 = 0 or x − 3 = 0'],
      answer: 'x = 2 or x = 3. Check: 4 − 10 + 6 = 0 and 9 − 15 + 6 = 0.',
    },
    topicsTitle: 'Maths topics we cover',
    topics: ['Algebra', 'Trigonometry', 'Calculus', 'Linear algebra', 'Probability', 'Statistics', 'Differential equations', 'Discrete maths'],
    tips: [
      { title: 'Write every line', text: 'Skipped steps are the most common source of lost method marks.' },
      { title: 'Check by substituting', text: 'Put your answer back into the original equation.' },
      { title: 'Estimate first', text: 'A rough estimate shows when an answer is clearly wrong.' },
    ],
    faqs: [
      { q: 'Can you help with calculus?', a: 'Yes, including differentiation, integration, limits and differential equations.' },
      { q: 'Do you use LaTeX?', a: 'Yes, for neatly typeset solutions when you ask for them.' },
      { q: 'Can you explain statistics homework?', a: 'Yes, including probability, hypothesis tests and regression, with the reasoning behind each test.' },
    ],
  },

  'science-homework-help': {
    lead: 'Physics, chemistry and biology homework explained clearly, with correct units, labelled diagrams and the science behind each answer.',
    intro: [
      'Science homework mixes calculation with explanation. Our science tutors show the equation used, substitute the values with units and then explain the principle in words, because exam mark schemes reward both.',
      'We cover physics, chemistry and biology at school and university level, including practical write-ups, graph work and data analysis.',
    ],
    example: {
      subject: 'Physics: average speed',
      question: 'A cyclist travels 12 km in 40 minutes. What is the average speed in km/h?',
      steps: ['Convert the time to hours: 40 ÷ 60 = 2/3 h', 'Use speed = distance ÷ time: 12 ÷ 2/3', 'Dividing by 2/3 is multiplying by 3/2: 12 × 3/2 = 18'],
      answer: 'The average speed is 18 km/h.',
    },
    topicsTitle: 'Science topics we cover',
    topics: ['Mechanics', 'Electricity', 'Waves', 'Organic chemistry', 'Moles and equations', 'Cell biology', 'Genetics', 'Ecology'],
    tips: [
      { title: 'Always write units', text: 'Units are part of the answer and carry marks.' },
      { title: 'Equation first', text: 'Write the equation before substituting any values.' },
      { title: "Explain the 'why'", text: 'Link each calculation to the scientific principle behind it.' },
    ],
    faqs: [
      { q: 'Do you help with practical write-ups?', a: 'Yes, including the method, results tables, graphs and an evaluation of errors.' },
      { q: 'Can you draw diagrams?', a: 'Yes, labelled diagrams for biology, chemical structures and physics circuits.' },
      { q: 'Which levels do you cover?', a: 'GCSE, A level and university science modules.' },
    ],
  },

  'law-homework-help': {
    lead: 'Law homework help with short answers, case summaries and problem questions explained clearly.',
    intro: [
      'Law homework often means short tasks: summarising a case, explaining a legal principle or working through a short problem. Our law tutors keep answers precise, cite the authority for each point and explain how the principle applies in practice.',
      'It is a good way to build the habits that matter in longer coursework and exams: finding the ratio of a case, using the correct legal terms and citing sources properly.',
    ],
    example: {
      subject: 'Contract law',
      question: 'In a shop, is a price label on a product an offer?',
      steps: [
        'Identify the rule: goods displayed with prices are usually an invitation to treat, not an offer',
        'Authority: Pharmaceutical Society of Great Britain v Boots Cash Chemists (1953)',
        'Apply it: the customer makes the offer at the till, which the shop may accept or refuse',
      ],
      answer: "No. The label is an invitation to treat; a contract is formed when the shop accepts the customer's offer at the till.",
    },
    topicsTitle: 'Law topics we cover',
    topics: ['Contract', 'Tort', 'Criminal law', 'Constitutional law', 'Land law', 'Equity and trusts', 'Legal skills', 'The English legal system'],
    tips: [
      { title: 'Find the ratio', text: 'Identify the legal principle a case decided, not just its story.' },
      { title: 'Cite as you go', text: 'Put the authority next to each point to save time later.' },
      { title: 'Use IRAC', text: 'Issue, rule, application, conclusion keeps short answers focused.' },
    ],
    faqs: [
      { q: 'Can you summarise a case for me?', a: 'Yes, with the facts, the decision, the reasoning (the ratio) and why the case matters.' },
      { q: 'Do you cite cases in OSCOLA?', a: 'Yes, in OSCOLA format unless your course asks for something else.' },
      { q: 'Is this suitable for A level law?', a: 'Yes. We cover A level, foundation and undergraduate law.' },
    ],
  },

  'geometry-homework-help': {
    lead: 'Geometry homework with clear diagrams, the right theorem for each step and full reasoning, from angles to coordinate geometry.',
    intro: [
      'Geometry is about reasoning as much as calculating. Our tutors draw a labelled diagram first, name the theorem or rule used at each step and write the argument in the order a marker expects, which matters most in proofs.',
      'We help with angles, triangles, circles, area and volume, transformations, coordinate geometry, vectors and formal proofs.',
    ],
    example: {
      subject: "Pythagoras' theorem",
      question: 'A right-angled triangle has shorter sides of 6 cm and 8 cm. Find the hypotenuse.',
      steps: ['Use a² + b² = c²: 6² + 8² = c²', '36 + 64 = 100, so c² = 100', 'Take the square root: c = 10'],
      answer: 'The hypotenuse is 10 cm.',
    },
    topicsTitle: 'Geometry topics we cover',
    topics: ['Angles and parallel lines', 'Triangles and congruence', 'Circle theorems', 'Area and volume', 'Transformations', 'Coordinate geometry', 'Vectors', 'Geometric proof'],
    tips: [
      { title: 'Draw it first', text: 'A labelled sketch shows which theorem applies.' },
      { title: 'Name the rule', text: "Write the reason next to each step, such as 'angles on a straight line add up to 180°'." },
      { title: 'Check the units', text: 'Areas are in square units and volumes in cubic units.' },
    ],
    faqs: [
      { q: 'Do you include diagrams?', a: 'Yes. Solutions include a labelled diagram wherever it helps.' },
      { q: 'Can you help with geometric proofs?', a: 'Yes, written step by step with a reason for each statement.' },
      { q: 'Do you cover circle theorems?', a: 'Yes, including angles in a semicircle, cyclic quadrilaterals and tangents.' },
    ],
  },

  'english-homework-help': {
    lead: 'English homework help with reading, writing and language analysis, explained so your own writing improves.',
    intro: [
      'English homework asks you to read closely and write precisely. Our English tutors help you analyse language and structure in texts, plan essays with clear paragraphs and improve your grammar, vocabulary and punctuation.',
      'We support English language and literature from secondary school to university, including set texts, creative writing and grammar exercises.',
    ],
    example: {
      subject: 'Language analysis',
      question: 'How does the phrase "the wind howled" create atmosphere?',
      steps: [
        "Identify the technique: personification, giving the wind an animal's or person's action",
        "Explain the effect: 'howled' suggests pain or danger and sounds loud and unsettling",
        'Link to the text: it builds a sense of threat before the main event',
      ],
      answer: 'The personification makes the wind seem alive and hostile, creating a tense, threatening atmosphere.',
    },
    topicsTitle: 'English topics we cover',
    topics: ['Language analysis', 'Poetry', 'Set texts', 'Creative writing', 'Grammar and punctuation', 'Essay planning', 'Spoken language', 'Comprehension'],
    tips: [
      { title: 'Use PEE', text: 'Point, evidence, explain keeps analytical paragraphs focused.' },
      { title: 'Quote briefly', text: 'Short, embedded quotations are easier to analyse.' },
      { title: 'Read it aloud', text: 'Reading your writing aloud catches clumsy sentences.' },
    ],
    faqs: [
      { q: 'Can you help with set texts?', a: 'Yes, including themes, characters, context and key quotations.' },
      { q: 'Do you help with creative writing?', a: 'Yes, with feedback on structure, description and technique.' },
      { q: 'Can you correct my grammar?', a: 'Yes. We explain each correction so you can avoid the same mistake next time.' },
    ],
  },

  'primary-homework-help': {
    lead: 'Friendly homework help for primary school children, with simple explanations parents can follow too.',
    intro: [
      'Primary homework is about building confidence. Our tutors explain topics in simple steps, using pictures and everyday examples, so children understand the method rather than just the answer. Explanations are written so parents can follow along and help at home.',
      'We cover reading, spelling, grammar, times tables, fractions and topic work, following the primary national curriculum in England. A parent or carer places the order and manages the account.',
    ],
    example: {
      subject: 'Fractions',
      question: 'What is 3/4 of 20?',
      steps: ['Divide by the bottom number: 20 ÷ 4 = 5', 'Multiply by the top number: 5 × 3 = 15'],
      answer: '3/4 of 20 is 15.',
    },
    topicsTitle: 'Primary topics we cover',
    topics: ['Reading', 'Phonics and spelling', 'Grammar', 'Times tables', 'Fractions', 'Shapes', 'Science topics', 'History projects'],
    tips: [
      { title: 'Little and often', text: 'Ten minutes a day works better than one long session.' },
      { title: 'Use real objects', text: 'Coins, fruit and toys make maths easier to picture.' },
      { title: 'Praise the effort', text: 'Encourage trying and checking, not just right answers.' },
    ],
    faqs: [
      { q: 'Who can order primary homework help?', a: 'A parent or carer places the order and manages the account.' },
      { q: 'Do you follow the national curriculum?', a: 'Yes, the primary national curriculum in England, Key Stages 1 and 2.' },
      { q: 'Are the explanations suitable for children?', a: 'Yes. They use simple language, step-by-step methods and pictures where they help.' },
    ],
  },
};
