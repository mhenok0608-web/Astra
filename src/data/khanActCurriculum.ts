import type { KhanCourse } from '../types/khanMastery';
import { fibPractice, fibQuiz, mcqPractice, mcqQuiz, tfPractice, tfQuiz } from './khanCurriculumHelpers';

export const KHAN_ACT_COURSE: KhanCourse = {
  id: 'act_mastery_full',
  title: 'ACT Preparation (STEM & Pacing)',
  shortTitle: 'ACT Preparation',
  subject: 'act',
  levelLabel: 'ACT 4-Branch Mastery',
  isCoreTrack: true,
  createdAt: '2026-12-27T00:00:00.000Z',
  description:
    'Four-branch ACT curriculum across ACT Mathematics, Science & Data Interpretation (real experimental tables & charts), English mechanics, and Reading pacing.',
  pacingNote: 'Optional pacing timer: ACT allows ~60s/Math Q, ~52s/Science Q, ~36s/English Q, ~52s/Reading Q.',
  prerequisites: ['Core algebra & reading fluency — optional pacing timer stays OFF during normal learning.'],
  branches: [
    { id: 'act_math', label: 'ACT Math', description: 'Rapid geometry, trig, matrices & pacing strategies.' },
    { id: 'act_science', label: 'ACT Science', description: 'Graphs, data tables, experimental controls & trend analysis.' },
    { id: 'act_english', label: 'ACT English', description: 'Punctuation, conciseness & rhetorical structure.' },
    { id: 'act_reading', label: 'ACT Reading', description: 'Active skimming, line evidence & inference under time pressure.' },
  ],
  units: [
    {
      id: 'act_u1_science',
      order: 1,
      branchId: 'act_science',
      title: 'Science & Data Interpretation',
      summary: 'Read figures, identify independent/dependent variables, interpolate trends, and evaluate experimental controls fast.',
      prerequisiteSummary: 'No memorized science trivia required — 70%+ comes straight from tables and graphs.',
      lessons: [
        {
          id: 'act_sci_l1',
          order: 1,
          title: 'Reading Figures, Trends & Experimental Controls',
          singleConceptFocus: 'Extracting direct vs. inverse trends and identifying independent, dependent, and control variables from charts.',
          estimatedMinutes: 12,
          recommendedTimerSeconds: 360,
          visuals: [
            {
              kind: 'data_table',
              title: 'Sample Experiment: Catalyst Concentration vs. Reaction Time',
              headers: ['Trial', 'Temp (°C)', 'Catalyst (g/L)', 'Reaction Time (s)'],
              rows: [
                ['1', '25', '0.0 (control)', '120'],
                ['2', '25', '1.0', '74'],
                ['3', '25', '2.0', '46'],
                ['4', '25', '4.0', '28'],
              ],
              highlightColumn: 3,
              footnote: 'Held constant across all trials: Temp = 25°C, solution volume = 100 mL.',
              caption: 'As catalyst concentration **increases**, reaction time **decreases** — a classic **inverse (negative) relationship**.',
            },
            {
              kind: 'line_chart',
              title: 'Visualizing the Inverse Trend (Reaction Time vs. Catalyst)',
              yLabel: 'Reaction Time (s)',
              labels: ['0 g/L', '1 g/L', '2 g/L', '4 g/L'],
              series: [{ label: 'Trial Series (25°C)', values: [120, 74, 46, 28] }],
              caption: 'Steeper drop at low concentrations, flattening out toward higher concentrations — ideal for interpolation.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'Should you read all 5 paragraphs of an ACT Science passage before looking at Question 1?',
            plainExplanation:
              'Almost NEVER! Go straight to the **axes, units, and column headers**. Every clean experiment tests ONE **independent variable** (what the scientist changes), measures ONE **dependent variable** (the outcome), and holds **control variables** constant for a fair test.',
            whyItExists: 'ACT Science gives only 35 minutes for 40 questions — reading charts first unlocks massive pacing speed.',
            realWorldAnalogy: 'When reading a weather forecast, you look at the temperature line graph first, not the meteorologist’s biography.',
            prerequisiteConnection: 'Basic coordinate reading.',
            definitions: [
              { term: 'Independent Variable', symbol: 'IV (x-axis)', meaning: 'The factor deliberately changed by the researcher.' },
              { term: 'Dependent Variable', symbol: 'DV (y-axis)', meaning: 'The measured result that responds to the IV.' },
              { term: 'Interpolation', symbol: 'x_{\\text{between}}', meaning: 'Estimating a value BETWEEN two measured data points.' },
            ],
          },
          stage2Examples: [
            {
              id: 'act_sci_l1_ex1', difficulty: 'Easy', title: 'Fast Interpolation from a Table',
              problem: 'Using the Catalyst Table above, estimate the reaction time at $3.0\\text{ g/L}$.',
              steps: [
                { stepNumber: 1, expression: '\\text{Between } 2.0\\text{ g/L } (46\\text{ s}) \\text{ and } 4.0\\text{ g/L } (28\\text{ s})', whyNecessary: 'Locate the two bounding rows cleanly.' },
                { stepNumber: 2, expression: '28 < t < 46 \\approx 37\\text{ s}', whyNecessary: 'Because the curve slopes gently downward, the true value sits cleanly between $28$ and $46$.' },
              ],
              finalAnswer: 'Between $28\\text{ s}$ and $46\\text{ s}$ ($\\approx 35$–$37\\text{ s}$)', keyTakeaway: 'Eliminate ACT choices outside the bounding rows instantly!',
            },
          ],
          stage3Practice: [
            mcqPractice('act_sci_l1_p1', 'Variables', 'In the Catalyst Table, which is the **dependent variable**?', ['Trial number', 'Temperature (°C)', 'Catalyst (g/L)', 'Reaction Time (s)'], 3, ['Ask: what did the scientist MEASURE as the result?'], 'Correct: Reaction Time (s) responds to catalyst amount.', 'Catalyst is changed (IV), temp is constant (control), and reaction time is measured (DV).', 'Mixing up IV and DV.'),
            mcqPractice('act_sci_l1_p2', 'Trends', 'As catalyst concentration rose from $0$ to $4.0\\text{ g/L}$, reaction time:', ['Increased steadily', 'Decreased monotonically', 'Stayed constant', 'Peaked at $2.0\\text{ g/L}$'], 1, ['Scan column 4 top to bottom: 120 → 74 → 46 → 28.'], 'Yes! Every step dropped lower.', 'Values fall consistently: inverse relationship.', 'Misreading speed vs. time.'),
            mcqPractice('act_sci_l1_p3', 'Extrapolation', 'If tested at $6.0\\text{ g/L}$, reaction time would MOST likely be:', ['Greater than $120\\text{ s}$', 'Between $46$ and $74\\text{ s}$', 'Less than $28\\text{ s}$', 'Exactly $46\\text{ s}$'], 2, ['Continue the downward curve past $4.0\\text{ g/L}$ ($28\\text{ s}$).'], 'Exact — below $28\\text{ s}$ fits the trend.', 'Time shrinks as catalyst increases.', 'Stopping at the last measured row.'),
            tfPractice('act_sci_l1_p4', 'Fair Test Controls', 'Trial 1 ($0.0\\text{ g/L}$ catalyst) serves as the experimental control baseline.', true, ['A control omits the tested treatment for comparison.'], 'Correct — lets scientists verify the catalyst actually mattered.', 'Baseline comparison confirms effect.', 'None.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('act_sci_l1_q1', 'Variables', 'Temperature stayed at $25^\\circ\\text{C}$ in every trial. Temperature is a:', ['Dependent variable', 'Independent variable', 'Controlled variable', 'Extraneous outlier'], 2, 'Constants held equal across trials are controls.', 'Unchanged = control.', 'Confusing with IV.'),
            mcqQuiz('act_sci_l1_q2', 'Interpolation', 'Between Trial 2 ($74\\text{ s}$) and Trial 3 ($46\\text{ s}$), reaction time at $1.5\\text{ g/L}$ is closest to:', ['$18\\text{ s}$', '$60\\text{ s}$', '$95\\text{ s}$', '$130\\text{ s}$'], 1, 'Midway between $74$ and $46$ is $60\\text{ s}$.', 'Interpolate strictly between bounds.', 'Reading wrong column.'),
            tfQuiz('act_sci_l1_q3', 'Inverse Trend', 'A downward-sloping line on an $x$-$y$ plot indicates a direct (positive) relationship.', false, 'Downward slope = inverse (negative) relationship.', 'As $x$ rises, $y$ falls → inverse.', 'Confusing slope signs.'),
            mcqQuiz('act_sci_l1_q4', 'Design', 'To test temperature effects cleanly, what must scientists hold constant?', ['Reaction time', 'Catalyst concentration', 'Temperature', 'Trial number'], 1, 'Change ONLY temperature; keep catalyst fixed.', 'One independent variable at a time.', 'Changing two variables together.'),
          ],
        },
      ],
      unitExam: {
        id: 'act_u1_exam',
        title: 'ACT Science Unit 1 Test',
        passingScoreRatio: 0.75,
        recommendedTimerSeconds: 420,
        questions: [
          mcqQuiz('act_u1_e1', 'Variables', 'The variable plotted on the vertical ($y$) axis is usually the:', ['Control', 'Dependent variable', 'Independent variable', 'Constant'], 1, 'DV sits on the $y$-axis.', 'Axis convention.', 'Swapping axes.', 'act_sci_l1'),
          mcqQuiz('act_u1_e2', 'Trends', 'If pressure doubles whenever volume halves, the relationship is:', ['Direct', 'Inverse', 'Constant', 'Random'], 1, 'One rises while the other falls.', 'Boyle’s law inverse trend.', 'None.', 'act_sci_l1'),
          tfQuiz('act_u1_e3', 'Controls', 'Changing TWO variables simultaneously ruins causal conclusions.', true, 'Cannot tell which variable caused the change.', 'Classic fair-test flaw.', 'None.', 'act_sci_l1'),
          mcqQuiz('act_u1_e4', 'Interpolation', 'Data: $x=10\\to 20$, $x=20\\to 40$. Predict $y$ at $x=15$.', ['$10$', '$30$', '$55$', '$80$'], 1, 'Linear midpoint is $30$.', 'Interpolate between 20 and 40.', 'None.', 'act_sci_l1'),
          mcqQuiz('act_u1_e5', 'Pacing', 'In ACT Science, best first step on Data Representation passages:', ['Memorize all prose', 'Read axis labels, units & trendlines', 'Solve hardest passage first', 'Skip units'], 1, 'Axes & units answer most items fast.', 'Saves 10+ minutes.', 'Slow reading trap.', 'act_sci_l1'),
          tfQuiz('act_u1_e6', 'Extrapolation', 'Predicting beyond the highest measured data point is called extrapolation.', true, 'Inside = interpolation; outside = extrapolation.', 'Key term.', 'Swapping terms.', 'act_sci_l1'),
          mcqQuiz('act_u1_e7', 'Units', 'Why check graph units like mL vs L?', ['Avoid factor-of-1000 traps', 'Always ignore units', 'Units never differ', 'Only for math'], 0, 'Unit mismatches are a classic ACT trap.', 'Check units explicitly.', 'None.', 'act_sci_l1'),
          tfQuiz('act_u1_e8', 'Baseline', 'A trial with $0$ fertilizer tests the control growth rate.', true, 'Serves as untreated baseline.', 'Control group.', 'None.', 'act_sci_l1'),
        ],
      },
    },

    {
      id: 'act_u2_math',
      order: 2,
      branchId: 'act_math',
      title: 'ACT Math: Right-Triangle Trig, Matrices & Pacing',
      summary: 'Build fast reflexes for ACT Math questions 31–60: SOH-CAH-TOA, matrix dimensions, and probability.',
      prerequisiteSummary: 'Basic algebra & geometry.',
      lessons: [
        {
          id: 'act_m_l1',
          order: 1,
          title: 'ACT High-Yield Trig & Matrix Rules',
          singleConceptFocus: 'Computing trig ratios on right triangles and checking matrix multiplication compatibility.',
          estimatedMinutes: 10,
          recommendedTimerSeconds: 360,
          visuals: [
            {
              kind: 'geometry_triangle',
              title: '5–12–13 Right Triangle (Favorite ACT Triple)',
              sideA: 'opp = 5', sideB: 'adj = 12', hypotenuse: 'hyp = 13', angleLabel: 'θ', highlight: 'angle',
              caption: 'Memorizing 3-4-5, 5-12-13, and 8-15-17 lets you finish trig items in 15 seconds!',
            },
          ],
          stage1Intro: {
            hookQuestion: 'How does knowing $5$-$12$-$13$ save you from using a calculator on ACT trig problems?',
            plainExplanation:
              'ACT Math puts 60 questions into 60 minutes — **target 20 min on Q1–30** to save **40 min for Q31–60**. On matrices, $(m \\times n) \\cdot (n \\times p) = (m \\times p)$: **inner numbers MUST match**, outer numbers give result size.',
            whyItExists: 'Matrices and SOH-CAH-TOA appear on almost every official ACT test form.',
            realWorldAnalogy: 'Dominoes only connect when the touching ends show the same number!',
            prerequisiteConnection: 'Pythagorean theorem & basic ratios.',
            definitions: [{ term: 'Matrix Product', symbol: '(m\\times n)(n\\times p) = m\\times p', meaning: 'Valid only when columns of first = rows of second.' }],
          },
          stage2Examples: [
            {
              id: 'act_m_l1_ex1', difficulty: 'Intermediate', title: 'Matrix Compatibility',
              problem: 'Can a $2 \\times 3$ matrix multiply a $3 \\times 4$ matrix on the right?',
              steps: [
                { stepNumber: 1, expression: '(2 \\times \\mathbf{3}) \\cdot (\\mathbf{3} \\times 4)', whyNecessary: 'Compare inner numbers ($3$ and $3$).' },
                { stepNumber: 2, expression: '\\text{Result size} = 2 \\times 4', whyNecessary: 'Outer numbers give the dimensions of the product.' },
              ],
              finalAnswer: 'Yes, $2 \\times 4$', keyTakeaway: 'Inner must match; outer survives.',
            },
          ],
          stage3Practice: [
            mcqPractice('act_m_l1_p1', 'Trig', 'In a right triangle, $\\sin\\theta = 5/13$. What is $\\cos\\theta$ (acute $\\theta$)?', ['$5/12$', '$8/13$', '$12/13$', '$13/12$'], 2, ['Use 5-12-13 triple.'], 'Correct: $12/13$.', 'Adjacent leg is $12$, so $\\cos\\theta = 12/13$.', 'Subtracting $13-5=8$.'),
            mcqPractice('act_m_l1_p2', 'Matrices', 'Resulting size of $(4 \\times 3) \\cdot (3 \\times 2)$?', ['$3 \\times 3$', '$4 \\times 2$', '$2 \\times 4$', 'Undefined'], 1, ['Inner $3=3$ matches; keep outer numbers.'], 'Exact: $4 \\times 2$.', 'Keep outer dimensions $4 \\times 2$.', 'Keeping inner numbers.'),
            fibPractice('act_m_l1_p3', 'Pacing', 'If you spend 20 minutes on Q1–30, how many minutes remain for Q31–60 on the 60-min ACT Math?', ['40'], ['Subtract $60 - 20$.'], 'Yes — protect those 40 minutes for harder items!', '$60 - 20 = 40$ minutes.', 'Spending 1 min each evenly.'),
            tfPractice('act_m_l1_p4', 'Matrices', 'Matrix multiplication is always commutative ($AB = BA$).', false, ['Try $(2\\times 3)(3\\times 4)$ vs $(3\\times 4)(2\\times 3)$!'], 'Good catch! Order matters — $BA$ may not even be defined.', 'Order of multiplication changes dimensions and values.', 'Treating matrices like regular numbers.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('act_m_l1_q1', 'Trig', 'Acute $\\tan\\theta = 8/15$. What is $\\sin\\theta$?', ['$8/17$', '$15/17$', '$17/8$', '$8/23$'], 0, '8-15-17 triple gives hypotenuse $17$.', 'Opposite $= 8$, hypotenuse $= 17$.', 'Adding legs.'),
            mcqQuiz('act_m_l1_q2', 'Matrices', 'Product size of $(1 \\times 3) \\cdot (3 \\times 5)$?', ['$3 \\times 3$', '$1 \\times 5$', '$5 \\times 1$', 'Undefined'], 1, 'Outer dimensions: $1 \\times 5$.', 'Match inner $3=3$.', 'Swapping order.'),
            tfQuiz('act_m_l1_q3', 'Triples', '$7, 24, 25$ is a valid right-triangle triple.', true, '$49 + 576 = 625 = 25^2$.', 'Classic triple.', 'None.'),
            fibQuiz('act_m_l1_q4', 'Probability', 'A bag has $3$ red and $5$ blue marbles. Enter $P(\\text{red})$ as a fraction like `3/8`.', ['3/8'], '3 favorable out of 8 total.', 'Divide red by total ($3+5=8$).', 'Using $3/5$.'),
          ],
        },
      ],
      unitExam: {
        id: 'act_u2_exam',
        title: 'ACT Math Unit 2 Test',
        passingScoreRatio: 0.75,
        recommendedTimerSeconds: 480,
        questions: [
          mcqQuiz('act_u2_e1', 'Trig', '$\\cos\\theta = 3/5$ (acute). $\\sin\\theta$?', ['$4/5$', '$3/4$', '$5/4$', '$2/5$'], 0, '3-4-5 triple.', 'Opp = 4.', 'None.', 'act_m_l1'),
          mcqQuiz('act_u2_e2', 'Matrices', 'Size of $(2\\times 5)(5\\times 1)$?', ['$5\\times 5$', '$2\\times 1$', '$1\\times 2$', 'Undefined'], 1, 'Outer dims $2\\times 1$.', 'Inner dims match.', 'None.', 'act_m_l1'),
          fibQuiz('act_u2_e3', 'Probability', 'Probability of rolling an even number on a fair 6-sided die (fraction or decimal).', ['0.5', '1/2'], '3 even / 6 total = 1/2.', 'Outcomes 2,4,6.', 'None.', 'act_m_l1'),
          tfQuiz('act_u2_e4', 'Matrices', '$(2\\times 3)$ can multiply $(2\\times 4)$.', false, 'Inner $3 \\neq 2$.', 'Undefined product.', 'None.', 'act_m_l1'),
          mcqQuiz('act_u2_e5', 'Trig', 'Hypotenuse of legs $9, 12$?', ['$15$', '$18$', '$21$', '$13$'], 0, '3×(3-4-5) = 9-12-15.', 'Scale triple.', 'Adding legs.', 'act_m_l1'),
          fibQuiz('act_u2_e6', 'Trig', 'If $\\tan\\theta = 1$ (acute), angle in degrees?', ['45'], '45-45-90 right triangle.', 'Opp = adj.', 'None.', 'act_m_l1'),
          tfQuiz('act_u2_e7', 'Pacing', 'Q1–30 are generally faster than Q31–60 on the ACT.', true, 'Bank time early for late STEM items.', 'Smart pacing.', 'None.', 'act_m_l1'),
          mcqQuiz('act_u2_e8', 'Matrices', 'If $A$ is $3\\times 2$ and $B$ is $2\\times 3$, size of $BA$?', ['$3\\times 3$', '$2\\times 2$', 'Undefined', '$2\\times 3$'], 1, '$(2\\times 3)(3\\times 2) = 2\\times 2$.', 'Watch order $BA$!', 'Computing $AB$.', 'act_m_l1'),
        ],
      },
    },

    {
      id: 'act_u3_eng_read',
      order: 3,
      branchId: 'act_english',
      title: 'ACT English & Reading Strategy',
      summary: 'Eliminate wordiness, fix comma splices, and answer Reading evidence items rapidly.',
      prerequisiteSummary: 'Basic grammar & comprehension.',
      lessons: [
        {
          id: 'act_eng_l1',
          order: 1,
          title: 'Conciseness, Punctuation & Active Reading',
          singleConceptFocus: 'Choosing the shortest grammatically complete option and anchoring ACT Reading answers to exact text.',
          estimatedMinutes: 10,
          recommendedTimerSeconds: 300,
          stage1Intro: {
            hookQuestion: 'On ACT English, when two choices are both grammatically correct, which one almost always wins?',
            plainExplanation:
              'The **shortest, clearest choice** that preserves essential meaning! Avoid redundancies ("past history", "repeat again", "at this point in time"). On **ACT Reading** (35 min for 40 Qs), spend 2–3 minutes mapping paragraph topics, then verify every answer against exact passage wording.',
            whyItExists: 'ACT English rewards ruthless economy and punctuation precision.',
            realWorldAnalogy: 'Editing a scientific paper to delete fluff while keeping every fact intact.',
            prerequisiteConnection: 'SAT clause boundaries.',
            definitions: [{ term: 'Redundancy', symbol: '\\text{cut duplicates}', meaning: 'Saying the same idea twice unnecessarily (e.g., "free gift").' }],
          },
          stage2Examples: [
            {
              id: 'act_eng_l1_ex1', difficulty: 'Easy', title: 'Cutting Redundancy',
              problem: 'Revise: "The telescope returned back to Earth after orbiting for a period of three years."',
              steps: [
                { stepNumber: 1, expression: '"returned back" \\to "returned"', whyNecessary: '"Returned" already means going back.' },
                { stepNumber: 2, expression: '"for a period of three years" \\to "for three years"', whyNecessary: 'Shorter and clearer with zero lost meaning.' },
              ],
              finalAnswer: '"The telescope returned to Earth after orbiting for three years."', keyTakeaway: 'When in doubt on meaning-preserving style items, shorter wins!',
            },
          ],
          stage3Practice: [
            mcqPractice('act_eng_l1_p1', 'Clause Joining', 'Which joins two independent clauses correctly?', ['The probe launched, it reached orbit.', 'The probe launched; it reached orbit.', 'The probe launched, however it reached orbit.', 'The probe launched it reached orbit.'], 1, ['Semicolon or period joins two full sentences.'], 'Correct: semicolon works cleanly.', 'Only option B avoids a comma splice or run-on.', 'Lone comma trap.'),
            mcqPractice('act_eng_l1_p2', 'Conciseness', 'Best replacement for "at this current moment in time"?', ['now', 'currently right now', 'in the present time period', 'at the moment right now'], 0, ['Pick the shortest non-redundant phrasing.'], 'Exact: "now" communicates the full meaning.', 'ACT favors brevity when grammar matches.', 'Choosing verbose phrases.'),
            tfPractice('act_eng_l1_p3', 'ACT Reading', 'Every correct ACT Reading answer is directly supported by text in the passage.', true, ['If you have to invent outside assumptions, eliminate it.'], 'Right — stay strictly inside the text.', 'Eliminate extreme or unsupported claims.', 'Over-inferring.'),
            mcqPractice('act_eng_l1_p4', 'Redundancy', 'Remove the redundant word: "The team collaborated together on the code."', ['team', 'together', 'code', 'NO CHANGE'], 1, ['"Collaborated" already means working together.'], 'Yes! Drop "together".', 'Cut duplicate meaning.', 'Leaving "NO CHANGE".'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('act_eng_l1_q1', 'Conciseness', 'Cleanest edit: "Because of the fact that it froze..."', ['Since it froze', 'Due to the reason it froze', 'Because of freezing occurring', 'NO CHANGE'], 0, 'Short and clear.', 'Remove filler.', 'Wordy choice.'),
            mcqQuiz('act_eng_l1_q2', 'Punctuation', 'Choose the right edit: "The stars shone brightly___ however, clouds approached."', [',', ';', ' (none)', ', and however'], 1, 'Semicolon before "however," between two ICs.', 'Avoid comma splice.', 'Lone comma.'),
            tfQuiz('act_eng_l1_q3', 'Reading Trap', 'Choices with "always" or "never" should be checked extra carefully on ACT Reading.', true, 'Extreme absolutes are rarely supported by nuanced passages.', 'Verify exact wording.', 'None.'),
            mcqQuiz('act_eng_l1_q4', 'Redundancy', 'Cut redundancy: "In my personal opinion, I think..."', ['I think', 'In my own personal opinion', 'Personally I myself think', 'NO CHANGE'], 0, 'All four phrases mean the same thing.', 'Keep one clean phrase.', 'Leaving redundant intro.'),
          ],
        },
      ],
      unitExam: {
        id: 'act_u3_exam',
        title: 'ACT English & Reading Unit Test',
        passingScoreRatio: 0.75,
        recommendedTimerSeconds: 420,
        questions: [
          mcqQuiz('act_u3_e1', 'Conciseness', 'Replace "each and every student":', ['every student', 'all each students', 'every single individual student', 'NO CHANGE'], 0, 'Eliminates duplicate wording.', 'Short wins.', 'None.', 'act_eng_l1'),
          mcqQuiz('act_u3_e2', 'Punctuation', '"We ran the script___ the graph updated."', [',', ';', ' (none)', ', therefore'], 1, 'Semicolon joins two ICs.', 'Fix comma splice.', 'None.', 'act_eng_l1'),
          mcqQuiz('act_u3_e3', 'Redundancy', 'Fix "unexpected surprise":', ['surprise', 'very unexpected surprise', 'surprising unexpected event', 'NO CHANGE'], 0, 'Surprises are already unexpected.', 'Cut redundancy.', 'None.', 'act_eng_l1'),
          tfQuiz('act_u3_e4', 'Reading', 'Mapping 1-line paragraph summaries helps locate answers faster.', true, 'Speeds up evidence hunting.', 'Active reading.', 'None.', 'act_eng_l1'),
          mcqQuiz('act_u3_e5', 'Agreement', 'The stack of essays ___ on the desk.', ['sit', 'sits', 'are sitting', 'were sitting'], 1, 'Singular "stack" → "sits".', 'Ignore "of essays".', 'Plural trap.', 'act_eng_l1'),
          mcqQuiz('act_u3_e6', 'Reading Evidence', 'When a Reading answer looks plausible from outside knowledge, you should:', ['Pick it immediately', 'Verify if the passage actually states it', 'Ignore the passage', 'Assume it is right'], 1, 'Always ground answers in text.', 'Text rule.', 'Outside knowledge trap.', 'act_eng_l1'),
          tfQuiz('act_u3_e7', 'ACT English', 'DELETE/OMIT is frequently the right answer when a sentence adds irrelevant trivia.', true, 'Always test omitting underlined fluff.', 'Brevity rule.', 'Fear of DELETE.', 'act_eng_l1'),
          mcqQuiz('act_u3_e8', 'Punctuation', 'Use a colon ONLY after:', ['A dependent fragment', 'A complete independent clause', 'A preposition', 'A single verb like "is:"'], 1, 'Colons introduce lists/explanations after a full sentence.', 'IC: explanation.', 'Putting colon after "including".', 'act_eng_l1'),
        ],
      },
    },
  ],
};
