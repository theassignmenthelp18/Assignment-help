// Hand-written copy for the service pages in the Services menu, one file per menu section.
// Each section has its own page design (see DESIGN_FOR_KIND in src/data/routes.js).
import { ASSIGNMENT_COPY } from './assignment.js';
import { ESSAY_COPY } from './essay.js';
import { DISSERTATION_COPY } from './dissertation.js';
import { COURSEWORK_COPY } from './coursework.js';
import { HOMEWORK_COPY } from './homework.js';
import { CASE_STUDY_COPY } from './case-study.js';

export const SERVICE_COPY = { ...ASSIGNMENT_COPY, ...ESSAY_COPY, ...DISSERTATION_COPY, ...COURSEWORK_COPY, ...HOMEWORK_COPY, ...CASE_STUDY_COPY };

/**
 * Pages of the same type that are not in the menu (yet) use their section's design with
 * general wording for the design's blocks. Their introduction and FAQs stay the general ones.
 */
export function defaultCopy(design, entry) {
  const topic = entry.topic || '';
  switch (design) {
    case 'assignment':
      return {
        points: ['Written from scratch to your brief', 'Specialists for every subject and level', 'Free changes within the revision period'],
        deliverables: [
          { title: 'Work to your brief', text: 'Every requirement in your instructions covered.' },
          { title: 'Cited sources', text: 'A reference list in the style your course uses.' },
          { title: 'Plagiarism check', text: 'A similarity check on the final file.' },
          { title: 'Messages with your writer', text: 'Questions answered in your dashboard.' },
        ],
        process: [
          { title: 'Tell us what you need', text: 'Share the task, deadline and any files.' },
          { title: 'Get matched', text: 'A specialist in your subject takes the order.' },
          { title: 'Stay updated', text: 'Follow progress from your dashboard.' },
          { title: 'Download and review', text: 'Receive the work and ask for changes if needed.' },
        ],
      };
    case 'essay':
      return {
        outline: [
          { part: 'Opening', text: 'Background and a clear answer to the question.' },
          { part: 'Main argument', text: 'Evidence-led paragraphs that build the case step by step.' },
          { part: 'Closing', text: 'A conclusion that returns to the question and draws it together.' },
        ],
        checks: ['A clear thesis statement', 'Evidence behind each claim', 'Consistent referencing', 'A final proofread before delivery'],
      };
    case 'dissertation':
      return {
        roadmapTitle: entry.kind === 'dissertation-topics' ? 'From topic idea to proposal' : 'Stages we can help with',
        roadmap:
          entry.kind === 'dissertation-topics'
            ? [
                { title: 'Shortlist', text: 'Pick two or three ideas that interest you.' },
                { title: 'Read around', text: 'Check what recent studies have already covered.' },
                { title: 'Narrow it down', text: 'Choose one question you can answer with your data.' },
                { title: 'Propose', text: 'Write the aims, method and timeline.' },
              ]
            : [
                { title: 'Topic and proposal', text: 'Choosing a focus and planning the study.' },
                { title: 'Reading and review', text: 'Building the literature review.' },
                { title: 'Method and data', text: 'Designing the study and collecting data.' },
                { title: 'Analysis', text: 'Making sense of the results.' },
                { title: 'Writing up', text: 'Discussion, conclusion and editing.' },
              ],
      };
    case 'coursework':
      return {
        rubric: [
          { criterion: 'Understanding', how: 'Concepts explained accurately for your level.' },
          { criterion: 'Analysis', how: 'Evaluation backed by evidence.' },
          { criterion: 'Sources', how: 'Credible, correctly cited references.' },
          { criterion: 'Presentation', how: 'Clear structure and formatting.' },
        ],
        deliverables: ['Work planned around your marking criteria', 'Cited sources in your required style', 'Changes within the revision period'],
      };
    case 'homework':
      return {
        tips: [
          { title: 'Show your working', text: 'Marks are often given for the method, not only the answer.' },
          { title: 'Check your answer', text: 'Reread the question and make sure you answered what was asked.' },
          { title: 'Ask early', text: 'Questions are easier to fix before the deadline gets close.' },
        ],
      };
    case 'case-study':
      return {
        frameworks: [
          { name: 'SWOT', text: `The main strengths, weaknesses, opportunities and threats${topic ? ` for ${topic}` : ''}.` },
          { name: 'PESTLE', text: 'External pressures from politics, the economy, society, technology, law and the environment.' },
          { name: "Porter's Five Forces", text: 'How competitive the industry is and where pressure comes from.' },
        ],
        questionsTitle: topic ? `Questions a ${topic} case study can answer` : 'Questions a case study can answer',
        questions: [
          `What is the main challenge facing ${topic || 'the organisation'}?`,
          `How does ${topic || 'the organisation'} compete in its market?`,
          'Which strategic option is best, and why?',
        ],
      };
    default:
      return {};
  }
}
