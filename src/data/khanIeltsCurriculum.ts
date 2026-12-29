import type { KhanCourse } from '../types/khanMastery';
import { mcqPractice, mcqQuiz, tfPractice, tfQuiz } from './khanCurriculumHelpers';

export const KHAN_IELTS_COURSE: KhanCourse = {
  id: 'ielts_mastery_full',
  title: 'IELTS Academic Preparation Course',
  shortTitle: 'IELTS Academic',
  subject: 'ielts',
  levelLabel: 'Band 5.5 → 8.0 Strategy',
  isCoreTrack: true,
  createdAt: '2026-12-27T00:00:00.000Z',
  description:
    'Complete 4-branch IELTS Academic course across Listening (browser audio drills), Reading (TFNG & inference), Writing (Task 1 charts & Task 2 essays with AI rubric feedback), and Speaking (Part 1–3 simulator).',
  pacingNote: 'All AI writing/speaking scores are practice estimates — NOT official IELTS examiner band scores.',
  prerequisites: ['Intermediate English reading & writing ability; headphones optional for Listening audio.'],
  branches: [
    { id: 'listening', label: 'Listening', description: 'Audio note-taking, signposts & distractor traps.' },
    { id: 'reading', label: 'Reading', description: 'TFNG, skimming, scanning & inference strategies.' },
    { id: 'writing', label: 'Writing', description: 'Task 1 data overview + Task 2 essays with AI rubric feedback.' },
    { id: 'speaking', label: 'Speaking', description: 'Interactive Part 1–3 cue cards & transcript/mic practice.' },
  ],
  units: [
    // UNIT 1: Listening
    {
      id: 'ielts_u1_listening',
      order: 1,
      branchId: 'listening',
      title: 'Listening: Note-Taking & Distractor Traps',
      summary: 'Train your ear to catch speaker self-corrections, signpost words, and exact spelling/number accuracy.',
      prerequisiteSummary: 'Basic spoken English comprehension.',
      lessons: [
        {
          id: 'ielts_l1_l1',
          order: 1,
          title: 'Spotting Distractors & Self-Corrections in Audio',
          singleConceptFocus: 'Waiting until the speaker finishes a thought before locking in times, prices, or room numbers.',
          estimatedMinutes: 10,
          recommendedTimerSeconds: 300,
          ieltsInteractive: {
            kind: 'listening_audio',
            title: 'Part 1 Practice Audio: Campus Library Registration',
            instructions: 'Press Play Audio (uses your browser’s built-in speech synthesizer) and listen carefully for corrections to the opening hour, booking fee, and room number before answering the questions below.',
            accentHint: 'Listen for words like "actually", "sorry, I meant", and "used to be".',
            noteTakingCue: 'Jot down BOTH the first number and the corrected number, then cross out the old one.',
            speakerScript:
              'Good morning, welcome to the university science library. Normally our study pods open at eight thirty on weekdays, oh actually, since the winter schedule started last Monday, they open at nine fifteen. A single pod used to cost ten pounds per hour, though for registered undergraduates it is completely free if you book in advance. If you need technical help, head to Room 204 — wait, sorry, IT relocated last week to Room 312 on the third floor next to the printer station. Please remember to bring your student card, and write down my extension, 4490.',
          },
          stage1Intro: {
            hookQuestion: 'Why do IELTS Listening candidates often write down the FIRST number they hear and lose easy marks?',
            plainExplanation:
              'IELTS audio purposefully includes **distractors**: a speaker mentions an initial time, price, or room, then corrects it (*"actually..."*, *"sorry, I meant..."*, *"until last week..."*). Always stay alert for the **pivot word** before writing your final answer.',
            whyItExists: 'Part 1 & 2 errors cost easy Band 7+ points even when your English is strong.',
            realWorldAnalogy: 'Like taking a flight announcement where Gate 12 is updated to Gate 18 at the end of the sentence.',
            prerequisiteConnection: 'Careful active listening.',
            definitions: [
              { term: 'Distractor', symbol: '\\text{trap}', meaning: 'A plausible detail mentioned early that is later changed or ruled out.' },
              { term: 'Signpost Word', symbol: '\\text{pivot}', meaning: 'Words like *actually, however, instead, revised* signaling the real answer.' },
            ],
          },
          stage2Examples: [
            {
              id: 'ielts_l1_ex1', difficulty: 'Easy', title: 'Handling a Time Correction',
              problem: 'Audio: "We planned the seminar for 2:00 PM, though the hall is free at 3:30 PM instead."',
              steps: [
                { stepNumber: 1, expression: '\\text{Initial mention: 2:00 PM}', whyNecessary: 'Record it lightly — do not commit yet.' },
                { stepNumber: 2, expression: '\\text{Pivot: "though ... instead" → 3:30 PM}', whyNecessary: 'The updated detail is the true answer.' },
              ],
              finalAnswer: '3:30 PM', keyTakeaway: 'Never stop listening the moment you hear a matching keyword.',
            },
          ],
          stage3Practice: [
            mcqPractice('ielts_l1_p1', 'Distractors', 'In the practice audio, what time do study pods open under the winter schedule?', ['8:30 AM', '9:00 AM', '9:15 AM', '10:00 AM'], 2, ['Listen for "actually, since the winter schedule started..."'], 'Correct: 9:15 AM (8:30 AM was the distractor!).', '8:30 AM is the normal time before the speaker corrected it to 9:15 AM.', 'Locking in the first number heard.'),
            mcqPractice('ielts_l1_p2', 'Distractors', 'Where is the IT help desk located NOW?', ['Room 204', 'Room 312', 'Room 449', 'Ground floor'], 1, ['Listen for "sorry, IT relocated last week to..."'], 'Yes! Room 312 (204 was the old location).', 'Room 204 was before IT relocated.', 'Missing self-correction cues.'),
            mcqPractice('ielts_l1_p3', 'Detail Accuracy', 'What is the hourly fee for registered undergraduates booking in advance?', ['£10', '£5', 'Free', '£2'], 2, ['Listen to the contrast after "used to cost ten pounds".'], 'Exact: completely free for registered undergraduates.', '"Used to cost" signals the past price, not the current one.', 'Missing tense shift ("used to").'),
            tfPractice('ielts_l1_p4', 'Spelling', 'In official IELTS Listening, spelling mistakes on answers are marked incorrect.', true, ['Exact spelling and singular/plural matter!'], 'Correct — always double-check spelling in transfer time.', 'Accuracy is required on completion tasks.', 'None.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('ielts_l1_q1', 'Distractors', 'Speaker: "Please send the form to 14 Oak Road — no, sorry, 40 Oak Road." Answer?', ['14 Oak Road', '40 Oak Road', 'Both', 'Neither'], 1, 'Self-correction picks 40 Oak Road.', 'Listen past "no, sorry".', 'Stopping early.'),
            mcqQuiz('ielts_l1_q2', 'Numbers', 'Which phrase signals an upcoming correction?', ['In addition', 'Actually, I meant', 'For example', 'Similarly'], 1, '"Actually, I meant" pivots to the real detail.', 'Classic signpost.', 'None.'),
            tfQuiz('ielts_l1_q3', 'Note-taking', 'Jotting both the old and corrected value prevents losing track in Part 1.', true, 'Crossing out old details keeps answers clean.', 'Effective strategy.', 'None.'),
            mcqQuiz('ielts_l1_q4', 'Audio Detail', 'In the Campus Library audio, what is the speaker’s phone extension?', ['2040', '3120', '4490', '9150'], 2, 'Ends with extension 4490.', 'Replay audio to catch the last sentence.', 'Rushing off audio.'),
          ],
        },
      ],
      unitExam: {
        id: 'ielts_u1_exam',
        title: 'IELTS Listening Unit Test',
        passingScoreRatio: 0.75,
        questions: [
          mcqQuiz('ielts_u1_e1', 'Distractors', 'Audio says "The bus leaves at 10:15, wait — on Sundays it is 10:45." For Sunday, answer:', ['10:15', '10:45', '11:00', '10:30'], 1, 'Sunday correction is 10:45.', 'Catch pivot word.', 'First-number trap.', 'ielts_l1_l1'),
          tfQuiz('ielts_u1_e2', 'Spelling', 'Writing "recieve" instead of "receive" still gets full credit.', false, 'Spelling must be correct.', 'Exact spelling counts.', 'None.', 'ielts_l1_l1'),
          mcqQuiz('ielts_u1_e3', 'Signposts', 'Best clue for a lecturer’s main change of mind?', ['"Furthermore"', '"However, newer studies show"', '"For instance"', '"Firstly"'], 1, 'Contrast pivot signals key point.', 'Listen for contrast.', 'None.', 'ielts_l1_l1'),
          mcqQuiz('ielts_u1_e4', 'Word Limits', 'Instruction says "NO MORE THAN TWO WORDS". Which is valid?', ['a green electric car', 'electric car', 'very fast red bus', 'three small dogs'], 1, '2 words exactly.', 'Strictly obey word limit.', 'Exceeding limit.', 'ielts_l1_l1'),
          tfQuiz('ielts_u1_e5', 'Distractors', 'Past tense ("used to be £5") often warns of a distractor.', true, 'Current price usually follows.', 'Tense cue.', 'None.', 'ielts_l1_l1'),
          mcqQuiz('ielts_u1_e6', 'Strategy', 'When should you read upcoming questions in IELTS Listening?', ['Never', 'During the pause before audio starts', 'After the exam ends', 'While talking'], 1, 'Pre-read to predict word type (noun/number/date).', 'Predict answer category.', 'Listening blindly.', 'ielts_l1_l1'),
          mcqQuiz('ielts_u1_e7', 'Prediction', '"Arrive before ____." You should listen for:', ['An adjective', 'A time or date', 'A person’s name', 'A color'], 1, 'Preposition "before" predicts a time.', 'Grammar prediction.', 'None.', 'ielts_l1_l1'),
          tfQuiz('ielts_u1_e8', 'Audio', 'In IELTS Listening you hear the main recording ONLY once.', true, 'Focus fully on the first play.', 'Real test rule.', 'Assuming replay.', 'ielts_l1_l1'),
        ],
      },
    },

    // UNIT 2: Reading
    {
      id: 'ielts_u2_reading',
      order: 2,
      branchId: 'reading',
      title: 'Reading: True / False / Not Given & Inference',
      summary: 'Master the exact logical boundary separating FALSE (contradiction) from NOT GIVEN (missing detail).',
      prerequisiteSummary: 'Basic academic reading.',
      lessons: [
        {
          id: 'ielts_r1_l1',
          order: 1,
          title: 'Mastering True / False / Not Given (TFNG)',
          singleConceptFocus: 'Testing statement claims strictly against passage facts — never guessing missing information as FALSE.',
          estimatedMinutes: 12,
          recommendedTimerSeconds: 420,
          visuals: [
            {
              kind: 'data_table',
              title: 'TFNG Decision Test',
              headers: ['Mark', 'Exact Meaning', 'Quick Test'],
              rows: [
                ['TRUE', 'Passage agrees directly (often paraphrased)', 'Can I write the exact opposite and make it contradict the text?'],
                ['FALSE', 'Passage directly CONTRADICTS the statement', 'Can I point to a sentence proving this statement is IMPOSSIBLE?'],
                ['NOT GIVEN', 'Passage neither confirms NOR contradicts it', 'Is this detail simply absent or uncompared?'],
              ],
              caption: 'Never turn a **missing comparison** into FALSE — that is the #1 Band 6→7 trap in IELTS Reading.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'Passage: "Solar output rose in 2024." Statement: "Solar outperformed wind in 2024." Is that FALSE or NOT GIVEN?',
            plainExplanation:
              'It is **NOT GIVEN**! Why? Because the passage never mentions **wind** at all — so it neither confirms nor contradicts the comparison. Choose **FALSE** ONLY when the text directly contradicts the claim.',
            whyItExists: 'TFNG is one of the highest-frequency question types in IELTS Academic Reading.',
            realWorldAnalogy: 'Like a courtroom: "not proven" (NOT GIVEN) is completely different from "proven impossible" (FALSE).',
            prerequisiteConnection: 'Careful keyword scanning.',
            definitions: [{ term: 'Qualifying Words', symbol: '\\text{only, always, most}', meaning: 'Small words that flip TRUE into FALSE or NOT GIVEN.' }],
          },
          stage2Examples: [
            {
              id: 'ielts_r1_ex1', difficulty: 'Intermediate', title: 'Distinguishing FALSE vs. NOT GIVEN',
              problem: 'Passage: "The museum extended weekday evening hours in 2024, though weekend attendance remained steady." Statement: "More visitors came on weekends in 2024."',
              steps: [
                { stepNumber: 1, expression: '\\text{Text: "weekend attendance remained steady"}', whyNecessary: 'Locate exact matching topic (weekends).' },
                { stepNumber: 2, expression: '\\text{"steady"} \\neq \\text{"more visitors"} \\implies \\mathbf{FALSE}', whyNecessary: 'Direct contradiction proves FALSE, not NOT GIVEN.' },
              ],
              finalAnswer: 'FALSE', keyTakeaway: 'Paraphrased contradiction = FALSE; unmentioned topic = NOT GIVEN.',
            },
          ],
          stage3Practice: [
            mcqPractice('ielts_r1_p1', 'TFNG', 'Passage: "Dr. Chen published her glacier study in May." Statement: "Dr. Chen’s study won a national award."', ['TRUE', 'FALSE', 'NOT GIVEN', 'Cannot tell'], 2, ['Does the passage mention any award?'], 'Exact: NOT GIVEN (awards are never mentioned).', 'No contradiction exists; the detail is absent → NOT GIVEN.', 'Marking missing facts as FALSE.'),
            mcqPractice('ielts_r1_p2', 'TFNG', 'Passage: "Only two of the twelve bridges survived the flood." Statement: "Most of the bridges survived."', ['TRUE', 'FALSE', 'NOT GIVEN', 'Cannot tell'], 1, ['2 out of 12 is far below half ("most").'], 'Correct: FALSE (directly contradicted!).', '2/12 contradicts "most".', 'Missing numeric contradiction.'),
            mcqPractice('ielts_r1_p3', 'TFNG', 'Passage: "Urban trees lower summer street temperatures by up to 4°C." Statement: "Planting trees in cities can reduce heat during hot months."', ['TRUE', 'FALSE', 'NOT GIVEN', 'Cannot tell'], 0, ['Check paraphrase: "urban" = "in cities", "summer" = "hot months".'], 'Yes! Clean synonym paraphrase → TRUE.', 'Every element matches via paraphrase.', 'Looking only for identical words.'),
            tfPractice('ielts_r1_p4', 'Reading Strategy', 'IELTS Reading questions for TFNG generally follow the exact order of the passage.', true, ['You can scan sequentially from Q1 onward!'], 'Correct — saves massive scanning time.', 'Questions track passage order.', 'Jumping randomly.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('ielts_r1_q1', 'TFNG', 'Passage: "Coffee sales dipped slightly in April." Statement: "Tea sales rose in April."', ['TRUE', 'FALSE', 'NOT GIVEN', 'Cannot tell'], 2, 'Tea is never mentioned.', 'Unmentioned comparison = NOT GIVEN.', 'Assuming opposite effect.'),
            mcqQuiz('ielts_r1_q2', 'TFNG', 'Passage: "All volunteers received free transit passes." Statement: "Some volunteers had to pay for transit."', ['TRUE', 'FALSE', 'NOT GIVEN', 'Cannot tell'], 1, '"All received free" contradicts "Some had to pay".', 'Direct logical contradiction.', 'Picking NOT GIVEN.'),
            mcqQuiz('ielts_r1_q3', 'TFNG', 'Passage: "The telescope orbits roughly 1.5 million km from Earth." Statement: "The telescope sits on Earth’s surface."', ['TRUE', 'FALSE', 'NOT GIVEN', 'Cannot tell'], 1, 'Orbiting 1.5M km away contradicts being on Earth.', 'Direct contradiction.', 'None.'),
            tfQuiz('ielts_r1_q4', 'Skimming', 'Skimming means reading rapidly for main idea before scanning for specific names/dates.', true, 'Skim for map, scan for details.', 'Core IELTS skill.', 'None.'),
          ],
        },
      ],
      unitExam: {
        id: 'ielts_u2_exam',
        title: 'IELTS Reading Unit Test',
        passingScoreRatio: 0.75,
        questions: [
          mcqQuiz('ielts_u2_e1', 'TFNG', 'Passage: "No one predicted the storm." Statement: "Several forecasters warned of the storm."', ['TRUE', 'FALSE', 'NOT GIVEN', 'Unclear'], 1, '"No one" directly contradicts "several".', 'Logical contradiction.', 'None.', 'ielts_r1_l1'),
          mcqQuiz('ielts_u2_e2', 'TFNG', 'Passage: "The canal opened in 1899." Statement: "The canal was the most expensive project of its decade."', ['TRUE', 'FALSE', 'NOT GIVEN', 'Unclear'], 2, 'Cost is never discussed.', 'Absent comparison = NOT GIVEN.', 'Guessing FALSE.', 'ielts_r1_l1'),
          mcqQuiz('ielts_u2_e3', 'TFNG', 'Passage: "Hybrid cars use less fuel than petrol-only cars in city traffic." Statement: "In urban driving, hybrids consume reduced petrol."', ['TRUE', 'FALSE', 'NOT GIVEN', 'Unclear'], 0, 'Exact synonym paraphrase.', 'TRUE.', 'None.', 'ielts_r1_l1'),
          tfQuiz('ielts_u2_e4', 'Order', 'TFNG answers appear sequentially inside the passage.', true, 'Follow paragraph order.', 'Huge time saver.', 'None.', 'ielts_r1_l1'),
          mcqQuiz('ielts_u2_e5', 'Vocabulary', 'In "The results were *negligible*", the word means:', ['Massive', 'Too small to matter', 'Shocking', 'Incorrect'], 1, 'Negligible = insignificant.', 'Academic vocab.', 'None.', 'ielts_r1_l1'),
          mcqQuiz('ielts_u2_e6', 'Headings', 'Best place to spot a paragraph’s main idea quickly:', ['Only the middle footnote', 'First (topic) & final sentences', 'Random noun list', 'Title only'], 1, 'Academic paragraphs anchor claims at top/bottom.', 'Skim strategy.', 'None.', 'ielts_r1_l1'),
          tfQuiz('ielts_u2_e7', 'Inference', 'On YES/NO/NOT GIVEN, evaluate the writer’s opinion/claims strictly.', true, 'TFNG = facts; YNNG = writer’s views.', 'Key nuance.', 'None.', 'ielts_r1_l1'),
          mcqQuiz('ielts_u2_e8', 'Qualifiers', 'Which word often creates a FALSE statement?', ['often', 'some', 'only', 'may'], 2, 'Absolute words like "only/always/never" are easy to contradict.', 'Watch qualifiers.', 'None.', 'ielts_r1_l1'),
        ],
      },
    },

    // UNIT 3: Writing (Task 1 SVG Chart + Task 2 + Live AI Band-Descriptor Lab)
    {
      id: 'ielts_u3_writing',
      order: 3,
      branchId: 'writing',
      title: 'Writing: Task 1 Overview & Task 2 Essay Lab',
      summary: 'Learn Band 7+ Task 1 overview structure with real chart data and write practice essays for instant AI rubric feedback.',
      prerequisiteSummary: 'Basic paragraph writing.',
      lessons: [
        {
          id: 'ielts_w1_l1',
          order: 1,
          title: 'Task 1 Data Overview & Practice Lab',
          singleConceptFocus: 'Writing a crisp, opinion-free Overview paragraph summarizing main trends before body figures.',
          estimatedMinutes: 15,
          recommendedTimerSeconds: 1200,
          visuals: [
            {
              kind: 'bar_chart',
              title: 'Task 1 Practice Chart: Share of Electricity from Renewables (%)',
              yLabel: 'Percentage (%)',
              unit: '%',
              yMax: 80,
              seriesLabels: ['2010', '2024'],
              bars: [
                { label: 'Solar', value: 6, secondaryValue: 32 },
                { label: 'Wind', value: 14, secondaryValue: 38 },
                { label: 'Hydro', value: 48, secondaryValue: 44 },
                { label: 'Geothermal', value: 8, secondaryValue: 11 },
              ],
              caption: 'Notice the **overall trend**: Solar and Wind surged dramatically, Hydro edged down slightly, and Geothermal stayed modest.',
            },
          ],
          ieltsInteractive: {
            kind: 'writing_lab',
            taskType: 'Task 1',
            title: 'Task 1 Practice: Renewable Electricity Comparison (2010 vs. 2024)',
            prompt: 'The bar chart compares the share of electricity generated by four renewable sources in 2010 and 2024. Summarize the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.',
            minWords: 150,
            recommendedMinutes: 20,
            checklist: [
              'Paraphrase the chart title in 1 opening sentence.',
              'Write a clear Overview summarizing the main trends (NO opinions, NO dumping every number!).',
              'Group rising sources (Solar, Wind) vs. stable/falling sources (Hydro, Geothermal).',
              'Cite accurate figures & units (%) directly from the bar chart.',
            ],
            modelAnswer:
              'The bar chart illustrates the proportion of electricity generated from four renewable sources in 2010 and 2024.\n\nOverall, solar and wind power experienced dramatic growth over the 14-year period, whereas hydropower declined slightly yet remained the single largest source in both years. Geothermal energy accounted for the smallest share throughout.\n\nIn 2010, hydropower led at 48%, well ahead of wind (14%), geothermal (8%), and solar (6%). By 2024, solar output had surged more than fivefold to 32%, while wind nearly tripled to 38% — narrowing the gap sharply with hydropower, which dipped modestly from 48% to 44%. Meanwhile, geothermal rose only slightly from 8% to 11%.',
            bandNotes: 'Band 7+ requires a distinct, accurate Overview summarizing key trends/extremes without personal speculation.',
          },
          stage1Intro: {
            hookQuestion: 'Why do strong writers still get capped at Band 6.0 on IELTS Writing Task 1?',
            plainExplanation:
              'Because they list every single bar in chronological order **without an Overview paragraph** — or they add personal opinions (*"because solar panels got cheaper"*). The chart does NOT explain *why*! Follow the 4-paragraph blueprint: **1. Paraphrase**, **2. Overview** (big-picture trends), **3. Body A**, **4. Body B**.',
            whyItExists: 'Official IELTS Task Achievement explicitly requires a clear overview for Band 7+.',
            realWorldAnalogy: 'An executive summary highlights the headline trends before showing spreadsheet numbers.',
            prerequisiteConnection: 'Objective data reading.',
            definitions: [{ term: 'Task Achievement', symbol: '25\\%', meaning: 'One of 4 equal IELTS Writing scoring criteria alongside Coherence, Lexical Resource, and Grammar.' }],
          },
          stage2Examples: [
            {
              id: 'ielts_w1_ex1', difficulty: 'Intermediate', title: 'Weak vs. Band 7+ Overview',
              problem: 'Compare two Overviews for the chart above.',
              steps: [
                { stepNumber: 1, expression: '\\text{Weak: "Solar was 6% in 2010 and 32% in 2024 because governments cared."}', whyNecessary: 'Dumps raw numbers inside overview AND invents an opinion not in the chart.' },
                { stepNumber: 2, expression: '\\text{Band 7+: "Overall, solar and wind rose sharply, while hydro fell slightly yet stayed largest."}', whyNecessary: 'Captures trend + extreme cleanly with zero speculation.' },
              ],
              finalAnswer: 'Use high-level trend grouping in your Overview.', keyTakeaway: 'Never write "because" to guess unshown causes in Task 1.',
            },
          ],
          stage3Practice: [
            mcqPractice('ielts_w1_p1', 'Task 1 Overview', 'What is MANDATORY for Band 7+ Task Achievement in Task 1?', ['Personal opinion on causes', 'A clear Overview summarizing main trends', 'Writing 400+ words', 'Listing every number in the overview'], 1, ['Check official IELTS Task 1 criteria.'], 'Correct: a clear overview of main trends/extremes.', 'Always include an overview summarizing big-picture trends.', 'Skipping the overview.'),
            tfPractice('ielts_w1_p2', 'Objectivity', 'In Task 1, adding "This proves countries should invest more" raises your score.', false, ['Task 1 is strictly objective data reporting!'], 'Good catch — opinions lower Task Achievement.', 'Save opinions for Task 2 essays.', 'Mixing Task 2 style into Task 1.'),
            mcqPractice('ielts_w1_p3', 'Trend Language', 'Solar grew from $6\\%$ to $32\\%$. Which phrase is accurate AND academic?', ['dropped modestly', 'surged more than fivefold', 'remained completely flat', 'declined marginally'], 1, ['Check $32 / 6 \\approx 5.33$.'], 'Exact! Over five times larger.', '$32 \\div 6 > 5$, so "more than fivefold" is precise.', 'Vague verbs.'),
            mcqPractice('ielts_w1_p4', 'Minimum Length', 'Minimum recommended word count for IELTS Task 1?', ['100 words', '150 words', '250 words', '350 words'], 1, ['Task 1 = 150 words (20 min); Task 2 = 250 words (40 min).'], 'Yes: at least 150 words.', 'Write 160–190 crisp words for Task 1.', 'Confusing with Task 2.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('ielts_w1_q1', 'Task 1 Structure', 'Best position for the Overview paragraph?', ['Omit it', 'Right after the paraphrase introduction (or conclusion)', 'Only inside a footnote', 'Before reading the chart'], 1, 'Clear overview immediately visible to examiner.', 'Best practice is paragraph 2.', 'Hiding overview.'),
            mcqQuiz('ielts_w1_q2', 'Task 2 Thesis', 'Best thesis for "To what extent do you agree or disagree?"', ['Both sides will be discussed.', 'There are pros and cons.', 'While automated tools expand access, I largely agree human mentors remain vital for deep reasoning.', 'Technology is good.'], 2, 'Clear, nuanced position stated upfront.', 'Take a direct stance.', 'Fence-sitting.'),
            tfQuiz('ielts_w1_q3', 'Task 2 Weight', 'Writing Task 2 counts for TWICE as many marks as Task 1.', true, 'Spend 40 min on Task 2 and 20 min on Task 1.', 'Always budget time accordingly.', 'Spending 35 min on Task 1.'),
            mcqQuiz('ielts_w1_q4', 'Accuracy', 'In the bar chart, Hydro fell from $48\\%$ to $44\\%$. This is a:', ['Fourfold plunge', 'Modest decline of 4 percentage points', 'Dramatic spike', 'Constant unchanged value'], 1, 'Precise description: 4 percentage points.', 'Be careful with % vs percentage points!', 'Exaggerating trends.'),
          ],
        },
      ],
      unitExam: {
        id: 'ielts_u3_exam',
        title: 'IELTS Writing Unit Test',
        passingScoreRatio: 0.75,
        questions: [
          mcqQuiz('ielts_u3_e1', 'Task 1', 'Task 1 minimum word count?', ['100', '150', '200', '250'], 1, '150 words minimum.', '20 min task.', 'Confusing with Task 2.', 'ielts_w1_l1'),
          mcqQuiz('ielts_u3_e2', 'Task 2', 'Task 2 minimum word count?', ['150', '200', '250', '350'], 2, '250 words minimum.', '40 min task.', 'None.', 'ielts_w1_l1'),
          tfQuiz('ielts_u3_e3', 'Overview', 'Task 1 Overviews should avoid personal speculation.', true, 'Report trends strictly.', 'No opinions.', 'None.', 'ielts_w1_l1'),
          mcqQuiz('ielts_u3_e4', 'Criteria', 'How many equally weighted criteria grade IELTS Writing?', ['2', '3', '4', '5'], 2, 'TA/TR, Coherence, Lexical Resource, Grammar.', '25% each.', 'None.', 'ielts_w1_l1'),
          mcqQuiz('ielts_u3_e5', 'Vocabulary', 'Better academic verb for "went up very fast"?', ['jumped up big', 'rose sharply', 'got taller', 'moved high'], 1, 'Precise academic collocation.', 'Band 7 lexical choice.', 'Informal wording.', 'ielts_w1_l1'),
          tfQuiz('ielts_u3_e6', 'Time', 'Spending 40 minutes on Task 2 and 20 on Task 1 matches scoring weight.', true, 'Task 2 is worth 2/3 of total Writing score.', 'Smart pacing.', 'None.', 'ielts_w1_l1'),
          mcqQuiz('ielts_u3_e7', 'Paragraphing', 'Each Task 2 body paragraph should develop:', ['Five unrelated ideas', 'One central claim with explanation and example', 'Only a 1-sentence bullet', 'A chart description'], 1, 'Coherence & Task Response.', 'PEEL structure.', 'Listing ideas without depth.', 'ielts_w1_l1'),
          tfQuiz('ielts_u3_e8', 'Practice vs Official', 'AI writing feedback is a practice estimate, not an official examiner score.', true, 'Always treat AI bands transparently.', 'Official exams require certified examiners.', 'None.', 'ielts_w1_l1'),
        ],
      },
    },

    // UNIT 4: Speaking Simulator
    {
      id: 'ielts_u4_speaking',
      order: 4,
      branchId: 'speaking',
      title: 'Speaking: Part 1–3 Fluency & Cue Card Lab',
      summary: 'Practice Part 2 long-turns with timed prep, follow-up questions, optional browser mic dictation, and AI feedback.',
      prerequisiteSummary: 'Everyday spoken English.',
      lessons: [
        {
          id: 'ielts_s1_l1',
          order: 1,
          title: 'Part 2 Cue Card Simulation & Extension',
          singleConceptFocus: 'Extending answers naturally for 90–120 seconds using past/present/future framing.',
          estimatedMinutes: 12,
          ieltsInteractive: {
            kind: 'speaking_sim',
            part: 'Part 2',
            title: 'Part 2 Long Turn: A Difficult Skill You Learned',
            cueCardPrompt: 'Describe a challenging academic or technical skill that you learned recently.',
            bulletPoints: [
              'What the skill was and when you started learning it',
              'Why it felt difficult at the beginning',
              'What strategy or resource helped you improve',
              'And explain how this skill will help your future goals',
            ],
            prepSeconds: 60,
            speakSeconds: 120,
            followUpQuestions: [
              'Do you think younger students pick up technical skills more easily than adults?',
              'How has online education changed the way people master difficult subjects?',
            ],
            sampleBandResponse:
              'A challenging skill I tackled last year was applying the Chain Rule in calculus. Initially, nested functions like ln(3x² + 1) felt intimidating because I kept forgetting to differentiate the inner expression. What finally clicked was drawing two separate layers—an outer wrapper and an inner core—and solving five gradual examples every morning. Now I can derive complex expressions calmly without guessing, which prepares me directly for university computer science and machine learning.',
            bandNotes: 'Fluency rewards smooth idea expansion (cause → example → reflection), natural collocations, and varied tense control — not forced obscure vocabulary.',
          },
          stage1Intro: {
            hookQuestion: 'Why do candidates freeze at 45 seconds during the 2-minute IELTS Speaking Part 2?',
            plainExplanation:
              'Because they rush through the 4 bullet points like a checklist. Instead, expand EACH point with a quick **story detail** or **contrast** (*before vs. after*), and use natural signposts (*"Initially..."*, *"What really helped was..."*, *"Looking ahead..."*).',
            whyItExists: 'Part 2 directly demonstrates extended fluency and grammatical range.',
            realWorldAnalogy: 'Think of telling a friend the story of a hike — not just listing coordinates.',
            prerequisiteConnection: 'Clear spoken phrasing.',
            definitions: [{ term: 'Fluency & Coherence', symbol: '25\\%', meaning: 'Speaking at a steady, natural pace with connected ideas and minimal hesitation.' }],
          },
          stage2Examples: [
            {
              id: 'ielts_s1_ex1', difficulty: 'Intermediate', title: 'Extending a Short Answer',
              problem: 'Prompt: "What helped you improve?"',
              steps: [
                { stepNumber: 1, expression: '\\text{Short: "Practice videos helped me."}', whyNecessary: 'Ends in 2 seconds — leaves silence.' },
                { stepNumber: 2, expression: '\\text{Extended: "Short worked examples helped most because pausing each step forced me to predict the move before seeing the answer."}', whyNecessary: 'Adds reason + specific mechanism + result.' },
              ],
              finalAnswer: 'Always attach a "because..." + concrete detail.', keyTakeaway: 'Never give 4-word answers on IELTS Speaking.',
            },
          ],
          stage3Practice: [
            mcqPractice('ielts_s1_p1', 'Fluency', 'Best way to sustain a full 2-minute Part 2 response?', ['Speak twice as fast', 'Memorize a generic essay', 'Expand each bullet with concrete examples and reflections', 'Stop after 40 seconds'], 2, ['Add story details & comparisons.'], 'Correct: natural expansion keeps fluency steady.', 'Give specific details and link past/present/future.', 'Memorizing scripts (penalized by examiners!).'),
            tfPractice('ielts_s1_p2', 'Vocabulary', 'Using complex rare words incorrectly raises your Lexical Resource score.', false, ['Natural, accurate collocations beat awkward fancy words!'], 'Exact — precision matters more than rarity.', 'Inaccurate words hurt clarity.', 'Thesaurus stuffing.'),
            mcqPractice('ielts_s1_p3', 'Prep Time', 'How long do you get to take notes before IELTS Speaking Part 2?', ['10 seconds', '1 minute', '3 minutes', '5 minutes'], 1, ['1 minute prep, 1–2 minutes speaking.'], 'Yes: 60 seconds prep.', 'Jot 1–2 keywords per bullet during your minute.', 'None.'),
            mcqPractice('ielts_s1_p4', 'Part 3', 'In Part 3 follow-up questions, examiners expect you to discuss:', ['Only your birthday', 'Broader abstract ideas and society-level trends', 'Spelling rules', 'Single-word yes/no'], 1, ['Move from personal story (Part 2) to general ideas (Part 3).'], 'Spot on — broader analytical discussion.', 'Support claims with reasons and comparisons.', 'Giving one-word answers.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('ielts_s1_q1', 'Criteria', 'IELTS Speaking grades 4 equal criteria. Which is NOT one of them?', ['Fluency & Coherence', 'Lexical Resource', 'Handwriting Neatness', 'Pronunciation'], 2, 'Speaking has no handwriting.', '4 criteria: FC, LR, GRA, Pronunciation.', 'None.'),
            tfQuiz('ielts_s1_q2', 'Accent', 'You must speak with a British accent to score Band 8 in Pronunciation.', false, 'Clarity, stress, and intonation matter — NOT regional accent.', 'Natural intelligibility earns high bands.', 'Accent myth.'),
            mcqQuiz('ielts_s1_q3', 'Part 2 Timing', 'Target speaking length for Part 2 cue card:', ['20–30 seconds', '1.5–2 minutes', '5 minutes', '10 minutes'], 1, 'Aim cleanly for 90–120 seconds.', 'Examiner stops you around 2 min.', 'Stopping too early.'),
            tfQuiz('ielts_s1_q4', 'Scripts', 'Reciting a memorized script can lower your score.', true, 'Examiners recognize rehearsed speeches immediately.', 'Speak naturally on the topic.', 'Over-memorizing.'),
          ],
        },
      ],
      unitExam: {
        id: 'ielts_u4_exam',
        title: 'IELTS Speaking Unit Test',
        passingScoreRatio: 0.75,
        questions: [
          mcqQuiz('ielts_u4_e1', 'Structure', 'Part 1 mainly asks about:', ['Abstract philosophy', 'Familiar everyday topics (home, study, hobbies)', 'Chart analysis', 'Academic essay'], 1, 'Short personal warm-up.', 'Part 1 = familiar.', 'None.', 'ielts_s1_l1'),
          mcqQuiz('ielts_u4_e2', 'Part 2', 'Preparation time for Part 2?', ['30s', '60s', '120s', 'None'], 1, '1 full minute with pencil & paper.', 'Plan bullet keywords.', 'None.', 'ielts_s1_l1'),
          tfQuiz('ielts_u4_e3', 'Pronunciation', 'Natural word stress and sentence intonation matter for Pronunciation.', true, 'Key features of intelligibility.', 'Beyond individual sounds.', 'None.', 'ielts_s1_l1'),
          mcqQuiz('ielts_u4_e4', 'Fluency', 'Best fix if you forget an exact word mid-sentence:', ['Freeze silently for 20 seconds', 'Paraphrase it smoothly and continue', 'End the test', 'Repeat the prompt'], 1, 'Paraphrasing shows high flexibility.', 'Keep speaking smoothly.', 'Panic silence.', 'ielts_s1_l1'),
          mcqQuiz('ielts_u4_e5', 'Part 3', 'How to handle a hard Part 3 question?', ['Say "I don’t know"', 'Use a thinking phrase and compare two perspectives', 'Switch back to Part 1', 'Answer with one word'], 1, 'Shows analytical fluency.', 'Buy 2 seconds naturally.', 'None.', 'ielts_s1_l1'),
          tfQuiz('ielts_u4_e6', 'Grammar', 'Using both past, present, and conditional tenses naturally raises GRA.', true, 'Shows grammatical range.', 'Mix structures accurately.', 'Only simple present.', 'ielts_s1_l1'),
          mcqQuiz('ielts_u4_e7', 'Vocabulary', 'Best natural collocation:', ['do a big mistake', 'make a serious mistake', 'perform an error big', 'build a mistake'], 1, '"make a mistake" is standard collocation.', 'Natural pairing.', 'Direct translation.', 'ielts_s1_l1'),
          tfQuiz('ielts_u4_e8', 'Disclaimer', 'Browser microphone transcripts provide practice feedback, not an official examiner score.', true, 'Transparent limitations.', 'Real scores come from certified examiners.', 'None.', 'ielts_s1_l1'),
        ],
      },
    },
  ],
};
