// Academic tools (POST /api/tools/:tool): rule- and template-based text helpers that run on the server.
// The plagiarism checker needs a real plagiarism database, so it is not offered here.
import { ApiError } from '../src/api/errors.js';
import { seededRandom, pickOne, wordCount } from '../src/lib/format.js';

const keepCase = (source, word) =>
  source[0] === source[0].toUpperCase() ? word.charAt(0).toUpperCase() + word.slice(1) : word;

function replaceWords(text, map) {
  let changed = 0;
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);
  const re = new RegExp(`\\b(${keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi');
  const out = text.replace(re, (m) => {
    changed++;
    return keepCase(m, map[m.toLowerCase()]);
  });
  return { text: out, changed };
}

const FORMAL = {
  'show': 'demonstrate', 'shows': 'demonstrates', 'use': 'utilise', 'uses': 'utilises', 'help': 'assist', 'helps': 'assists',
  'get': 'obtain', 'gets': 'obtains', 'big': 'substantial', 'many': 'numerous', 'important': 'significant', 'because': 'since',
  'also': 'additionally', 'but': 'however', 'so': 'therefore', 'think': 'consider', 'need': 'require', 'needs': 'requires',
  'start': 'commence', 'enough': 'sufficient', 'about': 'approximately', 'find out': 'determine', 'look at': 'examine',
  'make sure': 'ensure', 'a lot of': 'a considerable amount of', 'good': 'favourable', 'bad': 'adverse', 'try': 'attempt',
};
const STANDARD = {
  'show': 'indicate', 'shows': 'indicates', 'important': 'key', 'use': 'apply', 'many': 'several', 'big': 'large',
  'because': 'as', 'also': 'as well', 'help': 'support', 'helps': 'supports', 'think': 'believe', 'need': 'have to',
  'get': 'gain', 'start': 'begin', 'look at': 'review', 'find out': 'discover', 'make sure': 'ensure', 'a lot of': 'plenty of',
  'very': 'highly', 'change': 'shift', 'changes': 'shifts', 'problem': 'issue', 'problems': 'issues', 'result': 'outcome',
};
const SIMPLE = {
  'utilise': 'use', 'utilize': 'use', 'demonstrate': 'show', 'demonstrates': 'shows', 'approximately': 'about',
  'commence': 'start', 'subsequently': 'later', 'numerous': 'many', 'sufficient': 'enough', 'therefore': 'so',
  'however': 'but', 'additionally': 'also', 'consequently': 'so', 'facilitate': 'help', 'obtain': 'get',
  'require': 'need', 'requires': 'needs', 'significant': 'important', 'endeavour': 'try', 'in order to': 'to',
};

function paraphrase({ text = '', mode = 'Standard' }) {
  const map = mode === 'Formal' ? FORMAL : mode === 'Simple' ? SIMPLE : STANDARD;
  const { text: out, changed } = replaceWords(text, map);
  return { text: out, note: `${changed} word${changed === 1 ? '' : 's'} rephrased.` };
}

const MISSPELLINGS = {
  recieve: 'receive', seperate: 'separate', definately: 'definitely', occured: 'occurred', untill: 'until', wich: 'which',
  alot: 'a lot', teh: 'the', thier: 'their', beleive: 'believe', accomodate: 'accommodate', acheive: 'achieve',
  adress: 'address', arguement: 'argument', begining: 'beginning', calender: 'calendar', comming: 'coming',
  existance: 'existence', goverment: 'government', independant: 'independent', occurence: 'occurrence',
  publically: 'publicly', refered: 'referred', sucess: 'success', tommorow: 'tomorrow', truely: 'truly', wierd: 'weird',
  writting: 'writing', enviroment: 'environment', knowlege: 'knowledge', neccessary: 'necessary', occassion: 'occasion',
  posession: 'possession', recomend: 'recommend', responsability: 'responsibility', sentance: 'sentence',
  becuase: 'because', alright: 'all right', foward: 'forward', grammer: 'grammar', libary: 'library', persue: 'pursue',
};

function grammarCheck({ text = '' }) {
  const issues = [];
  const add = (index, length, original, suggestion, message) => issues.push({ index, length, original, suggestion, message });
  let m;
  const misspell = /\b[a-z]+\b/gi;
  while ((m = misspell.exec(text))) {
    const fix = MISSPELLINGS[m[0].toLowerCase()];
    if (fix) add(m.index, m[0].length, m[0], keepCase(m[0], fix), 'Possible spelling mistake');
  }
  const repeated = /\b(\w+)\s+\1\b/gi;
  while ((m = repeated.exec(text))) add(m.index, m[0].length, m[0], m[1], 'Repeated word');
  const loneI = /(^|\s)i(?=\s|')/g;
  while ((m = loneI.exec(text))) add(m.index + m[1].length, 1, 'i', 'I', 'The pronoun "I" is always capitalised');
  const couldOf = /\b(could|should|would|must) of\b/gi;
  while ((m = couldOf.exec(text))) add(m.index, m[0].length, m[0], `${m[1]} have`, `Use "${m[1]} have", not "${m[1]} of"`);
  const lowerStart = /([.!?]\s+)([a-z])/g;
  while ((m = lowerStart.exec(text))) add(m.index + m[1].length, 1, m[2], m[2].toUpperCase(), 'Start a sentence with a capital letter');
  const spaceAfter = /([,;:])([A-Za-z])/g;
  while ((m = spaceAfter.exec(text))) add(m.index, 2, m[0], `${m[1]} ${m[2]}`, 'Add a space after punctuation');
  const doubleSpace = / {2,}/g;
  while ((m = doubleSpace.exec(text))) add(m.index, m[0].length, m[0], ' ', 'Remove extra spaces');

  issues.sort((a, b) => a.index - b.index);
  // Apply non-overlapping fixes from the end so indexes stay valid.
  let corrected = text;
  let lastStart = Infinity;
  [...issues].reverse().forEach((i) => {
    if (i.index + i.length <= lastStart) {
      corrected = corrected.slice(0, i.index) + i.suggestion + corrected.slice(i.index + i.length);
      lastStart = i.index;
    }
  });
  return { issues, corrected, words: wordCount(text) };
}

function essayParagraphs(topic, type = 'Expository', paragraphs = 5) {
  const t = topic.trim();
  const lower = t.toLowerCase();
  const rand = seededRandom(lower + type);
  const stance =
    type === 'Argumentative' || type === 'Persuasive'
      ? `This essay argues that ${lower} deserves serious attention from policymakers, educators and individuals alike.`
      : `This essay explains what ${lower} involves, why it matters and what the evidence shows.`;
  const bodies = [
    `To understand ${lower}, it is useful to begin with its background. Over the past decade, researchers have paid increasing attention to the topic, and recent studies suggest that its effects reach far beyond what was first assumed.`,
    `One of the most important aspects of ${lower} is its impact on people's daily lives. Evidence from surveys and case studies shows clear benefits as well as real risks, which is why a balanced view is essential.`,
    `Another key factor is the role of institutions. Governments, universities and businesses all shape how ${lower} develops, and their decisions can either reduce or increase its negative consequences.`,
    `Critics raise valid concerns, arguing that the evidence on ${lower} is still mixed. However, when the strongest studies are compared, a consistent pattern emerges that supports a more careful and informed approach.`,
    `Looking ahead, ${lower} is likely to become even more significant. Practical steps, such as better education, clearer guidelines and further research, will help society respond effectively.`,
  ];
  const bodyCount = Math.max(1, paragraphs - 2);
  const chosen = bodies.slice(0, bodyCount);
  if (type === 'Narrative') {
    chosen[0] = `I first became interested in ${lower} a few years ago, when an experience made me see the issue in a completely new way.`;
  }
  return [
    `${pickOne(rand, ['Few topics generate as much discussion as', 'In recent years, attention has turned to', 'An issue that affects many people today is'])} ${lower}. ${stance}`,
    ...chosen,
    `In conclusion, ${lower} is a complex issue with wide-reaching effects. By weighing the evidence carefully, it becomes clear that a thoughtful, well-informed response offers the best way forward.`,
  ];
}

function essayTyper({ topic = '' }) {
  if (!topic.trim()) throw new ApiError('Please enter a topic.', 400);
  return { title: topic.trim(), text: essayParagraphs(topic, 'Expository', 5).join('\n\n') };
}

function aiEssay({ topic = '', type = 'Argumentative', words = '500' }) {
  if (!topic.trim()) throw new ApiError('Please enter a topic.', 400);
  const paragraphs = Math.min(7, Math.max(3, Math.round(Number(words) / 110)));
  return { title: topic.trim(), text: essayParagraphs(topic, type, paragraphs).join('\n\n') };
}

function dissertationOutline({ topic = '', level = 'Undergraduate' }) {
  if (!topic.trim()) throw new ApiError('Please enter a topic.', 400);
  const t = topic.trim();
  const words = { Undergraduate: 10000, "Master's": 15000, PhD: 80000 }[level] || 10000;
  const pct = (p) => `about ${Math.round((words * p) / 100).toLocaleString('en-GB')} words`;
  return {
    title: t,
    chapters: [
      { title: 'Chapter 1: Introduction', length: pct(10), points: ['Background to the study', `Problem statement: why ${t.toLowerCase()} matters`, 'Aim, objectives and research questions', 'Significance and structure of the dissertation'] },
      { title: 'Chapter 2: Literature Review', length: pct(25), points: ['Key concepts and definitions', 'Main theories and models', 'Themes and debates in recent research', 'Research gap'] },
      { title: 'Chapter 3: Methodology', length: pct(15), points: ['Research philosophy and approach', 'Research design and data collection', 'Sampling and participants', 'Data analysis, ethics and limitations'] },
      { title: 'Chapter 4: Findings and Analysis', length: pct(25), points: ['Presentation of results', 'Analysis against each research question', 'Tables, figures and themes'] },
      { title: 'Chapter 5: Discussion', length: pct(15), points: ['Findings compared with the literature', 'Implications for theory and practice'] },
      { title: 'Chapter 6: Conclusion and Recommendations', length: pct(10), points: ['Summary of key findings', 'Recommendations', 'Limitations and future research'] },
    ],
  };
}

const TOPIC_IDEAS = [
  (s, k) => `The impact of ${k || 'digital transformation'} on ${s} in the UK`,
  (s, k) => `${k ? `${k[0].toUpperCase()}${k.slice(1)}` : 'Sustainability'} and ${s}: challenges and opportunities after 2020`,
  (s) => `A comparative study of ${s} in the UK and India`,
  (s) => `How small and medium-sized businesses approach ${s}`,
  (s, k) => `Stakeholder perceptions of ${k || 'ethics'} in ${s}`,
  (s) => `The role of artificial intelligence in the future of ${s}`,
  (s) => `Evaluating government policy on ${s}: a critical review`,
  (s, k) => `${k ? `Measuring ${k} in` : 'Measuring success in'} ${s}: a mixed-methods study`,
  (s) => `Gen Z attitudes towards ${s}: a survey-based study`,
  (s) => `Lessons from the COVID-19 pandemic for ${s}`,
];

function dissertationTopics({ subject = '', keyword = '' }) {
  if (!subject) throw new ApiError('Please choose a subject.', 400);
  const s = subject.toLowerCase();
  const k = keyword.trim().toLowerCase();
  return { items: TOPIC_IDEAS.map((f) => f(s, k)) };
}

function thesisStatement({ topic = '', position = 'Argue for', reasons = '' }) {
  const t = topic.trim();
  const list = String(reasons).split(/\n|;/).map((r) => r.trim()).filter(Boolean).slice(0, 3);
  if (!t) throw new ApiError('Please enter a topic.', 400);
  if (!list.length) throw new ApiError('Please add at least one reason.', 400);
  const joined = list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
  const items =
    position === 'Explain'
      ? [
          `${t} can be understood through ${joined}.`,
          `To understand ${t.toLowerCase()}, it is necessary to examine ${joined}.`,
          `${t} is shaped by three key factors: ${joined}.`,
        ]
      : [
          `${t} ${position === 'Argue for' ? 'should be supported' : 'should be opposed'} because of ${joined}.`,
          `Because of ${joined}, ${t.toLowerCase()} ${position === 'Argue for' ? 'is beneficial and deserves wider adoption' : 'does more harm than good and should be reconsidered'}.`,
          `Although some disagree, ${t.toLowerCase()} ${position === 'Argue for' ? 'is the right approach' : 'is the wrong approach'}, as shown by ${joined}.`,
        ];
  return { topic: t, position, items };
}

const HUMAN = {
  'in conclusion,': 'All in all,', 'furthermore,': 'On top of that,', 'moreover,': "What's more,", 'additionally,': 'Also,',
  'it is important to note that': 'Keep in mind that', 'utilize': 'use', 'utilise': 'use', 'in order to': 'to',
  'a plethora of': 'lots of', 'it is evident that': 'Clearly,', 'numerous': 'many', 'commence': 'start',
  'do not': "don't", 'does not': "doesn't", 'it is': "it's", 'cannot': "can't", 'will not': "won't", 'they are': "they're",
};

function humanize({ text = '' }) {
  const { text: out, changed } = replaceWords(text, HUMAN);
  return { text: out, note: `${changed} phrase${changed === 1 ? '' : 's'} made more natural.` };
}

const TOOLS = {
  paraphrase,
  grammar: grammarCheck,
  'essay-typer': essayTyper,
  'dissertation-outline': dissertationOutline,
  'dissertation-topics': dissertationTopics,
  'thesis-statement': thesisStatement,
  'ai-essay': aiEssay,
  'ai-humanizer': humanize,
};

// Tools that need an external service; offered once one is connected.
export const UNAVAILABLE_TOOLS = { plagiarism: 'The plagiarism checker is not available yet. Every order includes a free plagiarism report.' };

export function runTool(name, input = {}) {
  if (UNAVAILABLE_TOOLS[name]) throw new ApiError(UNAVAILABLE_TOOLS[name], 503);
  const tool = TOOLS[name];
  if (!tool) throw new ApiError('Unknown tool.', 404);
  if ('text' in input && !String(input.text || '').trim()) throw new ApiError('Please paste some text first.', 400);
  return tool(input);
}
