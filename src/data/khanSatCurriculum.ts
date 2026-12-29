import type { KhanCourse } from '../types/khanMastery';
import { fibPractice, fibQuiz, mcqPractice, mcqQuiz, sampleCurve, tfPractice, tfQuiz } from './khanCurriculumHelpers';

export const KHAN_SAT_COURSE: KhanCourse = {
  id: 'sat_mastery_full',
  title: 'SAT Practice & Drills (Digital Adaptive)',
  shortTitle: 'SAT Practice & Drills',
  subject: 'sat',
  levelLabel: 'Digital SAT Complete',
  isCoreTrack: true,
  createdAt: '2026-12-27T00:00:00.000Z',
  description:
    'Two-branch Digital SAT curriculum covering SAT Math (with Desmos strategies & common traps) and SAT Reading & Writing (grammar, punctuation, transitions, and evidence).',
  pacingNote: 'Optional pacing timer: ~95s/question in Math Module 2, ~71s/question in Reading & Writing.',
  prerequisites: ['Basic linear algebra and reading comprehension — each lesson teaches the rule before SAT traps.'],
  branches: [
    { id: 'sat_math', label: 'SAT Math', description: 'Algebra, systems, quadratics, geometry, trig & data analysis with Desmos tips.' },
    { id: 'sat_rw', label: 'SAT Reading & Writing', description: 'Standard English conventions, transitions, rhetoric & evidence.' },
  ],
  units: [
    {
      id: 'sat_u1_linear',
      order: 1,
      branchId: 'sat_math',
      title: 'Algebra, Linear Systems & Functions',
      summary: 'Recognize slope-intercept traps and parameter conditions for no/infinite solutions — both algebraically and in Desmos.',
      prerequisiteSummary: 'Basic equation solving.',
      lessons: [
        {
          id: 'sat_m1_l1',
          order: 1,
          title: 'Systems of Equations: Zero, One, or Infinite Solutions',
          singleConceptFocus: 'Using slope-ratio tests ($a_1/a_2 = b_1/b_2$) and Desmos intersections to solve parameter systems.',
          estimatedMinutes: 12,
          recommendedTimerSeconds: 480,
          desmosStrategy: 'Type BOTH equations directly into Desmos and drag a slider for $k$ or $c$: watch the moment the two lines become strictly parallel (no solution) or overlap (infinite solutions).',
          commonTraps: ['Checking only slopes without checking if the constants also match (which gives infinite solutions instead of zero!).'],
          visuals: [
            {
              kind: 'coordinate_graph',
              title: 'Parallel Lines Have Zero Intersections (No Solution)',
              xMin: -2, xMax: 6, yMin: -2, yMax: 8,
              series: [
                { label: '$3x - 2y = 7$', points: sampleCurve((x) => 1.5 * x - 3.5, -1, 6, 6) },
                { label: '$6x - 4y = 10$ (parallel)', points: sampleCurve((x) => 1.5 * x - 2.5, -1, 6, 6), dashed: true },
              ],
              caption: 'Same slope ($m = 1.5$), different $y$-intercepts ($-3.5 \\neq -2.5$) $\\implies$ lines never cross $\\implies$ **no solution**.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'On Digital SAT Module 2, why does a question ask for a constant $c$ so a system has "NO solution"?',
            plainExplanation:
              'Every pair of straight lines in standard form ($a_1x + b_1y = c_1$ and $a_2x + b_2y = c_2$) has three possibilities: **1 solution** (lines cross, different slopes), **NO solution** (parallel lines: $\\frac{a_1}{a_2} = \\frac{b_1}{b_2} \\neq \\frac{c_1}{c_2}$), or **infinitely many solutions** (same line: all three ratios equal!).',
            whyItExists: 'The Digital SAT uses parameter systems to test structure recognition over slow substitution.',
            realWorldAnalogy: 'Train tracks stay parallel forever (0 crossings); two copies of the same blueprint overlap everywhere ($\\infty$ matches).',
            prerequisiteConnection: 'Slope $m = -a/b$ and $y$-intercepts.',
            definitions: [
              { term: 'Parallel Condition', symbol: '\\frac{a_1}{a_2} = \\frac{b_1}{b_2} \\neq \\frac{c_1}{c_2}', meaning: 'Equal slopes, distinct intercepts → 0 solutions.' },
              { term: 'Coincident Condition', symbol: '\\frac{a_1}{a_2} = \\frac{b_1}{b_2} = \\frac{c_1}{c_2}', meaning: 'Identical equation scaled → infinite solutions.' },
            ],
            subjectAdaptation: {
              label: 'Desmos 10-Second Strategy',
              kind: 'desmos_tip',
              content: 'Enter both equations in Desmos and add a slider for the unknown constant. Zoom out slightly to confirm lines stay separated (no solution) or merge perfectly (infinite solutions).',
              note: 'Always double-check algebraically if the answer is a fraction like $7/3$!',
            },
          },
          stage2Examples: [
            {
              id: 'sat_m1_l1_ex1', difficulty: 'Easy', title: 'No-Solution Parameter System',
              problem: 'The system $3x - 2y = 7$ and $6x - cy = 10$ has no solution. Find $c$.',
              steps: [
                { stepNumber: 1, expression: '\\frac{3}{6} = \\frac{-2}{-c}', whyNecessary: 'Parallel lines require identical $x$- and $y$-coefficient ratios.' },
                { stepNumber: 2, expression: '\\frac{1}{2} = \\frac{2}{c} \\implies c = 4', whyNecessary: 'Cross-multiply to solve for $c$.' },
                { stepNumber: 3, expression: '\\frac{7}{10} \\neq \\frac{1}{2}', whyNecessary: 'Verify constants do NOT match ratio (confirming NO solution, not infinite).' },
              ],
              finalAnswer: '$c = 4$', keyTakeaway: 'Ratio match on $x,y$ + mismatch on constants = NO solution.',
            },
            {
              id: 'sat_m1_l1_ex2', difficulty: 'Exam-Level', title: 'Infinite Solutions (Watch the Signs!)',
              problem: 'For what $a$ and $b$ does $ax + 6y = 12$ and $4x + 3y = b$ have infinitely many solutions?',
              steps: [
                { stepNumber: 1, expression: '\\frac{6}{3} = 2', whyNecessary: 'The first equation is ALWAYS $2\\times$ the second equation.' },
                { stepNumber: 2, expression: 'a = 2(4) = 8, \\quad 12 = 2b \\implies b = 6', whyNecessary: 'Every coefficient and constant must scale by the exact same factor $2$.' },
              ],
              finalAnswer: '$a = 8,\\ b = 6$', keyTakeaway: 'Spot the scale factor between matching coefficients to solve in seconds.',
            },
          ],
          stage3Practice: [
            fibPractice('sat_m1_l1_p1', 'No Solution System', 'The system $2x + 5y = 9$ and $kx + 15y = 20$ has no solution. Enter $k$.', ['6'], ['Scale factor from $5y$ to $15y$ is $3$.', 'Multiply $2x$ by $3$.'], 'Exact: $k = 6$ (and $27 \\neq 20$ confirms no solution).', 'Scale $x$-coefficient by $3$: $2 \\times 3 = 6$.', 'Matching constants instead of coefficients.', 'Type both in Desmos with slider `k` and check when lines become parallel.'),
            mcqPractice('sat_m1_l1_p2', 'Infinite Solutions', 'System $4x - y = 5$ and $8x - 2y = d$ has infinitely many solutions. Find $d$.', ['$5$', '$10$', '$2.5$', '$20$'], 1, ['Multiply equation 1 by $2$.'], 'Correct: $d = 10$.', 'All terms must double: $2(5) = 10$.', 'Leaving constant unscaled.'),
            mcqPractice('sat_m1_l1_p3', 'One Solution', 'Which equation pairs with $y = 2x + 3$ to yield EXACTLY one solution?', ['$y = 2x - 1$', '$2y = 4x + 6$', '$y = -x + 4$', '$y - 2x = 8$'], 2, ['Compare slopes — different slopes cross once!'], 'Yes! Slope $-1 \\neq 2$, so they intersect once.', 'Only $y = -x + 4$ has a different slope.', 'Picking parallel line $y = 2x - 1$.'),
            fibPractice('sat_m1_l1_p4', 'No Solution Sign Trap', 'System $3x - 4y = 8$ and $-6x + cy = 10$ has no solution. Enter $c$.', ['8'], ['Scale factor from $3$ to $-6$ is $-2$.', 'Multiply $-4$ by $-2$.'], 'Sharp catch! $c = 8$.', 'Multiply $-4 \\times (-2) = +8$.', 'Dropping negative sign and entering $-8$.'),
          ],
          stage4MasteryCheck: [
            fibQuiz('sat_m1_l1_q1', 'No Solution System', 'System $4x + 3y = 11$ and $12x + cy = 20$ has no solution. Enter $c$.', ['9'], '$12/4 = 3 \\implies c = 3(3) = 9$.', 'Scale factor is $3$.', 'Arithmetic slip.'),
            mcqQuiz('sat_m1_l1_q2', 'Infinite Solutions', '$5x - 2y = 7$ and $10x - 4y = p$ have infinite solutions. $p = ?$', ['$7$', '$14$', '$-14$', '$3.5$'], 1, 'Double equation 1: $p = 14$.', 'Scale constant by $2$.', 'Forgetting constant.'),
            tfQuiz('sat_m1_l1_q3', 'One Solution', 'Two lines with different slopes always intersect at exactly one point.', true, 'Guaranteed in 2D Euclidean plane.', 'Different slopes cannot be parallel.', 'Confusing with parallel lines.'),
            fibQuiz('sat_m1_l1_q4', 'No Solution Sign Trap', '$2x - 5y = 4$ and $kx + 10y = 9$ have no solution. Enter $k$.', ['-4'], 'Scale factor from $-5$ to $+10$ is $-2$; $2(-2) = -4$.', 'Watch negative factor.', 'Entering $+4$.'),
          ],
        },
      ],
      unitExam: {
        id: 'sat_u1_exam',
        title: 'SAT Math Unit 1 Test: Linear Systems & Functions',
        passingScoreRatio: 0.75,
        recommendedTimerSeconds: 600,
        questions: [
          fibQuiz('sat_u1_e1', 'No Solution', '$2x + 3y = 5$ and $8x + cy = 12$ have no solution. Enter $c$.', ['12'], 'Factor is $4$: $3 \\times 4 = 12$.', 'Scale $y$ coefficient.', 'Matching constant.', 'sat_m1_l1'),
          mcqQuiz('sat_u1_e2', 'Infinite Solutions', '$x - 4y = 3$ and $3x - 12y = m$ have infinite solutions. $m = ?$', ['$3$', '$6$', '$9$', '$12$'], 2, '$3 \\times 3 = 9$.', 'Scale all terms by $3$.', 'None.', 'sat_m1_l1'),
          fibQuiz('sat_u1_e3', 'Desmos Check', 'Intersection $x$-value of $y = 2x + 1$ and $y = x + 5$?', ['4'], '$2x+1 = x+5 \\Rightarrow x=4$.', 'Set $y$ equal.', 'Arithmetic slip.', 'sat_m1_l1'),
          mcqQuiz('sat_u1_e4', 'Exponential Models', 'In $f(x) = 2(3)^x$, what does $3$ represent?', ['Initial value', 'Adds 3/hr', 'Triples every hour', 'Value at $x=2$'], 2, 'Base is growth factor per $+1$ hour.', 'Multiplier $= 3$.', 'Confusing with linear slope.', 'sat_m1_l1'),
          mcqQuiz('sat_u1_e5', 'Discriminant', 'Value of $k$ so $x^2 - 6x + k = 0$ has 1 real root?', ['$3$', '$6$', '$9$', '$36$'], 2, '$36 - 4k = 0 \\Rightarrow k = 9$.', 'Set $b^2 - 4ac = 0$.', 'Half of 6.', 'sat_m1_l1'),
          tfQuiz('sat_u1_e6', 'Linear Traps', 'If $2(x+3) = 2x + 6$, the equation has infinitely many solutions.', true, 'Identity holds for every $x$.', 'Both sides match identically.', 'Claiming no solution.', 'sat_m1_l1'),
          fibQuiz('sat_u1_e7', 'No Solution Sign', '$3x - y = 2$ and $kx + 2y = 5$ have no solution. Enter $k$.', ['-6'], 'Factor $-2$: $3(-2) = -6$.', 'Watch signs.', 'Entering $+6$.', 'sat_m1_l1'),
          mcqQuiz('sat_u1_e8', 'Linear Systems', 'If $x + y = 10$ and $x - y = 4$, what is $x$?', ['$3$', '$6$', '$7$', '$14$'], 2, 'Add equations: $2x = 14 \\Rightarrow x = 7$.', 'Elimination adds cleanly.', 'Forgetting to divide by 2.', 'sat_m1_l1'),
        ],
      },
    },

    {
      id: 'sat_u2_quad',
      order: 2,
      branchId: 'sat_math',
      title: 'Quadratics, Quadratics in Disguise & Nonlinear Graphs',
      summary: 'Master discriminant parameters, vertex form, sum/product of roots ($-b/a$, $c/a$), and Desmos shortcuts.',
      prerequisiteSummary: 'Unit 1 linear systems.',
      lessons: [
        {
          id: 'sat_m2_l1',
          order: 1,
          title: 'Vieta’s Shortcuts & Vertex Form',
          singleConceptFocus: 'Finding sum/product of roots and maximum/minimum values without expanding or quadratic formula.',
          estimatedMinutes: 12,
          recommendedTimerSeconds: 480,
          desmosStrategy: 'Plot $y = ax^2 + bx + c$ in Desmos and simply CLICK the grey dot at the vertex to read $(h, k)$ instantly!',
          visuals: [
            {
              kind: 'coordinate_graph',
              title: 'Downward Parabola $h(t) = -t^2 + 4t + 1$ Reaches Max at Vertex $(2, 5)$',
              xMin: -1, xMax: 5, yMin: -2, yMax: 6, xLabel: 't', yLabel: 'h(t)',
              series: [{ label: '$h(t) = -t^2 + 4t + 1$', points: sampleCurve((t) => -t * t + 4 * t + 1, -0.5, 4.5, 40) }],
              keyPoints: [{ x: 2, y: 5, label: 'Max (2, 5)', color: 'var(--accent-sage)' }],
              caption: 'Vertex $t = -b/(2a) = -4/(-2) = 2$; plugging in gives max height $5$.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'How do top SAT scorers find the SUM of both roots of $3x^2 - 15x + 7 = 0$ in 2 seconds?',
            plainExplanation:
              'Never run the quadratic formula when the SAT asks for the **sum** or **product** of solutions! For $ax^2 + bx + c = 0$: **Sum of roots $= -\\frac{b}{a}$**, and **Product of roots $= \\frac{c}{a}$**. And for any parabola, the axis of symmetry sits at **$x = -\\frac{b}{2a}$**.',
            whyItExists: 'Saves 60–90 seconds on Module 2 hard questions where roots are ugly decimals.',
            realWorldAnalogy: 'You do not need to know the individual weights of two people to know their average weight if you know their combined total.',
            prerequisiteConnection: 'Quadratics from Mathematics Mastery Unit 4.',
            definitions: [
              { term: 'Sum of Roots', symbol: 'r_1 + r_2 = -b/a', meaning: 'Exact sum of both real or complex roots.' },
              { term: 'Product of Roots', symbol: 'r_1 r_2 = c/a', meaning: 'Exact product of both roots.' },
            ],
          },
          stage2Examples: [
            {
              id: 'sat_m2_l1_ex1', difficulty: 'Exam-Level', title: 'Instant Sum of Roots',
              problem: 'What is the sum of the solutions to $3x^2 - 15x + 7 = 0$?',
              steps: [
                { stepNumber: 1, expression: 'a = 3,\\ b = -15,\\ c = 7', whyNecessary: 'Read coefficients directly from standard form.' },
                { stepNumber: 2, expression: 'r_1 + r_2 = -\\frac{-15}{3} = 5', whyNecessary: 'Apply $-b/a$ — watch the double negative!' },
              ],
              finalAnswer: '$5$', keyTakeaway: 'Double-check you moved all terms to one side ($=0$) first!',
            },
          ],
          stage3Practice: [
            fibPractice('sat_m2_l1_p1', 'Sum of Roots', 'Sum of solutions to $2x^2 - 12x + 5 = 0$?', ['6'], ['Use $-b/a$.', '$-(-12)/2 = ?$'], 'Exact: $6$.', 'Formula $-b/a = 12/2 = 6$.', 'Forgetting the minus sign in $-b/a$.'),
            fibPractice('sat_m2_l1_p2', 'Product of Roots', 'Product of solutions to $4x^2 + 7x + 12 = 0$?', ['3'], ['Use $c/a$.'], 'Yes: $12/4 = 3$.', 'Divide constant $c=12$ by $a=4$.', 'Using $-c/a$.'),
            mcqPractice('sat_m2_l1_p3', 'Vertex Form', 'What is the minimum value of $g(x) = 3(x + 2)^2 - 8$?', ['$-2$', '$3$', '$-8$', '$8$'], 2, ['A squared term is $\\ge 0$, so minimum happens when $(x+2)^2 = 0$.'], 'Correct: $-8$.', 'Minimum value means the $y$-coordinate $k = -8$.', 'Reporting $x$-value $-2$ instead of $y$-value $-8$.'),
            tfPractice('sat_m2_l1_p4', 'Standard Form Prep', 'You can read $b$ directly from $2x^2 = 8x - 3$ as $b = 8$.', false, ['Move everything to one side FIRST: $2x^2 - 8x + 3 = 0$.'], 'Good catch! $b = -8$ once set equal to $0$.', 'Always rearrange to $ax^2 + bx + c = 0$ before using $-b/a$.', 'Skipping rearrangement.'),
          ],
          stage4MasteryCheck: [
            fibQuiz('sat_m2_l1_q1', 'Sum of Roots', 'Sum of solutions to $x^2 - 9x + 14 = 0$?', ['9'], '$-(-9)/1 = 9$.', 'Roots are $7$ and $2$, sum $= 9$.', 'Sign error.'),
            fibQuiz('sat_m2_l1_q2', 'Product of Roots', 'Product of solutions to $2x^2 - 5x - 10 = 0$?', ['-5'], '$-10/2 = -5$.', 'Use $c/a$ with negative sign.', 'Dropping negative sign.'),
            mcqQuiz('sat_m2_l1_q3', 'Vertex Form', 'At what $x$ does $f(x) = -(x - 6)^2 + 11$ peak?', ['$6$', '$-6$', '$11$', '$-11$'], 0, 'Peak occurs at $x = h = 6$ (max value is $11$).', 'Read "at what $x$" carefully!', 'Giving $y$-value $11$.'),
            tfQuiz('sat_m2_l1_q4', 'Discriminant', 'If $b^2 - 4ac = 0$, the vertex lies on the $x$-axis.', true, 'One real repeated root means touching the $x$-axis.', 'Vertex = single $x$-intercept.', 'None.'),
          ],
        },
      ],
      unitExam: {
        id: 'sat_u2_exam',
        title: 'SAT Math Unit 2 Test: Quadratics & Nonlinear Models',
        passingScoreRatio: 0.75,
        recommendedTimerSeconds: 600,
        questions: [
          fibQuiz('sat_u2_e1', 'Sum of Roots', 'Sum of roots of $5x^2 - 20x + 3 = 0$?', ['4'], '$-(-20)/5 = 4$.', 'Use $-b/a$.', 'Sign error.', 'sat_m2_l1'),
          fibQuiz('sat_u2_e2', 'Product of Roots', 'Product of roots of $3x^2 + 2x - 18 = 0$?', ['-6'], '$-18/3 = -6$.', 'Use $c/a$.', 'Dropping minus.', 'sat_m2_l1'),
          mcqQuiz('sat_u2_e3', 'Vertex', 'Minimum of $(x-5)^2 + 4$?', ['$5$', '$-5$', '$4$', '$-4$'], 2, 'Minimum $y$-value is $4$.', 'Value means $y$.', 'Giving $x=5$.', 'sat_m2_l1'),
          mcqQuiz('sat_u2_e4', 'Axis of Symmetry', 'Axis of symmetry of $y = x^2 - 8x + 1$?', ['$x = -4$', '$x = 4$', '$x = 8$', '$x = -8$'], 1, '$-(-8)/2 = 4$.', 'Use $x = -b/(2a)$.', 'Forgetting divide by $2$.', 'sat_m2_l1'),
          fibQuiz('sat_u2_e5', 'Discriminant', 'Value of $c$ for 1 real root in $x^2 + 10x + c = 0$?', ['25'], '$100 - 4c = 0 \\Rightarrow c = 25$.', 'Discriminant $=0$.', 'Entering $5$.', 'sat_m2_l1'),
          tfQuiz('sat_u2_e6', 'Parabola Opening', '$y = -3(x+1)^2 + 7$ has a maximum (not minimum).', true, '$a=-3<0$ opens downward.', 'Opens down → max.', 'None.', 'sat_m2_l1'),
          mcqQuiz('sat_u2_e7', 'Roots', 'Roots of $x^2 - 9 = 0$?', ['$3$ only', '$\\pm 3$', '$\\pm 9$', '$9$ only'], 1, 'Difference of squares $(x-3)(x+3)$.', 'Always include negative root.', 'Dropping $-3$.', 'sat_m2_l1'),
          fibQuiz('sat_u2_e8', 'Standard Form', 'In $x^2 = 6x - 5$, enter the sum of solutions.', ['6'], 'Rewrite $x^2 - 6x + 5 = 0 \\Rightarrow$ sum $= 6$.', 'Move terms to one side first.', 'Using $-6$.', 'sat_m2_l1'),
        ],
      },
    },

    {
      id: 'sat_u3_rw',
      order: 3,
      branchId: 'sat_rw',
      title: 'Standard English Conventions, Transitions & Evidence',
      summary: 'Master clause punctuation, subject-verb agreement, logical transitions, and Digital SAT command-of-evidence.',
      prerequisiteSummary: 'Basic English sentence reading.',
      lessons: [
        {
          id: 'sat_rw1_l1',
          order: 1,
          title: 'Punctuating Independent Clauses & Transitions',
          singleConceptFocus: 'Eliminating comma splices and choosing exact logical transition words (contrast, cause, addition).',
          estimatedMinutes: 12,
          recommendedTimerSeconds: 420,
          visuals: [
            {
              kind: 'data_table',
              title: 'Digital SAT Clause-Joining Cheat Matrix',
              headers: ['Structure', 'Valid Punctuation', 'Trap to Reject'],
              rows: [
                ['IC + IC', 'Period (.) · Semicolon (;) · , + FANBOYS', 'Comma alone (comma splice!)'],
                ['IC + DC', 'No comma (usually) OR , if contrast', 'Semicolon before fragment!'],
                ['Transition Word', 'IC; however, IC  OR  IC. However, IC', 'IC, however, IC (still a splice!)'],
              ],
              caption: 'IC = Independent Clause (complete sentence with subject + finite verb). DC = Dependent Clause (fragment).',
            },
          ],
          stage1Intro: {
            hookQuestion: 'Why is "The experiment succeeded, however, the sample was small." WRONG on the SAT?',
            plainExplanation:
              'On the Digital SAT, **Boundaries** questions test one golden rule: **a lone comma can NEVER join two complete sentences (Independent Clauses)**. Words like *however, therefore, moreover* are **conjunctive adverbs**, NOT FANBOYS — so they need a period or semicolon before them!',
            whyItExists: 'Clause boundaries and transitions make up nearly a third of SAT Reading & Writing.',
            realWorldAnalogy: 'Think of a comma as weak tape; it cannot hold two full steel beams (complete sentences) together alone.',
            prerequisiteConnection: 'Recognizing subject + main verb.',
            definitions: [
              { term: 'FANBOYS', symbol: 'F,A,N,B,O,Y,S', meaning: 'For, And, Nor, But, Or, Yet, So — the ONLY 7 coordinating conjunctions allowed after a comma to join two ICs.' },
              { term: 'Comma Splice', symbol: 'IC,\\ IC', meaning: 'Error of joining two complete sentences with only a comma.' },
            ],
          },
          stage2Examples: [
            {
              id: 'sat_rw1_l1_ex1', difficulty: 'Easy', title: 'Fixing a Comma Splice',
              problem: 'Choose the right fix: "Solar costs fell rapidly___ adoption tripled within five years."',
              steps: [
                { stepNumber: 1, expression: '\\text{Side 1: "Solar costs fell rapidly" (IC)}', whyNecessary: 'Has subject (costs) + verb (fell) — stands alone.' },
                { stepNumber: 2, expression: '\\text{Side 2: "adoption tripled within five years" (IC)}', whyNecessary: 'Also stands alone as a full sentence.' },
                { stepNumber: 3, expression: '\\text{Use } ; \\text{ or } ,\\text{ so}', whyNecessary: 'Only `;`, `.`, `:`, or `, FANBOYS` cleanly joins two ICs.' },
              ],
              finalAnswer: '`;` (semicolon) or `, so`', keyTakeaway: 'ALWAYS check whether BOTH sides can stand alone before picking punctuation.',
            },
          ],
          stage3Practice: [
            mcqPractice('sat_rw1_l1_p1', 'Clause Boundaries', 'Pick the correct punctuation: "Maya coded the sensor___ consequently, the rover stopped before the cliff."', [',', ';', ' (no punctuation)', ', and consequently'], 1, ['Test both sides: both are full sentences.', '"Consequently" is NOT a FANBOYS word.'], 'Correct! A semicolon cleanly separates two ICs before "consequently,". ', 'A comma before "consequently" creates a comma splice.', 'Treating "consequently" like "so".'),
            mcqPractice('sat_rw1_l1_p2', 'Transitions', 'Many expected the comet to fade quickly. ___, it brightened for three consecutive weeks.', ['Therefore', 'Specifically', 'Instead', 'Similarly'], 2, ['Compare sentence 1 (expected fade) vs sentence 2 (brightened).', 'They contradict — pick a contrast word.'], 'Exact: "Instead" signals direct contrast.', 'Use a contrast transition because reality contradicted expectation.', 'Picking a cause/effect transition blindly.'),
            mcqPractice('sat_rw1_l1_p3', 'Subject-Verb Agreement', 'The collection of ancient bronze coins ___ stored in a climate-controlled vault.', ['are', 'were', 'is', 'have been'], 2, ['Cross out the prepositional phrase "of ancient bronze coins".', 'True subject = "collection" (singular).'], 'Yes! Singular subject "collection" takes "is".', 'Ignore plural nouns inside "of..." phrases; match the head subject.', 'Matching verb to the closest noun ("coins").'),
            tfPractice('sat_rw1_l1_p4', 'Comma Splice', '"The data arrived late, therefore we delayed publication." is grammatically standard.', false, ['"Therefore" is NOT one of FANBOYS.'], 'Right — needs `; therefore,` or `. Therefore,`.', 'Needs semicolon or period before "therefore".', 'Missing comma splice.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('sat_rw1_l1_q1', 'Clause Boundaries', '"The bridge uses recycled steel___ engineers praise its durability." Choose the correct boundary.', [',', ';', ', however', ' (blank)'], 1, 'Both clauses stand alone; semicolon is valid.', 'Reject comma splice.', 'Using lone comma.'),
            mcqQuiz('sat_rw1_l1_q2', 'Transitions', 'The sample failed the purity test. ___, the team discarded the entire batch.', ['Nevertheless', 'Consequently', 'For example', 'Meanwhile'], 1, 'Clear cause-and-effect relationship.', 'Failing test caused discarding batch.', 'Choosing contrast word.'),
            mcqQuiz('sat_rw1_l1_q3', 'Subject-Verb Agreement', 'Each of the laboratory microscopes ___ recalibrated every Monday.', ['are', 'were', 'is', 'have been'], 2, '"Each" is always singular → "is".', 'Ignore "of the laboratory microscopes".', 'Matching to plural "microscopes".'),
            tfQuiz('sat_rw1_l1_q4', 'FANBOYS', 'A semicolon and a period are interchangeable between two independent clauses on the SAT.', true, 'If both appear as choices with identical meaning, neither is uniquely right — a huge SAT elimination shortcut!', 'SAT never puts two equally correct choices.', 'None.'),
          ],
        },
      ],
      unitExam: {
        id: 'sat_u3_exam',
        title: 'SAT Reading & Writing Unit Test',
        passingScoreRatio: 0.75,
        recommendedTimerSeconds: 560,
        questions: [
          mcqQuiz('sat_u3_e1', 'Clause Boundaries', '"Light bends in water___ this effect is called refraction."', [',', ';', ' (none)', ', moreover'], 1, 'Two independent clauses need `;`.', 'Avoid comma splice.', 'Lone comma.', 'sat_rw1_l1'),
          mcqQuiz('sat_u3_e2', 'Transitions', 'The prototype weighed half as much. ___, it carried twice the payload.', ['Similarly', 'Remarkably', 'For instance', 'Therefore'], 1, 'Signals surprising positive result.', 'Fits contrast/surprise.', 'Picking cause.', 'sat_rw1_l1'),
          mcqQuiz('sat_u3_e3', 'Subject-Verb', 'The results of the nationwide survey ___ released today.', ['was', 'is', 'were', 'has been'], 2, 'Plural subject "results" → "were".', 'Cross out "of the nationwide survey".', 'Matching to "survey".', 'sat_rw1_l1'),
          mcqQuiz('sat_u3_e4', 'Transitions', 'Mars has thin atmosphere. ___, liquid water cannot persist on its surface.', ['However', 'Thus', 'In contrast', 'Alternatively'], 1, 'Thin atmosphere causes water to boil/evaporate.', 'Cause → effect.', 'Using contrast.', 'sat_rw1_l1'),
          tfQuiz('sat_u3_e5', 'Boundaries', 'A semicolon can sit directly before a dependent fragment like "Although it rained."', false, 'Both sides of a semicolon must be full sentences.', 'Semicolon = IC; IC.', 'Overusing semicolons.', 'sat_rw1_l1'),
          mcqQuiz('sat_u3_e6', 'Agreement', 'Neither the teacher nor the students ___ ready for the fire drill.', ['was', 'were', 'is', 'has been'], 1, 'With "neither...nor", verb matches CLOSER subject ("students" → "were").', 'Proximity rule.', 'Always using singular.', 'sat_rw1_l1'),
          mcqQuiz('sat_u3_e7', 'Conciseness', 'Best concise phrase: "In the event that it rains..."', ['If it rains', 'Due to the fact that it rains', 'In the case of rain happening', 'For the reason that it rains'], 0, 'SAT strongly rewards precise, non-wordy phrasing.', 'Eliminate wordy fillers.', 'Picking longest choice.', 'sat_rw1_l1'),
          tfQuiz('sat_u3_e8', 'FANBOYS', '"And", "but", and "so" are FANBOYS conjunctions.', true, 'For, And, Nor, But, Or, Yet, So.', 'Core boundary rule.', 'None.', 'sat_rw1_l1'),
        ],
      },
    },
  ],
};
