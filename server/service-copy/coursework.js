// Coursework Help: hand-written copy for each page in the Services menu (design "coursework").
export const COURSEWORK_COPY = {
  'coursework-help': {
    lead: 'Coursework support built around your marking rubric, so every criterion your tutor grades is covered clearly.',
    intro: [
      'Coursework is graded against published criteria, which is good news: you know in advance what earns marks. Our writers start with your rubric, plan how each criterion will be met and show their working, so the model coursework makes the marking scheme visible.',
      'We help with essays, reports, projects, portfolios and presentations across subjects, keeping to your word count and format and explaining the methods used.',
    ],
    rubric: [
      { criterion: 'Knowledge and understanding', how: 'Key concepts defined accurately and used correctly.' },
      { criterion: 'Analysis', how: 'Ideas compared, evaluated and linked, not just described.' },
      { criterion: 'Use of sources', how: 'Relevant, credible sources cited in the required style.' },
      { criterion: 'Structure and presentation', how: 'A logical order, clear headings and tidy formatting.' },
    ],
    modulesTitle: 'Coursework formats we support',
    modules: ['Essays', 'Reports', 'Projects', 'Portfolios', 'Presentations', 'Reflective logs'],
    deliverables: ['A model answer mapped to your rubric', 'A reference list in your required style', 'Notes on methods and calculations', 'Free revisions within the revision period'],
    faqs: [
      { q: 'Can you work from my rubric?', a: 'Yes, please upload it. The writer plans the coursework around each criterion.' },
      { q: 'Do you help with group coursework?', a: 'We can help with your individual part and explain how it fits the group submission.' },
      { q: 'Can you include a presentation?', a: 'Yes. We can prepare slides with speaker notes alongside the written work.' },
    ],
  },

  'accounting-coursework-help': {
    lead: 'Accounting coursework with accurate calculations, clearly shown workings and explanations grounded in IFRS and UK practice.',
    intro: [
      'In accounting coursework, a correct final figure is only part of the mark. Tutors want to see the working, the standard that justifies each treatment and a short explanation of what the numbers mean for the business.',
      'Our accounting writers prepare financial statements, ratio analysis, budgets and costing exercises, in Excel where needed, and refer to IFRS, IAS or UK GAAP so each treatment can be traced to a standard.',
    ],
    rubric: [
      { criterion: 'Accuracy', how: 'Calculations checked and reconciled before delivery.' },
      { criterion: 'Workings', how: 'Every step shown, with formulas visible in spreadsheets.' },
      { criterion: 'Application of standards', how: 'Each treatment justified with the relevant IFRS or IAS.' },
      { criterion: 'Interpretation', how: 'Ratios and results explained in plain business terms.' },
    ],
    modulesTitle: 'Accounting topics we cover',
    modules: ['Financial reporting', 'Management accounting', 'Ratio analysis', 'Budgeting and variances', 'Auditing', 'Taxation', 'Investment appraisal', 'Consolidated accounts'],
    deliverables: ['Calculations with full workings', 'Excel files with live formulas', 'A written interpretation of the results', 'References to the standards used'],
    faqs: [
      { q: 'Do you provide Excel workings?', a: 'Yes. Spreadsheets keep their formulas, so you can see how each figure was calculated.' },
      { q: 'Which standards do you follow?', a: 'IFRS and IAS for most modules, or UK GAAP (FRS 102) where your course uses it.' },
      { q: 'Can you help with professional-exam-style questions?', a: 'Yes, for practice and revision, including ACCA- and CIMA-style questions.' },
    ],
  },

  'business-coursework-help': {
    lead: 'Business coursework that turns case material into clear analysis and practical recommendations.',
    intro: [
      'Business coursework usually gives you a case, a dataset or a real company and asks what management should do. Markers reward analysis that uses the evidence provided, applies the right frameworks and ends with recommendations that are realistic for that organisation.',
      'Our business writers work across strategy, marketing, HR and operations modules, producing reports, essays and business plans in the format your brief specifies.',
    ],
    rubric: [
      { criterion: 'Use of the case', how: 'Evidence from the case pack quoted and interpreted.' },
      { criterion: 'Frameworks', how: 'Models chosen for the question and applied critically.' },
      { criterion: 'Recommendations', how: 'Actions that are specific, feasible and justified.' },
      { criterion: 'Professional presentation', how: 'Report formatting, an executive summary and clear visuals.' },
    ],
    modulesTitle: 'Business modules we cover',
    modules: ['Strategic management', 'Human resource management', 'Operations management', 'Entrepreneurship', 'International business', 'Business ethics', 'Project management'],
    deliverables: ['Analysis built on your case material', 'Frameworks applied with evidence', 'Prioritised recommendations', 'An executive summary where required'],
    faqs: [
      { q: 'Can you write a business plan?', a: 'Yes, including market analysis, operations, financial projections and risks.' },
      { q: 'Do you use the case pack my tutor gave us?', a: 'Yes. Upload it and the analysis will be based on its evidence first.' },
      { q: 'Can you cover HR coursework?', a: 'Yes, including recruitment, reward, employee relations and performance management.' },
    ],
  },

  'finance-coursework-help': {
    lead: 'Finance coursework with the correct models, transparent calculations and interpretation linked to financial theory.',
    intro: [
      'Finance coursework combines numbers and judgement: valuing a project, assessing risk or explaining market behaviour. Our finance writers set out every assumption, show their calculations and connect the results to theories such as portfolio theory or the efficient market hypothesis.',
      'Spreadsheet models are delivered with working formulas, and the written sections explain the limitations of each model, which is often where the higher marks are.',
    ],
    rubric: [
      { criterion: 'Correct methodology', how: 'The right model for the task, such as NPV, IRR or CAPM.' },
      { criterion: 'Transparent assumptions', how: 'Discount rates, growth rates and inputs stated and justified.' },
      { criterion: 'Interpretation', how: 'Results explained in terms of risk and return.' },
      { criterion: 'Critical evaluation', how: 'The limitations of each model discussed honestly.' },
    ],
    modulesTitle: 'Finance topics we cover',
    modules: ['Corporate finance', 'Investment appraisal', 'Portfolio management', 'Financial markets', 'Derivatives', 'Risk management', 'Behavioural finance'],
    deliverables: ['Calculations with stated assumptions', 'Spreadsheet models with live formulas', 'Charts of the key results', 'A critical evaluation of the models'],
    faqs: [
      { q: 'Can you build a valuation model?', a: 'Yes, including discounted cash flow and comparable-company approaches, with every input explained.' },
      { q: 'Do you cover derivatives?', a: "Yes, including options, futures and hedging strategies at undergraduate and Master's level." },
      { q: 'Which software do you use?', a: 'Mainly Excel, plus Python or R for larger datasets when the brief allows.' },
    ],
  },

  'law-coursework-help': {
    lead: 'Law coursework that applies statute and case law accurately, with a clear structure and OSCOLA referencing.',
    intro: [
      'Law coursework rewards precision: the correct legal test, the leading authority and a careful application to the facts or question. Our law writers structure each answer so the marker can follow the reasoning from issue to conclusion.',
      'We support problem questions, essays, case notes, moots and legal research projects in core and optional modules, citing primary sources first and using OSCOLA footnotes.',
    ],
    rubric: [
      { criterion: 'Identification of issues', how: 'Every legal issue in the facts spotted and addressed.' },
      { criterion: 'Accuracy of law', how: 'Current statutes and leading cases stated precisely.' },
      { criterion: 'Application', how: 'Authorities applied to the specific facts, step by step.' },
      { criterion: 'Referencing', how: 'OSCOLA footnotes and a bibliography.' },
    ],
    modulesTitle: 'Law modules we cover',
    modules: ['Contract law', 'Tort law', 'Criminal law', 'Public law', 'Land law', 'Equity and trusts', 'EU law', 'Employment law'],
    deliverables: ['Issue-by-issue analysis', 'An accurate statement of the law', 'OSCOLA footnotes', 'Skeleton arguments for moots on request'],
    faqs: [
      { q: 'Do you help with moots?', a: 'Yes. We can prepare skeleton arguments and explain the authorities for each ground.' },
      { q: 'Is the law up to date?', a: 'Writers use current legislation and recent case law, and note where an area of law is changing.' },
      { q: 'Can you help with a case note?', a: 'Yes, covering the facts, decision, reasoning and wider significance of the judgment.' },
    ],
  },

  'economics-coursework-help': {
    lead: 'Economics coursework with clear diagrams, correct models and evidence from real economic data.',
    intro: [
      'Economics coursework is marked on how well you use models to explain real events. A strong answer draws the right diagram, labels it fully, explains the mechanism in words and then tests it against data.',
      'Our economics writers cover micro, macro and applied modules, and can carry out regression analysis in Stata, R or Excel when your coursework includes econometrics.',
    ],
    rubric: [
      { criterion: 'Economic theory', how: 'Models stated accurately, with their assumptions.' },
      { criterion: 'Diagrams', how: 'Correct, fully labelled diagrams explained in the text.' },
      { criterion: 'Evidence', how: 'Data from sources such as the ONS or the World Bank.' },
      { criterion: 'Evaluation', how: 'Short-run and long-run effects, and the limits of each model.' },
    ],
    modulesTitle: 'Economics topics we cover',
    modules: ['Microeconomics', 'Macroeconomics', 'Econometrics', 'Labour economics', 'International trade', 'Development economics', 'Monetary policy'],
    deliverables: ['Labelled diagrams', 'Data analysis with sources', 'Regression output explained', 'A balanced evaluation'],
    faqs: [
      { q: 'Can you run regressions for my coursework?', a: 'Yes, in Stata, R, EViews or Excel, with the output interpreted in plain language.' },
      { q: 'Do you draw the diagrams?', a: 'Yes. Diagrams are drawn clearly and explained in the text, as markers expect.' },
      { q: 'Which data sources do you use?', a: 'Official sources such as the ONS, the Bank of England, the OECD and the World Bank.' },
    ],
  },

  'psychology-coursework-help': {
    lead: 'Psychology coursework that evaluates studies properly, reports statistics in APA style and links theory to evidence.',
    intro: [
      'Psychology coursework expects more than a summary of studies. Markers look for evaluation of methods, sample sizes and ethics, and for theory linked to evidence. Lab reports must also report statistics in the format set by the APA.',
      'Our psychology writers support essays, literature reviews, lab reports and research proposals, and can analyse your data in SPSS, JASP or R with the results written up correctly.',
    ],
    rubric: [
      { criterion: 'Theory', how: 'Key theories explained and compared accurately.' },
      { criterion: 'Critical evaluation', how: 'Methods, validity, reliability and ethics assessed.' },
      { criterion: 'Statistics', how: 'Tests chosen correctly and reported in APA format.' },
      { criterion: 'Structure', how: 'Lab reports with abstract, method, results and discussion.' },
    ],
    modulesTitle: 'Psychology topics we cover',
    modules: ['Cognitive psychology', 'Social psychology', 'Developmental psychology', 'Biological psychology', 'Clinical psychology', 'Research methods', 'Statistics'],
    deliverables: ['Evaluated evidence, not summaries', 'APA-style statistics', 'SPSS or R output explained', 'APA references'],
    faqs: [
      { q: 'Can you write up my lab report?', a: 'Yes, using your data and the standard sections: abstract, introduction, method, results and discussion.' },
      { q: 'Which statistics software do you use?', a: 'SPSS, JASP, jamovi or R, depending on what your course teaches.' },
      { q: 'Do you use APA 7th edition?', a: 'Yes, unless your department asks for a different edition or style.' },
    ],
  },
};
