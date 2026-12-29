import { AssessmentDomain } from '../types/foundation';

export interface PrepLessonStep {
  title: string;
  takeaway: string;
  drillFocus: string;
}

export interface PrepCheckQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  conceptTag: string;
  explanation: string;
}

export interface SharedPrepCourse {
  domain: AssessmentDomain;
  title: string;
  subtitle: string;
  comparableGroupKey: string;
  estimatedMinutes: number;
  steps: PrepLessonStep[];
  questions: PrepCheckQuestion[];
}

export interface GradedPrepLessonResult {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  accuracyPct: number;
  conceptsMastered: string[];
  conceptsNeedingRevision: string[];
}

/**
 * STAGE 5.2 PARTS E & F — SHARED REUSABLE PREPARATION COURSES
 * Single set of structured courses shared across all 54 universities (zero duplicated courses per school).
 * Completing a guided lesson computes real correct/incorrect/skipped counts and logs a genuine
 * scored practice ActivityRecord — strictly separated from official verified exam score reports.
 */
export const SHARED_PREP_COURSES: Partial<Record<AssessmentDomain, SharedPrepCourse>> = {
  SAT: {
    domain: 'SAT',
    title: 'SAT Practice & Drills (Digital Adaptive)',
    subtitle: 'High-yield Algebra, Problem Solving, and Evidence-Based Reading steps for STEM applicants.',
    comparableGroupKey: 'SAT-Math-Full',
    estimatedMinutes: 20,
    steps: [
      {
        title: '1. Linear & Quadratic Structure Recognition',
        takeaway:
          'Digital SAT Math Module 2 heavily rewards recognizing discriminant conditions (b² − 4ac) and vertex forms instead of expanding everything by hand.',
        drillFocus: 'Solve parameter equations by isolating the discriminant sign (< 0, = 0, > 0).',
      },
      {
        title: '2. Desmos Verification vs. Algebraic Speed',
        takeaway:
          'Use mental algebra for 1-step linear systems and reserve graphing for multi-parameter intersections or inequality boundaries.',
        drillFocus: 'Verify slope-ratio conditions (a₁/a₂ = b₁/b₂ ≠ c₁/c₂) for no-solution systems.',
      },
      {
        title: '3. Concise Logic in Reading & Writing',
        takeaway:
          'For Command of Evidence questions, eliminate options that introduce a comparison or causal claim not explicitly stated in the passage.',
        drillFocus: 'Match every claim phrase directly to the quantitative table or quote.',
      },
    ],
    questions: [
      {
        id: 'sat-q1',
        prompt:
          'For what value of k does the quadratic equation x² − 6x + k = 0 have exactly one real solution?',
        options: ['k = 3', 'k = 6', 'k = 9', 'k = 36'],
        correctIndex: 2,
        conceptTag: 'Quadratic Discriminant',
        explanation: 'One real root requires b² − 4ac = 0 ⇒ (−6)² − 4(1)(k) = 0 ⇒ 36 − 4k = 0 ⇒ k = 9.',
      },
      {
        id: 'sat-q2',
        prompt:
          'The system 3x − 2y = 7 and 6x − cy = 10 has no solution. What is the value of c?',
        options: ['c = 2', 'c = 4', 'c = −4', 'c = 14'],
        correctIndex: 1,
        conceptTag: 'Linear Systems (No Solution)',
        explanation: 'Parallel lines require 3/6 = (−2)/(−c) ⇒ 1/2 = 2/c ⇒ c = 4, while 7/10 ≠ 1/2.',
      },
      {
        id: 'sat-q3',
        prompt:
          'If f(x) = 2(3)^x models a bacterial count after x hours, what does the constant 3 represent?',
        options: [
          'The initial count at x = 0',
          'The count increases by 3 bacteria each hour',
          'The count triples every hour',
          'The count reaches 3 after 2 hours',
        ],
        correctIndex: 2,
        conceptTag: 'Exponential Growth Models',
        explanation: 'In a·b^x, b = 3 is the hourly growth factor (each +1 hour multiplies the count by 3).',
      },
    ],
  },

  ACT: {
    domain: 'ACT',
    title: 'ACT Preparation (STEM & Pacing)',
    subtitle: 'Rapid pacing drills across ACT Math, Science data interpretation, and English mechanics.',
    comparableGroupKey: 'ACT-STEM-Composite',
    estimatedMinutes: 20,
    steps: [
      {
        title: '1. 60-Question Math Pacing Architecture',
        takeaway:
          'Target 20 minutes for Questions 1–30 so you protect 40 minutes for higher-difficulty trigonometry, matrices, and probability in 31–60.',
        drillFocus: 'Practice SOH-CAH-TOA, law of cosines, and matrix dimension compatibility.',
      },
      {
        title: '2. ACT Science: Read Figures Before Paragraphs',
        takeaway:
          'Over 70% of ACT Science items can be answered directly from axis labels, units, and trend lines without reading the entire setup prose.',
        drillFocus: 'Identify independent vs. dependent variables and direct vs. inverse slopes first.',
      },
      {
        title: '3. Concise Punctuation & Clause Joining',
        takeaway:
          'Two independent clauses require a period, semicolon, or comma + FANBOYS conjunction—never a lone comma (comma splice).',
        drillFocus: 'Test whether both sides of the punctuation can stand alone as full sentences.',
      },
    ],
    questions: [
      {
        id: 'act-q1',
        prompt: 'In a right triangle, sin(θ) = 5/13. What is cos(θ) for acute angle θ?',
        options: ['5/12', '8/13', '12/13', '13/12'],
        correctIndex: 2,
        conceptTag: 'Right-Triangle Trigonometry',
        explanation: 'Using the 5-12-13 Pythagorean triple, adjacent = 12 so cos(θ) = 12/13.',
      },
      {
        id: 'act-q2',
        prompt: 'Can a 2×3 matrix be multiplied (on the right) by a 3×4 matrix, and what is the resulting size?',
        options: ['No, undefined', 'Yes, 2×4', 'Yes, 3×3', 'Yes, 4×2'],
        correctIndex: 1,
        conceptTag: 'Matrix Multiplication Dimensions',
        explanation: 'Inner dimensions match (3 = 3), producing outer dimensions 2×4.',
      },
      {
        id: 'act-q3',
        prompt: 'Which revision correctly joins two independent clauses?',
        options: [
          'The probe launched on time, it reached orbit smoothly.',
          'The probe launched on time; it reached orbit smoothly.',
          'The probe launched on time, however it reached orbit smoothly.',
          'The probe launched on time it reached orbit smoothly.',
        ],
        correctIndex: 1,
        conceptTag: 'Clause Punctuation',
        explanation: 'A semicolon cleanly links two related independent clauses without a comma splice.',
      },
    ],
  },

  IELTS: {
    domain: 'IELTS',
    title: 'IELTS Academic Preparation Course',
    subtitle: 'Band 7.0–8.0 precision for Academic Reading, Task 1/2 Writing, and Speaking coherence.',
    comparableGroupKey: 'IELTS-Academic-Full',
    estimatedMinutes: 20,
    steps: [
      {
        title: '1. True / False / Not Given Distinction',
        takeaway:
          'Choose FALSE only when the passage directly contradicts the statement; choose NOT GIVEN when the specific comparison or fact is simply absent.',
        drillFocus: 'Underline qualifying words (always, only, most, first) before checking the text.',
      },
      {
        title: '2. Academic Writing Task 1 Overview Paragraph',
        takeaway:
          'Band 7+ requires a clear Overview summarizing the main trends or extremes WITHOUT dumping every single data point inside the overview.',
        drillFocus: 'Group similar trends logically and cite exact units/timeframes in body paragraphs.',
      },
      {
        title: '3. Task 2 Thesis Precision & Cohesion',
        takeaway:
          'Answer every part of the prompt directly in your introduction and support each body paragraph with one clear mechanism and concrete example.',
        drillFocus: 'Replace vague connectors with natural lexical cohesion and referencing.',
      },
    ],
    questions: [
      {
        id: 'ielts-q1',
        prompt:
          'Passage: "The library extended weekday evening hours in 2024, though weekend attendance remained steady." Statement: "More students visited on weekends in 2024." How should this be marked?',
        options: ['TRUE', 'FALSE', 'NOT GIVEN', 'Cannot be evaluated'],
        correctIndex: 1,
        conceptTag: 'IELTS Reading TFNG',
        explanation: '"Weekend attendance remained steady" directly contradicts "More students visited on weekends" ⇒ FALSE.',
      },
      {
        id: 'ielts-q2',
        prompt: 'What is mandatory for achieving Band 7+ in Task Achievement on Academic Writing Task 1?',
        options: [
          'Offering a personal opinion on why the data changed',
          'Writing a clear overview presenting key trends, differences, or stages',
          'Listing every single number from the chart in chronological order',
          'Writing at least 400 words regardless of structure',
        ],
        correctIndex: 1,
        conceptTag: 'IELTS Task 1 Overview',
        explanation: 'Official IELTS descriptors require a clear overview of main trends without speculation.',
      },
      {
        id: 'ielts-q3',
        prompt: 'Which thesis best responds to a "To what extent do you agree or disagree?" essay prompt?',
        options: [
          'This essay will discuss both sides of the issue.',
          'There are many arguments for and against this topic.',
          'While automated tutoring widens access, I largely agree that human mentorship remains essential for deep conceptual reasoning.',
          'Everyone agrees technology is important in education.',
        ],
        correctIndex: 2,
        conceptTag: 'IELTS Task 2 Position',
        explanation: 'A clear, nuanced position stated upfront fulfills Task Response throughout the essay.',
      },
    ],
  },

  TOEFL: {
    domain: 'TOEFL',
    title: 'TOEFL iBT Academic Readiness Course',
    subtitle: 'Integrated Reading/Listening synthesis, Academic Discussion writing, and structured Speaking.',
    comparableGroupKey: 'TOEFL-iBT-Full',
    estimatedMinutes: 20,
    steps: [
      {
        title: '1. Integrated Writing Contrast Mapping',
        takeaway:
          'Almost every TOEFL Integrated lecture challenges the 3 claims in the reading passage point-by-point; structure notes in a 2-column R vs. L table.',
        drillFocus: 'Report the lecturer’s evidence neutrally—never insert your own personal opinion.',
      },
      {
        title: '2. Academic Discussion Task (10-Minute Structure)',
        takeaway:
          'Reference one classmate’s point briefly, introduce a distinct new angle, and justify it with one concrete example in 110–140 crisp words.',
        drillFocus: 'Reserve the final 90 seconds solely for verb tense and subject-verb agreement.',
      },
      {
        title: '3. Listening Signpost Cues',
        takeaway:
          'Phrases like "Now, wait a second...", "Actually, recent fieldwork shows...", or a professor self-correcting almost always signal an upcoming question.',
        drillFocus: 'Track attitude and function shifts alongside main definitions.',
      },
    ],
    questions: [
      {
        id: 'toefl-q1',
        prompt: 'In the TOEFL iBT Integrated Writing task, what should you avoid including?',
        options: [
          'How each lecture point casts doubt on the reading passage',
          'Specific examples mentioned by the professor',
          'Your own personal opinion on which side is right',
          'Clear attribution phrases such as "The lecturer argues..."',
        ],
        correctIndex: 2,
        conceptTag: 'TOEFL Integrated Writing',
        explanation: 'Integrated Writing assesses faithful synthesis of the reading and lecture, not personal opinion.',
      },
      {
        id: 'toefl-q2',
        prompt: 'In Reading "Prose Summary" questions, which choices should be eliminated?',
        options: [
          'Major ideas spanning multiple paragraphs',
          'Minor supporting details or statements contradicting the passage',
          'Core causal arguments explained by the author',
          'Synthesized themes repeated across sections',
        ],
        correctIndex: 1,
        conceptTag: 'TOEFL Prose Summary',
        explanation: 'Prose Summary rewards major ideas and penalizes minor details or distortions.',
      },
      {
        id: 'toefl-q3',
        prompt: 'During the 10-minute Writing for an Academic Discussion task, what strengthens your score?',
        options: [
          'Repeating a classmate’s exact reasoning word-for-word',
          'Adding a new, well-developed contribution tied directly to the professor’s question',
          'Ignoring the prompt to write a general memorized template',
          'Using complex vocabulary even when the meaning is inaccurate',
        ],
        correctIndex: 1,
        conceptTag: 'TOEFL Academic Discussion',
        explanation: 'The rubric specifically rewards an original, relevant contribution with accurate grammar.',
      },
    ],
  },

  DET: {
    domain: 'DET',
    title: 'Duolingo English Test (DET) Course',
    subtitle: 'Adaptive literacy, C-test precision, timed writing, and photo description clarity.',
    comparableGroupKey: 'DET-Adaptive-Full',
    estimatedMinutes: 15,
    steps: [
      {
        title: '1. Read & Complete (C-Test) Morphology Strategy',
        takeaway:
          'Read the complete first and final intact sentences first to lock in tense, domain vocabulary, and singular/plural agreement before filling partial words.',
        drillFocus: 'Check verb endings (-ed, -ing, -s) and prepositions immediately after filling blanks.',
      },
      {
        title: '2. Interactive Reading Coherence',
        takeaway:
          'When selecting the best connecting sentence between paragraphs, look for backward pronoun links ("this approach", "these findings") and topic handoffs.',
        drillFocus: 'Verify the highlighted evidence sentence matches the exact question asked.',
      },
      {
        title: '3. Timed Writing & Photo Description',
        takeaway:
          'Use natural complex clauses (although, whereas, resulting in) and maintain steady fluency without repeating filler phrases.',
        drillFocus: 'Structure photo responses: Foreground → Background → Context / Inference.',
      },
    ],
    questions: [
      {
        id: 'det-q1',
        prompt:
          'Complete the academic sentence: "Researchers have long debate_ whether early exposure to algorithms improves spatial reasoning."',
        options: ['debated', 'debates', 'debating', 'debate'],
        correctIndex: 0,
        conceptTag: 'DET Morphology & Tense',
        explanation: 'Present perfect auxiliary "have" requires the past participle "debated".',
      },
      {
        id: 'det-q2',
        prompt: 'Which strategy is most effective for DET Read & Complete passages?',
        options: [
          'Guess each blank immediately without reading the intact opening sentence',
          'Read the intact framing sentences first to anchor topic, tense, and syntax',
          'Skip grammar endings to save time',
          'Always choose the longest English word possible',
        ],
        correctIndex: 1,
        conceptTag: 'DET Read & Complete Strategy',
        explanation: 'Framing sentences reveal tense, subject number, and academic register.',
      },
      {
        id: 'det-q3',
        prompt: 'How should you approach the graded Writing Sample shared with universities?',
        options: [
          'Write brief bullet fragments instead of paragraphs',
          'Organize a clear claim, concrete reasoning, and brief conclusion with time left to proofread',
          'Repeat the prompt verbatim twice to increase word count',
          'Avoid giving any specific examples',
        ],
        correctIndex: 1,
        conceptTag: 'DET Writing Sample',
        explanation: 'Universities can read your Writing Sample directly alongside your subscores.',
      },
    ],
  },

  HSK: {
    domain: 'HSK',
    title: 'Chinese Language & HSK 4–5 Course',
    subtitle: 'Core connectors, reading comprehension, and academic vocabulary for Chinese-taught CS routes.',
    comparableGroupKey: 'HSK-Level5-Mock',
    estimatedMinutes: 20,
    steps: [
      {
        title: '1. Essential Correlative Connectors (关联词)',
        takeaway:
          'HSK 4–5 reading and sentence ordering heavily test paired structures: 虽然…但是…, 不仅…而且…, 只要…就…, 只有…才….',
        drillFocus: 'Distinguish sufficient condition (只要…就…) from necessary condition (只有…才…).',
      },
      {
        title: '2. 把 (bǎ) and 被 (bèi) Resultative Complements',
        takeaway:
          'A 把-sentence almost always requires a specific verb complement showing what happened to the object (e.g., 把问题解决了, 把代码写完).',
        drillFocus: 'Check negation placement: 没/不 comes BEFORE 把, never after.',
      },
      {
        title: '3. Reading Speed via Topic Sentences',
        takeaway:
          'In HSK 5 long passages, read the question stem first, scan for dates/names/connectors, and verify the author’s conclusion in the final lines.',
        drillFocus: 'Build a personal deck of CS & university STEM terms (算法, 数据结构, 申请, 奖学金).',
      },
    ],
    questions: [
      {
        id: 'hsk-q1',
        prompt: 'Choose the correct pair for a necessary condition: "____ 坚持每天练习，____ 能提高阅读速度。"',
        options: ['只要……才……', '只有……才……', '虽然……就……', '因为……但是……'],
        correctIndex: 1,
        conceptTag: 'HSK Correlative Connectors',
        explanation: '只有……才…… expresses a necessary condition ("only if... then...").',
      },
      {
        id: 'hsk-q2',
        prompt: 'Which 把-sentence is grammatically correct in standard Mandarin?',
        options: [
          '我把作业没做完。',
          '我没把作业做完。',
          '我把作业做。',
          '我做把作业完了。',
        ],
        correctIndex: 1,
        conceptTag: 'HSK 把-Construction',
        explanation: 'Negation (没) precedes 把, and the verb takes a resultative complement (做完).',
      },
      {
        id: 'hsk-q3',
        prompt: 'What does "申请奖学金" mean in university admissions documents?',
        options: [
          'Submit a graduation thesis',
          'Apply for a scholarship',
          'Register for a dorm room',
          'Transfer course credits',
        ],
        correctIndex: 1,
        conceptTag: 'HSK Academic Vocabulary',
        explanation: '申请 (shēnqǐng) = apply; 奖学金 (jiǎngxuéjīn) = scholarship.',
      },
    ],
  },

  German: {
    domain: 'German',
    title: 'German TestDaF / DSH (B2–C1) Course',
    subtitle: 'Academic syntax, passive voice, nominalization, and university-level reading precision.',
    comparableGroupKey: 'German-TestDaF-C1',
    estimatedMinutes: 20,
    steps: [
      {
        title: '1. Subordinate Clause Verb-Final Architecture',
        takeaway:
          'Conjunctions such as weil, obwohl, während, and dass send the conjugated verb to the end of the clause—crucial in TestDaF Writing and Reading.',
        drillFocus: 'Practice distinguishing coordinating (denn, aber, sondern) from subordinating conjunctions.',
      },
      {
        title: '2. Academic Passive & Substitute Forms',
        takeaway:
          'German STEM lectures rely heavily on Vorgangspassiv (wird berechnet), Zustandspassiv (ist gespeichert), and sich lassen + Infinitiv.',
        drillFocus: 'Convert active process descriptions into formal academic passive sentences.',
      },
      {
        title: '3. TestDaF Writing: Grafikbeschreibung + Stellungnahme',
        takeaway:
          'Always describe the chart objectively first (Quelle, Thema, Extremwerte) before comparing two viewpoints and arguing your own position.',
        drillFocus: 'Memorize clean transition frames (Im Vergleich zu..., Demgegenüber lässt sich feststellen...).',
      },
    ],
    questions: [
      {
        id: 'ger-q1',
        prompt: 'Which sentence has correct German word order after "obwohl"?',
        options: [
          'Obwohl die Prüfung ist schwer, besteht sie den Test.',
          'Obwohl die Prüfung schwer ist, besteht sie den Test.',
          'Obwohl ist die Prüfung schwer, sie besteht den Test.',
          'Obwohl schwer die Prüfung ist, sie den Test besteht.',
        ],
        correctIndex: 1,
        conceptTag: 'German Subordinate Word Order',
        explanation: 'Obwohl sends the finite verb (ist) to the end of the subordinate clause, followed by verb-first in the main clause (besteht sie).',
      },
      {
        id: 'ger-q2',
        prompt: 'Which phrase is an academic passive substitute meaning "This problem can be solved easily"?',
        options: [
          'Dieses Problem lässt sich leicht lösen.',
          'Dieses Problem hat leicht gelöst.',
          'Dieses Problem wird leicht zu lösen.',
          'Dieses Problem löste sich gestern.',
        ],
        correctIndex: 0,
        conceptTag: 'German Academic Passive Substitutes',
        explanation: '"sich lassen + Infinitiv" expresses possibility in formal German (= kann leicht gelöst werden).',
      },
      {
        id: 'ger-q3',
        prompt: 'In German public university admissions, what is the typical minimum TestDaF score for German-taught CS?',
        options: ['TDN 2 in all four sections', 'TDN 3 in two sections only', 'TDN 4 in all four sections (4×4)', 'A2 Goethe-Zertifikat'],
        correctIndex: 2,
        conceptTag: 'German Admissions Language Threshold',
        explanation: 'Most TU9 and German public universities require TestDaF 4×4 (TDN 4 in all 4 parts) or DSH-2 / C1 Hochschule.',
      },
    ],
  },

  Mathematics: {
    domain: 'Mathematics',
    title: 'Mathematics Mastery for Computer Science',
    subtitle: 'Calculus, discrete logic, induction, and linear algebra foundations expected by top CS departments.',
    comparableGroupKey: 'CS-Math-Prerequisites',
    estimatedMinutes: 25,
    steps: [
      {
        title: '1. Calculus & Rate-of-Change Rigor',
        takeaway:
          'CS admissions across the US, Canada, UK, Europe, and Asia expect fluency with limits, derivatives (chain/product rule), and fundamental integration.',
        drillFocus: 'Always check domain restrictions and verify derivatives using both chain and product rules.',
      },
      {
        title: '2. Discrete Mathematics & Proof Habits',
        takeaway:
          'Understand contrapositives (P → Q ≡ ¬Q → ¬P), De Morgan’s laws, modular arithmetic, and base-case + inductive-step structure.',
        drillFocus: 'State your induction hypothesis clearly before manipulating the (k + 1) expression.',
      },
      {
        title: '3. Combinatorics & Asymptotic Growth',
        takeaway:
          'Rank growth classes cleanly: O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ), and distinguish permutations (order matters) from combinations.',
        drillFocus: 'Practice counting complements ("total minus invalid") on probability and combinatorics sets.',
      },
    ],
    questions: [
      {
        id: 'math-q1',
        prompt: 'What is the derivative of f(x) = ln(3x² + 1) with respect to x?',
        options: ['1 / (3x² + 1)', '6x / (3x² + 1)', '3x / (3x² + 1)', '6x · ln(3x² + 1)'],
        correctIndex: 1,
        conceptTag: 'Chain Rule & Logarithmic Differentiation',
        explanation: 'By the chain rule, d/dx[ln(u)] = u′/u = 6x / (3x² + 1).',
      },
      {
        id: 'math-q2',
        prompt: 'Which logical statement is strictly equivalent to the implication "If P, then Q" (P → Q)?',
        options: ['If Q, then P', 'If not P, then not Q', 'If not Q, then not P', 'P and not Q'],
        correctIndex: 2,
        conceptTag: 'Discrete Logic (Contrapositive)',
        explanation: 'An implication is always logically equivalent to its contrapositive (¬Q → ¬P), not its converse or inverse.',
      },
      {
        id: 'math-q3',
        prompt: 'How many 3-student committees can be chosen from 7 students (where committee order does not matter)?',
        options: ['21', '35', '210', '343'],
        correctIndex: 1,
        conceptTag: 'Combinatorics (Combinations)',
        explanation: 'C(7, 3) = (7 × 6 × 5) / (3 × 2 × 1) = 35.',
      },
    ],
  },

  'Entrance Exam': {
    domain: 'Entrance Exam',
    title: 'CS Entrance Exam & Proof Drills (TMUA / MAT / EJU / CSCA)',
    subtitle: 'Non-calculator problem solving, logical necessity/sufficiency, and functional reasoning.',
    comparableGroupKey: 'CS-Entrance-Exam',
    estimatedMinutes: 25,
    steps: [
      {
        title: '1. Necessary vs. Sufficient Conditions (TMUA Paper 2)',
        takeaway:
          'Always test counterexamples in both directions: does A force B (A is sufficient for B), and does B force A (A is necessary for B)?',
        drillFocus: 'Check edge cases like x = 0, negative numbers, and equal values before selecting an answer.',
      },
      {
        title: '2. Symmetry & Invariants in Multi-Step Problems',
        takeaway:
          'Entrance exams design expressions that look messy until you spot symmetry, substitution, or parity invariants.',
        drillFocus: 'Before brute-forcing, ask whether a substitution (u = x + 1/x) or parity check collapses the problem.',
      },
      {
        title: '3. Timed Past-Paper Discipline',
        takeaway:
          'Because these exams are strictly time-pressured with no calculator, build an automatic 90-second checkpoint to flag and return rather than stalling.',
        drillFocus: 'Log every timed paper under a consistent comparable group key to track genuine score gains.',
      },
    ],
    questions: [
      {
        id: 'ent-q1',
        prompt: 'For real number x, the condition "x > 3" is ____ for "x² > 9".',
        options: [
          'Necessary and sufficient',
          'Sufficient, but not necessary',
          'Necessary, but not sufficient',
          'Neither necessary nor sufficient',
        ],
        correctIndex: 1,
        conceptTag: 'Necessity & Sufficiency',
        explanation: 'x > 3 guarantees x² > 9 (sufficient), but x = −4 also gives x² > 9 without x > 3 (not necessary).',
      },
      {
        id: 'ent-q2',
        prompt: 'What is the remainder when P(x) = x³ − 2x² + 4x − 5 is divided by (x − 2)?',
        options: ['−1', '1', '3', '5'],
        correctIndex: 2,
        conceptTag: 'Polynomial Remainder Theorem',
        explanation: 'By the Remainder Theorem, P(2) = 8 − 8 + 8 − 5 = 3.',
      },
      {
        id: 'ent-q3',
        prompt: 'If 2^(x+1) = 16, what is the value of 3^x?',
        options: ['9', '27', '81', '243'],
        correctIndex: 1,
        conceptTag: 'Exponential Equations',
        explanation: '2^(x+1) = 2^4 ⇒ x + 1 = 4 ⇒ x = 3 ⇒ 3^3 = 27.',
      },
    ],
  },
};

export function getSharedPrepCourse(domain: AssessmentDomain): SharedPrepCourse {
  return (
    SHARED_PREP_COURSES[domain] ??
    SHARED_PREP_COURSES.Mathematics!
  );
}

export function gradeSharedPrepLesson(
  course: SharedPrepCourse,
  selectedAnswers: Record<string, number | null | undefined>
): GradedPrepLessonResult {
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;
  const conceptsMastered: string[] = [];
  const conceptsNeedingRevision: string[] = [];

  for (const q of course.questions) {
    const choice = selectedAnswers[q.id];
    if (choice === null || choice === undefined) {
      skippedCount += 1;
      conceptsNeedingRevision.push(q.conceptTag);
    } else if (choice === q.correctIndex) {
      correctCount += 1;
      conceptsMastered.push(q.conceptTag);
    } else {
      incorrectCount += 1;
      conceptsNeedingRevision.push(q.conceptTag);
    }
  }

  const totalQuestions = course.questions.length;
  const accuracyPct =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 10 : 0;

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    skippedCount,
    accuracyPct,
    conceptsMastered,
    conceptsNeedingRevision,
  };
}
