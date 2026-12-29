import type { KhanCourse } from '../types/khanMastery';
import { fibPractice, fibQuiz, mcqPractice, mcqQuiz, sampleCurve, tfPractice, tfQuiz } from './khanCurriculumHelpers';

export const KHAN_MATH_MASTERY_COURSE: KhanCourse = {
  id: 'math_mastery_full',
  title: 'Mathematics Mastery (Foundations to Calculus)',
  shortTitle: 'Mathematics Mastery',
  subject: 'math',
  levelLabel: 'Zero to College-Ready',
  isCoreTrack: true,
  createdAt: '2026-12-27T00:00:00.000Z',
  description:
    'Complete 9-unit mastery sequence from arithmetic intuition through algebra, geometry, trigonometry, pre-calculus, introductory calculus, and college math foundations.',
  prerequisites: [
    'Curiosity and willingness to work step by step — Unit 1 starts from absolute zero.',
    'Scratch paper or digital tablet for attempting worked problems before revealing answers.',
  ],
  units: [
    // UNIT 1: Arithmetic and Number Foundations
    {
      id: 'mm_u1_arith',
      order: 1,
      title: 'Arithmetic & Number Foundations',
      summary: 'Build rock-solid intuition for signed numbers, order of operations, fractions, and ratios before touching variables.',
      prerequisiteSummary: 'No prior prerequisites — starts from counting and number lines.',
      lessons: [
        {
          id: 'mm_u1_l1',
          order: 1,
          title: 'Order of Operations & Signed Numbers',
          singleConceptFocus: 'Evaluating expressions reliably using grouping, exponents, multiplication/division, and negative signs.',
          estimatedMinutes: 10,
          visuals: [
            {
              kind: 'concept_diagram',
              title: 'Why Operations Have a Strict Priority Order',
              caption: 'Multiplication and division sit on the **same** priority tier (read left to right); addition and subtraction also share one tier.',
              diagram: {
                title: 'Evaluation Priority Ladder',
                kind: 'flow',
                nodes: [
                  { id: 'o1', label: '1. Grouping', sublabel: '( ), [ ], fraction bars' },
                  { id: 'o2', label: '2. Exponents', sublabel: 'powers & roots' },
                  { id: 'o3', label: '3. Mult / Div', sublabel: 'equal tier, left → right' },
                  { id: 'o4', label: '4. Add / Sub', sublabel: 'equal tier, left → right' },
                ],
                edges: [
                  { from: 'o1', to: 'o2', label: 'then' },
                  { from: 'o2', to: 'o3', label: 'then' },
                  { from: 'o3', to: 'o4', label: 'then' },
                ],
              },
            },
          ],
          stage1Intro: {
            hookQuestion: 'Why does $2 + 3 \\times 4$ equal $14$, NOT $20$?',
            plainExplanation:
              'Mathematics is a shared written language. Without an agreed reading order, one expression could produce two different answers depending on who reads it. **PEMDAS/BODMAS** sets the grammar: evaluate **grouping symbols** first, then **exponents**, then **multiplication and division from left to right**, and finally **addition and subtraction from left to right**. Equally crucial: $-3^2$ means $-(3^2) = -9$, while $(-3)^2 = (-3)(-3) = +9$.',
            whyItExists:
              'Every formula in algebra, physics, programming, and finance relies on unambiguous precedence so calculators and humans reach the exact same result.',
            realWorldAnalogy:
              'Think of packing a box: you put items into small bags (**parentheses**) before sealing larger crates (**multiplication**) and stacking them on a truck (**addition**).',
            prerequisiteConnection:
              'Basic addition, subtraction, multiplication, and division of whole numbers.',
            commonMisunderstandings: [
              'Thinking Multiplication always comes before Division (wrong: $24 \\div 4 \\times 2 = 6 \\times 2 = 12$, left to right).',
              'Treating $-3^2$ as $+9$ (wrong: the exponent only squares $3$ unless parentheses wrap the negative sign).',
            ],
            definitions: [
              { term: 'Precedence', symbol: '\\text{G→E→MD→AS}', meaning: 'The agreed order for performing operations inside an expression.' },
              { term: 'Additive Inverse', symbol: '-a', meaning: 'The number the same distance from $0$ on the opposite side of the number line so $a + (-a) = 0$.' },
            ],
            subjectAdaptation: {
              label: 'Sign & Exponent Rule Card',
              kind: 'formula_card',
              content: '$$(-3)^2 = 9 \\qquad \\text{vs.} \\qquad -3^2 = -9$$',
              note: 'Parentheses determine whether the negative sign is included inside the base of the exponent.',
            },
          },
          stage2Examples: [
            {
              id: 'mm_u1_l1_ex1',
              difficulty: 'Easy',
              title: 'Basic Left-to-Right Precedence',
              problem: 'Evaluate $18 \\div 3 \\times 2 + 4$.',
              steps: [
                { stepNumber: 1, expression: '18 \\div 3 = 6', whyNecessary: 'Division and multiplication share equal priority, so evaluate from left to right.' },
                { stepNumber: 2, expression: '6 \\times 2 = 12', whyNecessary: 'Finish the multiplication/division tier before adding.' },
                { stepNumber: 3, expression: '12 + 4 = 16', whyNecessary: 'Now execute the final addition.' },
              ],
              finalAnswer: '$16$',
              keyTakeaway: 'Never jump ahead to $3 \\times 2 = 6$ before performing $18 \\div 3$.',
              commonMistake: 'Computing $18 \\div (3 \\times 2) = 3$ and getting $7$.',
            },
            {
              id: 'mm_u1_l1_ex2',
              difficulty: 'Intermediate',
              title: 'Signed Numbers & Parentheses',
              problem: 'Evaluate $-4^2 + (-2)^3 - 5(1 - 4)$.',
              steps: [
                { stepNumber: 1, expression: '1 - 4 = -3', whyNecessary: 'Clear inside the parentheses first.' },
                { stepNumber: 2, expression: '-4^2 = -16, \\quad (-2)^3 = -8', whyNecessary: 'The minus sign in $-4^2$ sits outside the square; $(-2)^3$ multiplies three negatives.' },
                { stepNumber: 3, expression: '-5(-3) = +15', whyNecessary: 'Subtracting a negative product yields a positive value.' },
                { stepNumber: 4, expression: '-16 - 8 + 15 = -9', whyNecessary: 'Combine the remaining terms from left to right.' },
              ],
              finalAnswer: '$-9$',
              keyTakeaway: 'Track negative signs explicitly as separate factors before adding.',
              alternativeMethod: 'Rewrite subtraction as adding opposites: $(-16) + (-8) + 15 = -24 + 15 = -9$.',
            },
          ],
          stage3Practice: [
            mcqPractice(
              'mm_u1_l1_p1', 'Order of Operations',
              'Evaluate $24 \\div 6 \\times 2$.',
              ['$2$', '$8$', '$12$', '$4$'], 1,
              ['Division and multiplication share equal priority.', 'Work strictly left to right: do $24 \\div 6$ first.'],
              'Correct: $24 \\div 6 = 4$, then $4 \\times 2 = 8$.',
              'Doing $6 \\times 2$ first treats multiplication as higher priority than division, which is incorrect.',
              'Misapplying PEMDAS by forcing M before D.'
            ),
            fibPractice(
              'mm_u1_l1_p2', 'Negative Exponents Sign',
              'What is the value of $-5^2 + 30$?',
              ['5'],
              ['Check whether parentheses wrap the $-5$.', '$-5^2 = -(5 \\times 5) = -25$.'],
              'Yes! $-25 + 30 = 5$.',
              'Remember $-5^2$ is $-25$, NOT $+25$. Then add $30$.',
              'Squaring the negative sign when no parentheses exist.'
            ),
            tfPractice(
              'mm_u1_l1_p3', 'Signed Numbers',
              'The expression $(-2)^4$ equals $-2^4$.',
              false,
              ['Evaluate $(-2)^4 = (-2)(-2)(-2)(-2)$.', 'Evaluate $-2^4 = -(2^4)$.'],
              'Correct — $(-2)^4 = +16$ whereas $-2^4 = -16$.',
              'Four negative signs multiply to $+16$, while $-2^4$ negates $16$ to give $-16$.',
              'Assuming even exponents always erase a leading minus sign.'
            ),
            fibPractice(
              'mm_u1_l1_p4', 'Order of Operations',
              'Evaluate $10 - 2(3 - 7)$.',
              ['18'],
              ['Compute inside parentheses: $3 - 7 = -4$.', 'Multiply $-2 \\times (-4) = +8$.'],
              'Exact: $10 + 8 = 18$.',
              'Watch the double negative: $-2(-4) = +8$, so $10 + 8 = 18$.',
              'Dropping the negative sign on $-2$ when distributing.'
            ),
          ],
          stage4MasteryCheck: [
            mcqQuiz('mm_u1_l1_q1', 'Order of Operations', 'Evaluate $30 \\div 5 \\times 3 - 4$.', ['$14$', '$-2$', '$18$', '$6$'], 0, '$6 \\times 3 - 4 = 18 - 4 = 14$.', 'Divide left-to-right first: $30 \\div 5 = 6$, then multiply by $3$, then subtract $4$.', 'Multiplying $5 \\times 3$ before dividing.'),
            fibQuiz('mm_u1_l1_q2', 'Negative Exponents Sign', 'Evaluate $-3^2 + (-4)^2$.', ['7'], '$-9 + 16 = 7$.', '$-3^2 = -9$ (no parentheses), while $(-4)^2 = +16$.', 'Treating $-3^2$ as $+9$.'),
            tfQuiz('mm_u1_l1_q3', 'Order of Operations', 'In $12 - 5 + 3$, addition is done first to give $4$.', false, 'Left to right gives $(12 - 5) + 3 = 10$.', 'Addition and subtraction share equal priority, so $12 - 5$ comes first.', 'Forcing A before S in PEMDAS.'),
            fibQuiz('mm_u1_l1_q4', 'Signed Numbers', 'Evaluate $6 - 3(2 - 6)$.', ['18'], '$2 - 6 = -4$, $-3(-4) = +12$, $6 + 12 = 18$.', 'Compute parentheses first ($-4$), multiply by $-3$ ($+12$), then add $6$.', 'Writing $6 - 12 = -6$.'),
          ],
        },
        {
          id: 'mm_u1_l2',
          order: 2,
          title: 'Fractions, Ratios & Proportional Thinking',
          singleConceptFocus: 'Adding, multiplying, and dividing fractions and comparing quantities with unit rates.',
          estimatedMinutes: 12,
          visuals: [
            {
              kind: 'bar_chart',
              title: 'Equivalent Fractions Share the Exact Same Proportion',
              yLabel: 'Percent of Whole',
              unit: '%',
              yMax: 100,
              bars: [
                { label: '1/2', value: 50 },
                { label: '2/4', value: 50 },
                { label: '3/6', value: 50 },
                { label: '3/4', value: 75 },
                { label: '6/8', value: 75 },
              ],
              caption: 'Scaling both numerator and denominator by the same factor multiplies the fraction by $1$ — its value never changes.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'If you eat $\\frac{1}{2}$ of a pizza and a friend eats $\\frac{1}{3}$, why is the total NOT $\\frac{2}{5}$?',
            plainExplanation:
              'A fraction $\\frac{a}{b}$ names **how many slices** ($a$, numerator) of a given **slice size** ($b$, denominator). You can only add or subtract slices once they are cut to the **exact same size** (common denominator). Multiplication scales a portion of a portion (multiply tops, multiply bottoms), and dividing by a fraction flips and multiplies by its **reciprocal**.',
            whyItExists:
              'Proportions govern unit conversion, probability, slopes, percentages, and almost every ACT/SAT word problem.',
            realWorldAnalogy:
              'Think of currencies: you cannot add $1$ Euro + $1$ Dollar and call it $2$ Euro-Dollars. Convert to a common unit first.',
            prerequisiteConnection: 'Multiples, factors, and integer multiplication.',
            commonMisunderstandings: [
              'Adding numerators AND denominators ($\\frac{1}{2} + \\frac{1}{3} \\neq \\frac{2}{5}$).',
              'Forgetting to convert division into multiplication by the reciprocal.',
            ],
            definitions: [
              { term: 'Common Denominator', symbol: '\\text{lcm}(b,d)', meaning: 'A shared denominator so both fractions measure equal-sized pieces.' },
              { term: 'Reciprocal', symbol: '\\frac{d}{c}', meaning: 'The flipped fraction whose product with $\\frac{c}{d}$ equals $1$.' },
            ],
          },
          stage2Examples: [
            {
              id: 'mm_u1_l2_ex1',
              difficulty: 'Easy',
              title: 'Adding Unlike Fractions',
              problem: 'Compute $\\frac{1}{2} + \\frac{1}{3}$.',
              steps: [
                { stepNumber: 1, expression: '\\text{lcm}(2,3) = 6', whyNecessary: 'Halves and thirds are different slice sizes; sixths match both.' },
                { stepNumber: 2, expression: '\\frac{1}{2} = \\frac{3}{6}, \\quad \\frac{1}{3} = \\frac{2}{6}', whyNecessary: 'Multiply top and bottom by the same factor so values stay unchanged.' },
                { stepNumber: 3, expression: '\\frac{3+2}{6} = \\frac{5}{6}', whyNecessary: 'Keep the slice size ($6$) and add the number of slices.' },
              ],
              finalAnswer: '$\\frac{5}{6}$',
              keyTakeaway: 'Never add denominators — only add matching numerators.',
            },
            {
              id: 'mm_u1_l2_ex2',
              difficulty: 'Exam-Level',
              title: 'Dividing Fractions & Scaling Ratios',
              problem: 'Compute $\\frac{3}{4} \\div \\frac{9}{8}$ and express in simplest form.',
              steps: [
                { stepNumber: 1, expression: '\\frac{3}{4} \\times \\frac{8}{9}', whyNecessary: 'Dividing by a fraction asks how many copies fit inside — identical to multiplying by its reciprocal.' },
                { stepNumber: 2, expression: '\\frac{3 \\cdot 8}{4 \\cdot 9} = \\frac{1 \\cdot 2}{1 \\cdot 3}', whyNecessary: 'Cross-canceling $3/9 = 1/3$ and $8/4 = 2/1$ shrinks arithmetic and prevents mistakes.' },
                { stepNumber: 3, expression: '\\frac{2}{3}', whyNecessary: 'Verify $\\gcd(2,3)=1$, so it is fully simplified.' },
              ],
              finalAnswer: '$\\frac{2}{3}$',
              keyTakeaway: 'Cross-cancel BEFORE multiplying to save time on timed exams.',
              commonMistake: 'Flipping the first fraction instead of the second.',
            },
          ],
          stage3Practice: [
            mcqPractice('mm_u1_l2_p1', 'Fraction Addition', 'Compute $\\frac{2}{3} + \\frac{1}{6}$.', ['$\\frac{3}{9}$', '$\\frac{5}{6}$', '$\\frac{3}{6}$', '$\\frac{1}{2}$'], 1, ['Use common denominator $6$.', '$\\frac{2}{3} = \\frac{4}{6}$.'], 'Yes: $\\frac{4}{6} + \\frac{1}{6} = \\frac{5}{6}$.', 'Convert $\\frac{2}{3}$ into $\\frac{4}{6}$ first, then add numerators.', 'Adding denominators directly.'),
            mcqPractice('mm_u1_l2_p2', 'Fraction Division', 'Compute $\\frac{2}{5} \\div \\frac{4}{15}$.', ['$\\frac{8}{75}$', '$\\frac{3}{2}$', '$\\frac{2}{3}$', '$\\frac{6}{5}$'], 1, ['Flip the second fraction: $\\frac{2}{5} \\times \\frac{15}{4}$.', 'Cross-cancel $15/5=3$ and $2/4=1/2$.'], 'Correct: $\\frac{3}{2}$.', 'Flip $\\frac{4}{15}$ to $\\frac{15}{4}$ and multiply: $\\frac{30}{20} = \\frac{3}{2}$.', 'Multiplying straight across without taking reciprocal.'),
            fibPractice('mm_u1_l2_p3', 'Unit Rate', 'If $5$ notebooks cost $\\$12$, how much do $15$ notebooks cost in dollars?', ['36'], ['$15$ is $3$ times as many as $5$.', 'Scale $\\$12 \\times 3$.'], 'Exact: $\\$36$.', 'Multiply both quantities by $3$: $12 \\times 3 = 36$.', 'Adding $10$ instead of multiplying by $3$.'),
            tfPractice('mm_u1_l2_p4', 'Proportions', 'The ratios $6:8$ and $9:12$ are equivalent.', true, ['Simplify $6/8$ and $9/12$.', 'Both reduce to $3/4$.'], 'Correct — both equal $\\frac{3}{4}$.', 'Divide $6:8$ by $2$ and $9:12$ by $3$; both equal $3:4$.', 'Checking additive differences instead of multiplicative ratios.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('mm_u1_l2_q1', 'Fraction Addition', 'Evaluate $\\frac{3}{4} - \\frac{1}{6}$.', ['$\\frac{2}{2}$', '$\\frac{7}{12}$', '$\\frac{1}{3}$', '$\\frac{5}{12}$'], 1, 'Common denominator $12$: $\\frac{9}{12} - \\frac{2}{12} = \\frac{7}{12}$.', 'Use $\\text{lcm}(4,6)=12$.', 'Subtracting denominators.'),
            mcqQuiz('mm_u1_l2_q2', 'Fraction Division', 'Evaluate $\\frac{5}{6} \\div \\frac{10}{9}$.', ['$\\frac{3}{4}$', '$\\frac{25}{27}$', '$\\frac{4}{3}$', '$\\frac{1}{2}$'], 0, '$\\frac{5}{6} \\times \\frac{9}{10} = \\frac{45}{60} = \\frac{3}{4}$.', 'Flip the divisor and multiply.', 'Forgetting to invert the divisor.'),
            fibQuiz('mm_u1_l2_q3', 'Unit Rate', 'A train travels $210$ km in $3$ hours. At the same rate, how many km in $5$ hours?', ['350'], 'Unit rate $= 70$ km/h, so $70 \\times 5 = 350$ km.', 'Divide $210 \\div 3 = 70$ km/h, then multiply by $5$.', 'Adding $2$ to $210$.'),
            tfQuiz('mm_u1_l2_q4', 'Proportions', 'In $\\frac{a}{b} = \\frac{c}{d}$, cross-multiplication gives $ad = bc$.', true, 'Multiplying both sides by $bd$ clears both denominators and yields $ad = bc$.', 'Clear fractions by multiplying both sides by $bd$.', 'Cross-adding instead of cross-multiplying.'),
          ],
        },
        {
          id: 'mm_u1_l3',
          order: 3,
          title: 'Percentages & Percent Change',
          singleConceptFocus: 'Computing percent of a value, percent increase/decrease, and avoiding the base-change trap.',
          estimatedMinutes: 10,
          visuals: [
            {
              kind: 'data_table',
              title: 'Multiplier Shortcut Table',
              headers: ['Situation', 'Decimal Multiplier', 'Example on $100'],
              rows: [
                ['Increase by 20%', '× 1.20', '$120'],
                ['Decrease by 20%', '× 0.80', '$80'],
                ['Increase by 20%, then decrease by 20%', '× 1.20 × 0.80 = 0.96', '$96 (−4% net!)'],
                ['Increase by 5%', '× 1.05', '$105'],
              ],
              caption: 'Always apply successive percent changes to the **new** value — percentages do not add across changing bases.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'If a jacket rises $20\\%$ in price and then goes on sale for $20\\%$ off, is it back to the original price?',
            plainExplanation:
              '"Percent" literally means **per hundred** ($\\% = \\frac{1}{100}$). Every percent change formula divides the **difference** by the **original starting value**: $\\frac{\\text{new} - \\text{old}}{\\text{old}} \\times 100\\%$. Using a **multiplier** ($1 + r$ or $1 - r$) makes multi-step growth and discounts effortless.',
            whyItExists:
              'Interest rates, inflation, statistics, tax, and SAT data problems all rely on percent multipliers.',
            realWorldAnalogy:
              'If a $\\$100$ jacket rises $20\\%$ to $\\$120$, the $20\\%$ discount takes $20\\%$ of the **larger** $\\$120$ ($\\$24$ off), leaving $\\$96$.',
            prerequisiteConnection: 'Decimals and fraction multiplication from Lesson 2.',
            commonMisunderstandings: [
              'Thinking $+20\\%$ then $-20\\%$ cancels to $0\\%$ (actually $1.2 \\times 0.8 = 0.96$, a $4\\%$ drop).',
              'Dividing by the new value instead of the original value.',
            ],
            definitions: [
              { term: 'Percent Change', symbol: '\\frac{\\text{new}-\\text{old}}{\\text{old}}\\cdot 100\\%', meaning: 'Relative change measured from the original baseline.' },
              { term: 'Multiplier', symbol: '1 \\pm r', meaning: 'Single decimal factor representing an increase or decrease.' },
            ],
          },
          stage2Examples: [
            {
              id: 'mm_u1_l3_ex1',
              difficulty: 'Easy',
              title: 'Finding Percent Increase',
              problem: 'A town grows from $800$ to $920$ residents. What is the percent increase?',
              steps: [
                { stepNumber: 1, expression: '920 - 800 = 120', whyNecessary: 'Measure the raw change first.' },
                { stepNumber: 2, expression: '\\frac{120}{800} = 0.15', whyNecessary: 'Divide by the ORIGINAL baseline ($800$), never $920$.' },
                { stepNumber: 3, expression: '0.15 \\times 100\\% = 15\\%', whyNecessary: 'Convert decimal ratio into percent.' },
              ],
              finalAnswer: '$15\\%$',
              keyTakeaway: 'Denominator is ALWAYS the starting ("old") value.',
            },
            {
              id: 'mm_u1_l3_ex2',
              difficulty: 'Exam-Level',
              title: 'Working Backwards to Original Price',
              problem: 'After a $25\\%$ discount, a laptop costs $\\$600$. Find its original price.',
              steps: [
                { stepNumber: 1, expression: '1 - 0.25 = 0.75', whyNecessary: 'The sale price is $75\\%$ of the original price.' },
                { stepNumber: 2, expression: '0.75 P = 600', whyNecessary: 'Set up the equation relating original price $P$ to sale price.' },
                { stepNumber: 3, expression: 'P = \\frac{600}{0.75} = 800', whyNecessary: 'Divide by $0.75$ (do NOT add $25\\%$ of $600$!).' },
              ],
              finalAnswer: '$\\$800$',
              keyTakeaway: 'Adding $25\\%$ to $\\$600$ gives $\\$750$ (wrong!). Divide by the multiplier $0.75$.',
            },
          ],
          stage3Practice: [
            fibPractice('mm_u1_l3_p1', 'Percent Multiplier', 'What is $15\\%$ of $240$?', ['36'], ['Compute $0.15 \\times 240$.', '$10\\%$ is $24$, $5\\%$ is $12$.'], 'Nice! $24 + 12 = 36$.', 'Convert $15\\% = 0.15$ and multiply by $240$.', 'Shifting decimal by the wrong place.'),
            fibPractice('mm_u1_l3_p2', 'Percent Change', 'Score rises from $50$ to $65$. Enter the percent increase (number only).', ['30'], ['Change $= 65 - 50 = 15$.', 'Divide by original $50$: $15/50 = 0.30$.'], 'Correct: $30\\%$.', 'Always divide the difference ($15$) by the original ($50$).', 'Dividing by $65$ instead of $50$.'),
            mcqPractice('mm_u1_l3_p3', 'Successive Change', 'A price rises $10\\%$ then falls $10\\%$. What is the net change?', ['$0\\%$', '$-1\\%$', '$+1\\%$', '$-10\\%$'], 1, ['Multiply $1.10 \\times 0.90$.', '$1.10 \\times 0.90 = 0.99$.'], 'Spot on: $0.99$ means $1\\%$ lower.', 'Multiply the multipliers: $1.1 \\times 0.9 = 0.99$, which is $-1\\%$.', 'Adding $+10\\%$ and $-10\\%$ directly.'),
            fibPractice('mm_u1_l3_p4', 'Reverse Percent', 'After a $20\\%$ discount, a book costs $\\$24$. Original price in dollars?', ['30'], ['Sale price is $0.80 \\times P$.', 'Solve $0.80P = 24$.'], 'Exact: $\\$30$.', 'Divide $\\$24 \\div 0.80 = \\$30$.', 'Adding $20\\%$ of $24$ ($28.80$).'),
          ],
          stage4MasteryCheck: [
            fibQuiz('mm_u1_l3_q1', 'Percent Change', 'Population drops from $400$ to $340$. Enter the percent decrease (number only).', ['15'], '$(400-340)/400 = 60/400 = 15\\%$.', 'Divide the drop ($60$) by original ($400$).', 'Dividing by $340$.'),
            mcqQuiz('mm_u1_l3_q2', 'Successive Change', 'A stock gains $25\\%$, then loses $20\\%$. Net result?', ['$+5\\%$', '$0\\%$', '$-5\\%$', '$+4\\%$'], 1, '$1.25 \\times 0.80 = 1.00$ ($0\\%$ net change).', 'Multiply $1.25 \\times 0.80 = 1.00$, returning exactly to $100\\%$.', 'Adding $+25 - 20 = +5\\%$.'),
            fibQuiz('mm_u1_l3_q3', 'Reverse Percent', 'With $10\\%$ tax included, total bill is $\\$88$. Pre-tax price in dollars?', ['80'], '$1.10P = 88 \\Rightarrow P = 80$.', 'Divide $88$ by $1.10$, not subtract $10\\%$ of $88$.', 'Computing $88 - 8.8 = 79.2$.'),
            tfQuiz('mm_u1_l3_q4', 'Percent Multiplier', 'Increasing a number by $50\\%$ is identical to multiplying by $1.5$.', true, '$1 + 0.50 = 1.50$.', 'Original ($100\\%$) plus $50\\%$ equals $150\\% = 1.5$.', 'Multiplying by $0.5$ instead of $1.5$.'),
          ],
        },
      ],
      unitExam: {
        id: 'mm_u1_exam',
        title: 'Unit 1 Test: Arithmetic & Number Foundations',
        passingScoreRatio: 0.75,
        questions: [
          mcqQuiz('mm_u1_e1', 'Order of Operations', 'Evaluate $40 \\div 4 \\times 2 + 3$.', ['$8$', '$23$', '$13$', '$10$'], 1, '$10 \\times 2 + 3 = 23$.', 'Left-to-right for $\\div$ and $\\times$.', 'Multiplying $4 \\times 2$ first.', 'mm_u1_l1'),
          fibQuiz('mm_u1_e2', 'Negative Exponents Sign', 'Evaluate $-6^2 + 40$.', ['4'], '$-36 + 40 = 4$.', '$-6^2 = -36$ because no parentheses wrap $-6$.', 'Writing $+36$.', 'mm_u1_l1'),
          mcqQuiz('mm_u1_e3', 'Signed Numbers', 'Evaluate $8 - 2(3 - 8)$.', ['$-2$', '$18$', '$2$', '$-12$'], 1, '$8 - 2(-5) = 8 + 10 = 18$.', 'Parentheses give $-5$, times $-2$ gives $+10$.', 'Dropping double negative.', 'mm_u1_l1'),
          mcqQuiz('mm_u1_e4', 'Fraction Addition', 'Compute $\\frac{1}{4} + \\frac{2}{5}$.', ['$\\frac{3}{9}$', '$\\frac{13}{20}$', '$\\frac{3}{20}$', '$\\frac{11}{20}$'], 1, '$\\frac{5}{20} + \\frac{8}{20} = \\frac{13}{20}$.', 'Common denominator is $20$.', 'Adding denominators.', 'mm_u1_l2'),
          mcqQuiz('mm_u1_e5', 'Fraction Division', 'Compute $\\frac{4}{9} \\div \\frac{2}{3}$.', ['$\\frac{8}{27}$', '$\\frac{2}{3}$', '$\\frac{3}{2}$', '$\\frac{4}{6}$'], 1, '$\\frac{4}{9} \\times \\frac{3}{2} = \\frac{12}{18} = \\frac{2}{3}$.', 'Invert the divisor and multiply.', 'Forgetting reciprocal.', 'mm_u1_l2'),
          fibQuiz('mm_u1_e6', 'Unit Rate', 'If $4$ liters cover $28\\text{ m}^2$, how many $\\text{m}^2$ do $7$ liters cover?', ['49'], '$7\\text{ m}^2/\\text{L} \\times 7 = 49$.', 'Find unit rate $28/4 = 7$, then multiply by $7$.', 'Scaling additively.', 'mm_u1_l2'),
          fibQuiz('mm_u1_e7', 'Percent Change', 'Price rises from $200$ to $250$. Enter percent increase (number only).', ['25'], '$(250-200)/200 = 50/200 = 25\\%$.', 'Divide increase by original $200$.', 'Dividing by $250$.', 'mm_u1_l3'),
          mcqQuiz('mm_u1_e8', 'Reverse Percent', 'After a $30\\%$ discount, an item sells for $\\$70$. Original price?', ['$\\$91$', '$\\$100$', '$\\$105$', '$\\$90$'], 1, '$0.70P = 70 \\Rightarrow P = \\$100$.', 'Divide by $0.70$.', 'Adding $30\\%$ of $70$.', 'mm_u1_l3'),
        ],
      },
    },

    // UNIT 2: Pre-Algebra
    {
      id: 'mm_u2_prealg',
      order: 2,
      title: 'Pre-Algebra: Variables, Exponents & Roots',
      summary: 'Transition comfortably from numbers to symbols, combining like terms, integer exponents, and square roots.',
      prerequisiteSummary: 'Requires Unit 1 (signed arithmetic & order of operations).',
      lessons: [
        {
          id: 'mm_u2_l1',
          order: 1,
          title: 'Expressions, Variables & Combining Like Terms',
          singleConceptFocus: 'Simplifying algebraic expressions by distributing and grouping terms with identical variable powers.',
          estimatedMinutes: 10,
          visuals: [
            {
              kind: 'concept_diagram',
              title: 'Like Terms vs. Unlike Terms',
              diagram: {
                title: 'Can Two Terms Combine?',
                kind: 'comparison',
                nodes: [
                  { id: 'lt1', label: '3x + 5x', sublabel: 'YES → 8x (same variable & power)' },
                  { id: 'lt2', label: '3x + 5x²', sublabel: 'NO (powers 1 ≠ 2)' },
                  { id: 'lt3', label: '3x + 5y', sublabel: 'NO (variables differ)' },
                  { id: 'lt4', label: '2(x + 4)', sublabel: 'DISTRIBUTE → 2x + 8' },
                ],
                edges: [],
              },
            },
          ],
          stage1Intro: {
            hookQuestion: 'Why can you simplify $3x + 5x$ to $8x$, but you can NEVER combine $3x + 5x^2$?',
            plainExplanation:
              'A **variable** like $x$ is simply a placeholder for an unknown number. **Like terms** share the exact same variables raised to the exact same exponents. When you distribute $a(b + c) = ab + ac$, you multiply $a$ by EVERY term inside the parentheses.',
            whyItExists: 'Simplifying turns messy formulas into clean building blocks before solving equations.',
            realWorldAnalogy: '$3$ apples ($3x$) plus $5$ apples ($5x$) is $8$ apples ($8x$). $3$ apples plus $5$ square boxes of apples ($5x^2$) cannot merge into one count.',
            prerequisiteConnection: 'Signed arithmetic from Unit 1.',
            definitions: [
              { term: 'Like Terms', symbol: 'ax^n,\\ bx^n', meaning: 'Terms with identical variables and exponents.' },
              { term: 'Distributive Property', symbol: 'a(b+c)=ab+ac', meaning: 'Multiplication distributes across addition/subtraction inside parentheses.' },
            ],
          },
          stage2Examples: [
            {
              id: 'mm_u2_l1_ex1', difficulty: 'Easy', title: 'Basic Grouping',
              problem: 'Simplify $4x + 7 - 2x + 3$.',
              steps: [
                { stepNumber: 1, expression: '(4x - 2x) + (7 + 3)', whyNecessary: 'Group matching $x$-terms and constants separately.' },
                { stepNumber: 2, expression: '2x + 10', whyNecessary: 'Add coefficients of like terms.' },
              ],
              finalAnswer: '$2x + 10$', keyTakeaway: 'Carry the sign in front of each term when reordering.',
            },
            {
              id: 'mm_u2_l1_ex2', difficulty: 'Intermediate', title: 'Distributing a Negative',
              problem: 'Simplify $5x - 2(3x - 4) + x^2$.',
              steps: [
                { stepNumber: 1, expression: '-2(3x) = -6x, \\quad -2(-4) = +8', whyNecessary: 'Distribute the ENTIRE $-2$, including its negative sign.' },
                { stepNumber: 2, expression: 'x^2 + (5x - 6x) + 8 = x^2 - x + 8', whyNecessary: 'Leave $x^2$ separate since its exponent differs from $x$.' },
              ],
              finalAnswer: '$x^2 - x + 8$', keyTakeaway: 'The #1 error is forgetting to negate the second term inside parentheses.',
            },
          ],
          stage3Practice: [
            mcqPractice('mm_u2_l1_p1', 'Like Terms', 'Simplify $3(x + 2) - 4x$.', ['$-x + 6$', '$7x + 6$', '$-x + 2$', '$x + 6$'], 0, ['Distribute $3$: $3x + 6$.', 'Combine $3x - 4x$.'], 'Correct: $-x + 6$.', 'Distribute to get $3x + 6 - 4x = -x + 6$.', 'Forgetting to multiply $3 \\times 2$.'),
            mcqPractice('mm_u2_l1_p2', 'Like Terms', 'Which expression simplifies to $2x^2 + 3x$?', ['$5x^3$', '$x^2 + 3x + x^2$', '$2x + 3x^2$', '$6x^3$'], 1, ['Combine matching powers only.', '$x^2 + x^2 = 2x^2$.'], 'Right! $x^2 + x^2 + 3x = 2x^2 + 3x$.', 'Only $x^2$ combines with $x^2$; $3x$ stays separate.', 'Adding exponents when adding terms.'),
            tfPractice('mm_u2_l1_p3', 'Distribution', '$-(x - 5)$ simplifies to $-x - 5$.', false, ['Rewrite as $-1(x - 5)$.', 'Multiply $-1 \\times (-5)$.'], 'Good catch: $-1(-5) = +5$, so it is $-x + 5$.', 'Distributing the negative flips BOTH signs: $-x + 5$.', 'Forgetting to distribute the negative to the second term.'),
            fibPractice('mm_u2_l1_p4', 'Evaluation', 'If $x = -2$, evaluate $x^2 - 3x$.', ['10'], ['$(-2)^2 = 4$.', '$-3(-2) = +6$.'], 'Exact: $4 + 6 = 10$.', 'Substitute carefully: $(-2)^2 - 3(-2) = 4 + 6 = 10$.', 'Writing $(-2)^2 = -4$.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('mm_u2_l1_q1', 'Distribution', 'Simplify $4(2x - 1) - 3(x + 2)$.', ['$5x - 10$', '$5x + 2$', '$11x - 10$', '$5x - 2$'], 0, '$8x - 4 - 3x - 6 = 5x - 10$.', 'Distribute $-3$ to both $x$ and $+2$.', 'Leaving $+6$ instead of $-6$.'),
            mcqQuiz('mm_u2_l1_q2', 'Like Terms', 'Simplify $2a + 3b - 5a + b$.', ['$-3a + 4b$', '$7a + 4b$', '$-3a + 2b$', '$ab$'], 0, '$(2-5)a + (3+1)b = -3a + 4b$.', 'Group $a$ with $a$ and $b$ with $b$.', 'Dropping coefficient $1$ on $b$.'),
            fibQuiz('mm_u2_l1_q3', 'Evaluation', 'Evaluate $2x^2 + x$ when $x = -3$.', ['15'], '$2(9) + (-3) = 18 - 3 = 15$.', 'Square $-3$ first ($+9$), multiply by $2$ ($18$), subtract $3$.', 'Multiplying $2(-3)$ before squaring.'),
            tfQuiz('mm_u2_l1_q4', 'Like Terms', '$x + x = x^2$ for all real numbers $x$.', false, 'Try $x = 3$: $3+3=6$, while $3^2=9$.', '$x + x = 2x$ (addition adds coefficients); $x \\cdot x = x^2$.', 'Confusing addition with multiplication.'),
          ],
        },
        {
          id: 'mm_u2_l2',
          order: 2,
          title: 'Integer Exponent Laws',
          singleConceptFocus: 'Using product, quotient, power, zero, and negative exponent rules from definition.',
          estimatedMinutes: 12,
          visuals: [
            {
              kind: 'data_table',
              title: 'Why $a^0 = 1$ and $a^{-n} = 1/a^n$',
              headers: ['Power', 'Value (base 2)', 'Pattern moving down'],
              rows: [['2³', '8', 'Start'], ['2²', '4', '÷ 2'], ['2¹', '2', '÷ 2'], ['2⁰', '1', '÷ 2'], ['2⁻¹', '1/2', '÷ 2'], ['2⁻²', '1/4', '÷ 2']],
              caption: 'Zero and negative exponents are not random rules — they preserve dividing by the base each time the exponent drops by $1$.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'Why does $2^0$ equal $1$ instead of $0$?',
            plainExplanation:
              'Positive exponents count repeated multiplication: $a^3 = a \\cdot a \\cdot a$. Every time you lower the exponent by $1$, you **divide by $a$**. From $a^1 = a$, divide by $a$ to get $a^0 = 1$. Divide again to get $a^{-1} = \\frac{1}{a}$. All five exponent laws follow directly from counting factors.',
            whyItExists: 'Scientific notation, exponential growth, logarithms, and calculus derivatives all depend on rewriting expressions with clean exponents.',
            realWorldAnalogy: 'Think of halving a piece of paper or scaling digital storage ($2^{10} = 1024$).',
            prerequisiteConnection: 'Signed arithmetic and fraction simplification.',
            definitions: [
              { term: 'Product Rule', symbol: 'a^m \\cdot a^n = a^{m+n}', meaning: 'Same base multiplied adds exponents.' },
              { term: 'Quotient Rule', symbol: '\\frac{a^m}{a^n} = a^{m-n}', meaning: 'Same base divided subtracts exponents.' },
              { term: 'Power Rule', symbol: '(a^m)^n = a^{mn}', meaning: 'Raising a power to a power multiplies exponents.' },
            ],
          },
          stage2Examples: [
            {
              id: 'mm_u2_l2_ex1', difficulty: 'Easy', title: 'Combining Same Bases',
              problem: 'Simplify $\\frac{x^7 \\cdot x^2}{x^4}$.',
              steps: [
                { stepNumber: 1, expression: 'x^{7+2} = x^9', whyNecessary: 'Multiplying matching bases adds factor counts.' },
                { stepNumber: 2, expression: '\\frac{x^9}{x^4} = x^{9-4} = x^5', whyNecessary: 'Four factors cancel between numerator and denominator.' },
              ],
              finalAnswer: '$x^5$', keyTakeaway: 'Base stays $x$; only exponents add/subtract.',
            },
            {
              id: 'mm_u2_l2_ex2', difficulty: 'Exam-Level', title: 'Negative & Power Rules Together',
              problem: 'Simplify $(2x^{-2}y^3)^3$ with positive exponents only.',
              steps: [
                { stepNumber: 1, expression: '2^3 \\cdot (x^{-2})^3 \\cdot (y^3)^3 = 8x^{-6}y^9', whyNecessary: 'The outer power applies to EVERY factor inside, including the $2$.' },
                { stepNumber: 2, expression: '\\frac{8y^9}{x^6}', whyNecessary: 'Move $x^{-6}$ to the denominator to write with positive exponents.' },
              ],
              finalAnswer: '$\\frac{8y^9}{x^6}$', keyTakeaway: 'A negative exponent means reciprocal, NOT a negative number!',
            },
          ],
          stage3Practice: [
            mcqPractice('mm_u2_l2_p1', 'Exponent Laws', 'Simplify $x^3 \\cdot x^5$.', ['$x^{15}$', '$x^8$', '$2x^8$', '$x^2$'], 1, ['Same base multiplied → add exponents.', '$3 + 5 = 8$.'], 'Correct: $x^8$.', 'Add exponents when multiplying matching bases.', 'Multiplying exponents instead of adding.'),
            fibPractice('mm_u2_l2_p2', 'Zero & Negative', 'Evaluate $5^0 + 2^{-1}$ as a decimal.', ['1.5'], ['$5^0 = 1$.', '$2^{-1} = 0.5$.'], 'Yes: $1 + 0.5 = 1.5$.', '$5^0 = 1$ and $2^{-1} = 1/2 = 0.5$.', 'Thinking $5^0 = 0$ or $2^{-1} = -2$.'),
            mcqPractice('mm_u2_l2_p3', 'Power Rule', 'Simplify $(3a^2)^3$.', ['$9a^6$', '$27a^6$', '$27a^5$', '$3a^6$'], 1, ['Apply cube to BOTH $3$ and $a^2$.', '$3^3 = 27$ and $(a^2)^3 = a^6$.'], 'Exact: $27a^6$.', 'Cube the coefficient too: $3^3 = 27$.', 'Forgetting to raise $3$ to the 3rd power.'),
            tfPractice('mm_u2_l2_p4', 'Negative Exponents', '$3^{-2}$ is a negative number.', false, ['Negative exponent means reciprocal.', '$3^{-2} = \\frac{1}{3^2} = \\frac{1}{9}$.'], 'Correct — $\\frac{1}{9}$ is positive!', 'Negative exponents flip into the denominator; they never change sign.', 'Confusing negative exponents with negative bases.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('mm_u2_l2_q1', 'Quotient Rule', 'Simplify $\\frac{y^8}{y^3}$.', ['$y^5$', '$y^{11}$', '$y^{24}$', '$y^{8/3}$'], 0, '$y^{8-3} = y^5$.', 'Subtract denominator exponent from numerator exponent.', 'Dividing exponents.'),
            mcqQuiz('mm_u2_l2_q2', 'Power Rule', 'Simplify $(2m^3)^4$.', ['$8m^7$', '$16m^{12}$', '$2m^{12}$', '$16m^7$'], 1, '$2^4 m^{3\\cdot 4} = 16m^{12}$.', 'Apply power $4$ to both $2$ and $m^3$.', 'Forgetting $2^4$.'),
            fibQuiz('mm_u2_l2_q3', 'Zero & Negative', 'Evaluate $4 \\cdot 2^{-2} + 7^0$.', ['2'], '$4 \\cdot \\frac{1}{4} + 1 = 1 + 1 = 2$.', '$2^{-2} = 1/4$ and $7^0 = 1$.', 'Setting $7^0 = 0$.'),
            tfQuiz('mm_u2_l2_q4', 'Exponent Laws', '$(x^3)^2 = x^5$.', false, 'Power of a power multiplies: $3 \\times 2 = 6$.', 'It equals $x^6$, not $x^5$.', 'Adding exponents instead of multiplying.'),
          ],
        },
        {
          id: 'mm_u2_l3',
          order: 3,
          title: 'Square Roots & Simplifying Radicals',
          singleConceptFocus: 'Evaluating principal square roots and factoring out perfect squares.',
          estimatedMinutes: 10,
          visuals: [
            {
              kind: 'coordinate_graph',
              title: 'Graph of $y = \\sqrt{x}$ (Domain $x \\ge 0$)',
              xMin: 0, xMax: 16, yMin: 0, yMax: 5, xLabel: 'x', yLabel: '√x',
              series: [{ label: '$y = \\sqrt{x}$', points: sampleCurve((x) => Math.sqrt(x), 0, 16, 40) }],
              keyPoints: [{ x: 1, y: 1, label: '(1,1)' }, { x: 4, y: 2, label: '(4,2)' }, { x: 9, y: 3, label: '(9,3)' }, { x: 16, y: 4, label: '(16,4)' }],
              caption: 'Notice the square root curve grows quickly at first and flattens out as $x$ increases — and requires $x \\ge 0$ for real numbers.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'What is the side length of a square whose area is $50$?',
            plainExplanation:
              'The principal square root $\\sqrt{a}$ asks: **what non-negative number multiplied by itself gives $a$?** When $a$ is not a perfect square, pull out the largest **perfect square factor**: $\\sqrt{a \\cdot b} = \\sqrt{a} \\cdot \\sqrt{b}$. Crucially, $\\sqrt{x + y}$ does **NOT** equal $\\sqrt{x} + \\sqrt{y}$!',
            whyItExists: 'Radicals appear in the Pythagorean theorem, quadratic formula, distance formula, and physics kinematics.',
            realWorldAnalogy: 'Finding the side of a square tile from its printed area.',
            prerequisiteConnection: 'Squares and prime factorization.',
            definitions: [{ term: 'Principal Root', symbol: '\\sqrt{a}', meaning: 'The non-negative value whose square equals $a$.' }],
          },
          stage2Examples: [
            {
              id: 'mm_u2_l3_ex1', difficulty: 'Easy', title: 'Factoring Out a Perfect Square',
              problem: 'Simplify $\\sqrt{50}$.',
              steps: [
                { stepNumber: 1, expression: '50 = 25 \\times 2', whyNecessary: '$25$ is the largest perfect square dividing $50$.' },
                { stepNumber: 2, expression: '\\sqrt{25} \\cdot \\sqrt{2} = 5\\sqrt{2}', whyNecessary: 'Split multiplication under a radical and evaluate $\\sqrt{25} = 5$.' },
              ],
              finalAnswer: '$5\\sqrt{2}$', keyTakeaway: 'Look for $4, 9, 16, 25, 36, 49...$ inside the radical.',
            },
            {
              id: 'mm_u2_l3_ex2', difficulty: 'Intermediate', title: 'Why Radicals Do Not Split Across Addition',
              problem: 'Compare $\\sqrt{9 + 16}$ with $\\sqrt{9} + \\sqrt{16}$.',
              steps: [
                { stepNumber: 1, expression: '\\sqrt{9 + 16} = \\sqrt{25} = 5', whyNecessary: 'Evaluate the sum inside the radical first (grouping rule).' },
                { stepNumber: 2, expression: '\\sqrt{9} + \\sqrt{16} = 3 + 4 = 7 \\neq 5', whyNecessary: 'Splitting across addition produces the wrong value!' },
              ],
              finalAnswer: '$5$ (NOT $7$)', keyTakeaway: 'Radicals split across $\\times$ and $\\div$, NEVER across $+$ or $-$.',
            },
          ],
          stage3Practice: [
            mcqPractice('mm_u2_l3_p1', 'Simplifying Radicals', 'Simplify $\\sqrt{72}$.', ['$6\\sqrt{2}$', '$8\\sqrt{9}$', '$3\\sqrt{8}$', '$12\\sqrt{2}$'], 0, ['Largest perfect square dividing $72$ is $36$.', '$\\sqrt{36 \\cdot 2} = 6\\sqrt{2}$.'], 'Correct: $6\\sqrt{2}$.', '$72 = 36 \\times 2$, giving $6\\sqrt{2}$.', 'Stopping at $3\\sqrt{8}$ before pulling out $4$.'),
            fibPractice('mm_u2_l3_p2', 'Radicals & Addition', 'Evaluate $\\sqrt{36 + 64}$.', ['10'], ['Add inside first.', '$\\sqrt{100} = ?$'], 'Exact: $10$ (NOT $6 + 8 = 14$!).', 'Add $36 + 64 = 100$ first, then take $\\sqrt{100} = 10$.', 'Splitting $\\sqrt{a+b}$ into $\\sqrt{a}+\\sqrt{b}$.'),
            tfPractice('mm_u2_l3_p3', 'Principal Root', 'For real numbers, $\\sqrt{16} = \\pm 4$.', false, ['The $\\sqrt{\\phantom{x}}$ symbol denotes only the principal (non-negative) root.'], 'Right — $\\sqrt{16} = 4$ only (whereas $x^2 = 16$ has solutions $\\pm 4$).', 'The radical sign returns the non-negative root $4$.', 'Confusing $\\sqrt{16}$ with solving $x^2=16$.'),
            mcqPractice('mm_u2_l3_p4', 'Like Radicals', 'Simplify $3\\sqrt{2} + 5\\sqrt{2}$.', ['$8\\sqrt{4}$', '$8\\sqrt{2}$', '$15\\sqrt{2}$', '$8$'], 1, ['Treat $\\sqrt{2}$ like a variable $x$.', '$3x + 5x = 8x$.'], 'Yes: $8\\sqrt{2}$.', 'Add coefficients while keeping $\\sqrt{2}$ unchanged.', 'Adding the radicands inside.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('mm_u2_l3_q1', 'Simplifying Radicals', 'Simplify $\\sqrt{48}$.', ['$4\\sqrt{3}$', '$2\\sqrt{12}$', '$6\\sqrt{2}$', '$8\\sqrt{3}$'], 0, '$\\sqrt{16 \\cdot 3} = 4\\sqrt{3}$.', 'Use the largest square factor $16$.', 'Leaving $\\sqrt{12}$ unsimplified.'),
            fibQuiz('mm_u2_l3_q2', 'Radicals & Addition', 'Evaluate $\\sqrt{16 + 9}$.', ['5'], '$\\sqrt{25} = 5$.', 'Add under the radical first.', 'Returning $4+3=7$.'),
            mcqQuiz('mm_u2_l3_q3', 'Like Radicals', 'Simplify $\\sqrt{18} + \\sqrt{8}$.', ['$\\sqrt{26}$', '$5\\sqrt{2}$', '$6\\sqrt{2}$', '$10\\sqrt{2}$'], 1, '$3\\sqrt{2} + 2\\sqrt{2} = 5\\sqrt{2}$.', 'Simplify each radical first, then combine.', 'Adding under the square root.'),
            tfQuiz('mm_u2_l3_q4', 'Principal Root', 'The expression $\\sqrt{x^2}$ equals $|x|$ for all real $x$.', true, 'Try $x = -3$: $\\sqrt{(-3)^2} = \\sqrt{9} = 3 = |-3|$.', 'The principal root is always non-negative, hence $|x|$.', 'Writing $x$ even when $x < 0$.'),
          ],
        },
      ],
      unitExam: {
        id: 'mm_u2_exam',
        title: 'Unit 2 Test: Pre-Algebra',
        passingScoreRatio: 0.75,
        questions: [
          mcqQuiz('mm_u2_e1', 'Distribution', 'Simplify $3(x - 4) - 2(x + 1)$.', ['$x - 14$', '$x - 10$', '$x - 13$', '$5x - 14$'], 0, '$3x - 12 - 2x - 2 = x - 14$.', 'Distribute negative to both terms.', 'Sign slip on $-2(1)$.', 'mm_u2_l1'),
          fibQuiz('mm_u2_e2', 'Evaluation', 'Evaluate $x^2 - 2x$ at $x = -4$.', ['24'], '$16 + 8 = 24$.', '$(-4)^2 - 2(-4) = 16 + 8 = 24$.', 'Squaring sign error.', 'mm_u2_l1'),
          tfQuiz('mm_u2_e3', 'Like Terms', '$2x^2 + 3x^2 = 5x^4$.', false, 'Equals $5x^2$; exponents do not add when adding terms.', 'Only coefficients add.', 'Adding exponents on sums.', 'mm_u2_l1'),
          mcqQuiz('mm_u2_e4', 'Exponent Laws', 'Simplify $\\frac{x^5 \\cdot x^3}{x^2}$.', ['$x^6$', '$x^{10}$', '$x^4$', '$x^{7.5}$'], 0, '$x^{8-2} = x^6$.', 'Add top, subtract bottom.', 'Multiplying exponents.', 'mm_u2_l2'),
          mcqQuiz('mm_u2_e5', 'Power Rule', 'Simplify $(3x^2y)^2$.', ['$6x^4y^2$', '$9x^4y^2$', '$9x^2y^2$', '$3x^4y^2$'], 1, '$3^2 x^4 y^2 = 9x^4y^2$.', 'Square all factors.', 'Forgetting $3^2$.', 'mm_u2_l2'),
          fibQuiz('mm_u2_e6', 'Zero & Negative', 'Evaluate $9^0 + 3^{-1} \\cdot 6$.', ['3'], '$1 + 2 = 3$.', '$9^0=1$ and $(1/3)(6)=2$.', 'Setting $9^0=0$.', 'mm_u2_l2'),
          mcqQuiz('mm_u2_e7', 'Simplifying Radicals', 'Simplify $\\sqrt{75}$.', ['$5\\sqrt{3}$', '$3\\sqrt{5}$', '$25\\sqrt{3}$', '$15\\sqrt{5}$'], 0, '$\\sqrt{25 \\cdot 3} = 5\\sqrt{3}$.', 'Pull out $25$.', 'Swapping coefficients.', 'mm_u2_l3'),
          fibQuiz('mm_u2_e8', 'Radicals & Addition', 'Evaluate $\\sqrt{20 + 5}$.', ['5'], '$\\sqrt{25} = 5$.', 'Add inside radical first.', 'Splitting across $+$.', 'mm_u2_l3'),
        ],
      },
    },

    // UNIT 3: Algebra I
    {
      id: 'mm_u3_alg1',
      order: 3,
      title: 'Algebra I: Linear Equations, Inequalities & Lines',
      summary: 'Master solving equations, flipping inequality signs, slope-intercept graphing, and systems of two lines.',
      prerequisiteSummary: 'Requires Unit 2 (like terms, distribution, evaluation).',
      lessons: [
        {
          id: 'mm_u3_l1',
          order: 1,
          title: 'Linear Equations & Inequalities',
          singleConceptFocus: 'Isolating a variable and reversing the inequality sign when multiplying/dividing by a negative.',
          estimatedMinutes: 12,
          visuals: [
            {
              kind: 'coordinate_graph',
              title: 'Visualizing $y = 2x - 3$ Crossing Zero at $x = 1.5$',
              xMin: -2, xMax: 5, yMin: -6, yMax: 6,
              series: [{ label: '$y = 2x - 3$', points: sampleCurve((x) => 2 * x - 3, -2, 5, 10) }],
              keyPoints: [{ x: 0, y: -3, label: 'y-int (0, −3)' }, { x: 1.5, y: 0, label: 'root (1.5, 0)' }],
              caption: 'Solving $2x - 3 = 0$ finds where the line crosses the $x$-axis; solving $2x - 3 > 0$ finds where it sits **above** the $x$-axis ($x > 1.5$).',
            },
          ],
          stage1Intro: {
            hookQuestion: 'Why does $-2x < 6$ become $x > -3$ (flipped!) when we divide by $-2$?',
            plainExplanation:
              'Keep an equation balanced by doing the **exact same inverse operation** to both sides. Inequalities obey the same rule **with one twist**: multiplying or dividing by a **negative** mirrors the number line, reversing order (just like $2 < 5$ flips to $-2 > -5$).',
            whyItExists: 'Linear models represent budgets, speeds, thresholds, and constraints across every college discipline.',
            realWorldAnalogy: 'A balance scale stays level when both pans lose equal weight; flipping positive to negative turns a thermometer upside down.',
            prerequisiteConnection: 'Unit 2 distributive property and combining like terms.',
            definitions: [
              { term: 'Inverse Operation', symbol: '+ \\leftrightarrow -,\\ \\times \\leftrightarrow \\div', meaning: 'Action that undoes another operation.' },
              { term: 'Inequality Flip Rule', symbol: 'a < b \\implies -a > -b', meaning: 'Multiplying/dividing by a negative reverses $<$ and $>$.' },
            ],
          },
          stage2Examples: [
            {
              id: 'mm_u3_l1_ex1', difficulty: 'Easy', title: 'Solving Multi-Step Linear Equation',
              problem: 'Solve $3(x - 2) = 15$.',
              steps: [
                { stepNumber: 1, expression: 'x - 2 = 5', whyNecessary: 'Divide both sides by $3$ to peel off the outer factor.' },
                { stepNumber: 2, expression: 'x = 7', whyNecessary: 'Add $2$ to both sides to isolate $x$.' },
              ],
              finalAnswer: '$x = 7$', keyTakeaway: 'Check by plugging back in: $3(7-2) = 15$.',
              alternativeMethod: 'Distribute first: $3x - 6 = 15 \\Rightarrow 3x = 21 \\Rightarrow x = 7$.',
            },
            {
              id: 'mm_u3_l1_ex2', difficulty: 'Intermediate', title: 'Flipping the Inequality',
              problem: 'Solve $5 - 3x \\le 17$.',
              steps: [
                { stepNumber: 1, expression: '-3x \\le 12', whyNecessary: 'Subtract $5$ (subtraction NEVER flips the sign).' },
                { stepNumber: 2, expression: 'x \\ge -4', whyNecessary: 'Dividing by $-3$ mirrors the number line, so $\\le$ flips to $\\ge$.' },
              ],
              finalAnswer: '$x \\ge -4$', keyTakeaway: 'Test $x = 0$: $5 - 0 = 5 \\le 17$ (true!).',
            },
          ],
          stage3Practice: [
            fibPractice('mm_u3_l1_p1', 'Linear Equations', 'Solve $4x - 7 = 21$. Enter $x$.', ['7'], ['Add $7$ to both sides.', 'Divide $28$ by $4$.'], 'Yes: $4(7) - 7 = 21$.', 'Add $7$ to get $4x = 28$, then divide by $4$.', 'Subtracting $7$ instead of adding.'),
            mcqPractice('mm_u3_l1_p2', 'Inequality Flip', 'Solve $-2x + 3 > 11$.', ['$x > -4$', '$x < -4$', '$x < 4$', '$x > 7$'], 1, ['Subtract $3$: $-2x > 8$.', 'Divide by $-2$ and FLIP $>$.'], 'Correct: $x < -4$.', 'Dividing by $-2$ flips $>$ to $<$.', 'Forgetting to reverse the inequality.'),
            fibPractice('mm_u3_l1_p3', 'Variables Both Sides', 'Solve $5x + 2 = 2x + 14$. Enter $x$.', ['4'], ['Subtract $2x$ from both sides.', 'Subtract $2$ and divide by $3$.'], 'Exact: $x = 4$.', '$3x = 12 \\Rightarrow x = 4$.', 'Adding $2x$ instead of subtracting.'),
            tfPractice('mm_u3_l1_p4', 'Inequality Flip', 'Subtracting $10$ from both sides flips an inequality sign.', false, ['Only multiplying/dividing by a negative flips the sign.'], 'Correct — shifting left preserves order.', 'Only negative multiplication/division mirrors order.', 'Over-applying the flip rule.'),
          ],
          stage4MasteryCheck: [
            fibQuiz('mm_u3_l1_q1', 'Linear Equations', 'Solve $2(x + 5) = 24$. Enter $x$.', ['7'], '$x + 5 = 12 \\Rightarrow x = 7$.', 'Divide by $2$ then subtract $5$.', 'Subtracting $5$ before dividing.'),
            mcqQuiz('mm_u3_l1_q2', 'Inequality Flip', 'Solve $9 - 4x < 1$.', ['$x < 2$', '$x > 2$', '$x < -2$', '$x > -2$'], 1, '$-4x < -8 \\Rightarrow x > 2$.', 'Divide by $-4$ and flip $<$ to $>$.', 'Forgetting the flip.'),
            fibQuiz('mm_u3_l1_q3', 'Variables Both Sides', 'Solve $6x - 5 = 3x + 10$. Enter $x$.', ['5'], '$3x = 15 \\Rightarrow x = 5$.', 'Move $3x$ left and $-5$ right.', 'Sign error moving $-5$.'),
            tfQuiz('mm_u3_l1_q4', 'Linear Equations', '$x = -3$ is a solution to $-2x \\ge 6$.', true, '$-2(-3) = 6 \\ge 6$, true.', 'Substituting gives $6 \\ge 6$, which holds.', 'Treating $\\ge$ as strict $>$.'),
          ],
        },
        {
          id: 'mm_u3_l2',
          order: 2,
          title: 'Slope, Intercepts & Graphing Lines',
          singleConceptFocus: 'Interpreting slope $m$ as constant rate of change and graphing $y = mx + b$.',
          estimatedMinutes: 12,
          visuals: [
            {
              kind: 'coordinate_graph',
              title: 'Comparing Two Slopes: $y = 2x + 1$ vs. $y = -x + 4$',
              xMin: -2, xMax: 6, yMin: -3, yMax: 8,
              series: [
                { label: '$y = 2x + 1$ (rise 2, run 1)', points: sampleCurve((x) => 2 * x + 1, -2, 4, 10) },
                { label: '$y = -x + 4$ (down 1, run 1)', points: sampleCurve((x) => -x + 4, -2, 6, 10), dashed: true },
              ],
              keyPoints: [{ x: 1, y: 3, label: 'Meet at (1, 3)' }, { x: 0, y: 1, label: '(0,1)' }, { x: 0, y: 4, label: '(0,4)' }],
              caption: 'Where the two lines intersect at $(1, 3)$ is the exact solution to the system $y = 2x+1$ and $y = -x+4$.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'If a taxi charges $\\$4$ to start plus $\\$2$ per kilometer, how does the graph look?',
            plainExplanation:
              'Every straight line has equation **$y = mx + b$**: $b$ is the **starting value** ($y$-intercept where $x = 0$), and $m = \\frac{y_2 - y_1}{x_2 - x_1}$ is the **slope** (vertical rise divided by horizontal run). Positive slope rises right; negative slope falls right; parallel lines share the **exact same slope**.',
            whyItExists: 'Slope is the direct ancestor of the **derivative** in calculus.',
            realWorldAnalogy: 'A staircase has fixed step height (rise) over step depth (run).',
            prerequisiteConnection: 'Solving linear equations.',
            definitions: [
              { term: 'Slope', symbol: 'm = \\frac{y_2-y_1}{x_2-x_1}', meaning: 'Constant rate of change per $+1$ unit in $x$.' },
              { term: 'Perpendicular Slopes', symbol: 'm_1 \\cdot m_2 = -1', meaning: 'Negative reciprocals (e.g., $2$ and $-1/2$).' },
            ],
          },
          stage2Examples: [
            {
              id: 'mm_u3_l2_ex1', difficulty: 'Easy', title: 'Slope Between Two Points',
              problem: 'Find the slope through $(1, 3)$ and $(5, 11)$.',
              steps: [
                { stepNumber: 1, expression: 'm = \\frac{11 - 3}{5 - 1}', whyNecessary: 'Put vertical change ($y$) on top and horizontal change ($x$) on bottom.' },
                { stepNumber: 2, expression: 'm = \\frac{8}{4} = 2', whyNecessary: 'Each $+1$ in $x$ increases $y$ by $+2$.' },
              ],
              finalAnswer: '$m = 2$', keyTakeaway: 'Keep point order consistent in numerator and denominator.',
            },
            {
              id: 'mm_u3_l2_ex2', difficulty: 'Intermediate', title: 'Equation of a Perpendicular Line',
              problem: 'Write the line perpendicular to $y = \\frac{1}{2}x + 5$ passing through $(0, -2)$.',
              steps: [
                { stepNumber: 1, expression: 'm_{\\perp} = -2', whyNecessary: 'Negative reciprocal of $1/2$ is $-2/1 = -2$.' },
                { stepNumber: 2, expression: 'y = -2x - 2', whyNecessary: 'Substitute slope $-2$ and $y$-intercept $b = -2$.' },
              ],
              finalAnswer: '$y = -2x - 2$', keyTakeaway: 'Perpendicular lines have opposite signs AND flipped fractions.',
            },
          ],
          stage3Practice: [
            fibPractice('mm_u3_l2_p1', 'Slope', 'Slope of the line through $(2, 1)$ and $(6, 13)$?', ['3'], ['$m = (13 - 1)/(6 - 2)$.', '$12 / 4 = ?$'], 'Exact: $m = 3$.', 'Divide vertical change ($12$) by horizontal change ($4$).', 'Flipping to $\\Delta x / \\Delta y$.'),
            mcqPractice('mm_u3_l2_p2', 'Slope-Intercept', 'In $y = -3x + 7$, what is the $y$-intercept?', ['$(0, -3)$', '$(0, 7)$', '$(7, 0)$', '$(3, 7)$'], 1, ['Set $x = 0$.', '$y = 7$.'], 'Correct: $(0, 7)$.', 'The $y$-intercept occurs when $x = 0$, giving $b = 7$.', 'Confusing slope with intercept.'),
            mcqPractice('mm_u3_l2_p3', 'Perpendicular', 'What slope is perpendicular to $m = -\\frac{3}{4}$?', ['$\\frac{3}{4}$', '$-\\frac{4}{3}$', '$\\frac{4}{3}$', '$-\\frac{3}{4}$'], 2, ['Flip the fraction AND change the sign.'], 'Yes: $\\frac{4}{3}$.', 'Product must equal $-1$: $(-3/4)(4/3) = -1$.', 'Forgetting either the flip or the sign change.'),
            tfPractice('mm_u3_l2_p4', 'Parallel Lines', 'Lines $y = 4x - 1$ and $y = 4x + 9$ are parallel.', true, ['Compare their slopes ($m_1$ and $m_2$).'], 'Correct — both have slope $4$ and distinct intercepts.', 'Equal slopes with different $y$-intercepts never intersect.', 'Assuming different intercepts change steepness.'),
          ],
          stage4MasteryCheck: [
            fibQuiz('mm_u3_l2_q1', 'Slope', 'Slope through $(-1, 4)$ and $(3, -4)$?', ['-2'], '$(-4 - 4)/(3 - (-1)) = -8/4 = -2$.', 'Watch double negative in denominator: $3 - (-1) = 4$.', 'Computing $3 - 1 = 2$.'),
            mcqQuiz('mm_u3_l2_q2', 'Slope-Intercept', 'A line has slope $2$ and passes through $(1, 5)$. What is its $y$-intercept $b$?', ['$3$', '$5$', '$7$', '$1$'], 0, '$5 = 2(1) + b \\Rightarrow b = 3$.', 'Plug $(1,5)$ into $y = 2x + b$.', 'Using $y = 5$ directly as $b$.'),
            mcqQuiz('mm_u3_l2_q3', 'Perpendicular', 'Which line is perpendicular to $y = 5x + 2$?', ['$y = -5x + 2$', '$y = \\frac{1}{5}x - 3$', '$y = -\\frac{1}{5}x + 1$', '$y = 5x - 2$'], 2, 'Negative reciprocal of $5$ is $-1/5$.', 'Flip AND negate slope.', 'Only negating without flipping.'),
            tfQuiz('mm_u3_l2_q4', 'Slope', 'A horizontal line $y = 7$ has slope $0$.', true, '$\\Delta y = 0$, so $m = 0 / \\Delta x = 0$.', 'Zero vertical rise means slope $0$.', 'Confusing horizontal ($0$) with vertical (undefined).'),
          ],
        },
      ],
      unitExam: {
        id: 'mm_u3_exam',
        title: 'Unit 3 Test: Algebra I',
        passingScoreRatio: 0.75,
        questions: [
          fibQuiz('mm_u3_e1', 'Linear Equations', 'Solve $3x - 4 = 14$. Enter $x$.', ['6'], '$3x = 18 \\Rightarrow x = 6$.', 'Add $4$, divide by $3$.', 'Sign slip.', 'mm_u3_l1'),
          mcqQuiz('mm_u3_e2', 'Inequality Flip', 'Solve $-5x \\le 20$.', ['$x \\le -4$', '$x \\ge -4$', '$x \\ge 4$', '$x \\le 4$'], 1, 'Divide by $-5$ and flip to $\\ge$.', 'Negative division reverses inequality.', 'No flip.', 'mm_u3_l1'),
          fibQuiz('mm_u3_e3', 'Variables Both Sides', 'Solve $7x + 1 = 4x + 13$. Enter $x$.', ['4'], '$3x = 12 \\Rightarrow x = 4$.', 'Collect $x$ terms left.', 'Arithmetic slip.', 'mm_u3_l1'),
          tfQuiz('mm_u3_e4', 'Inequality Flip', 'Multiplying both sides by $-1$ keeps $<$ unchanged.', false, 'Multiplying by $-1$ reverses $<$ to $>$.', 'Number line mirrors.', 'Forgetting flip rule.', 'mm_u3_l1'),
          fibQuiz('mm_u3_e5', 'Slope', 'Slope through $(0, 2)$ and $(4, 14)$?', ['3'], '$12/4 = 3$.', '$\\Delta y / \\Delta x$.', 'Inverting ratio.', 'mm_u3_l2'),
          mcqQuiz('mm_u3_e6', 'Slope-Intercept', 'What is $b$ for slope $-1$ through $(2, 5)$?', ['$3$', '$7$', '$-7$', '$2$'], 1, '$5 = -2 + b \\Rightarrow b = 7$.', 'Substitute point into $y = -x + b$.', 'Subtracting $2$.', 'mm_u3_l2'),
          mcqQuiz('mm_u3_e7', 'Perpendicular', 'Slope perpendicular to $2/3$?', ['$3/2$', '$-2/3$', '$-3/2$', '$2/3$'], 2, 'Negative reciprocal is $-3/2$.', 'Flip and negate.', 'Missing sign.', 'mm_u3_l2'),
          tfQuiz('mm_u3_e8', 'Parallel Lines', 'Parallel lines always intersect once.', false, 'Parallel lines share the same slope and never meet (unless identical).', 'Distinct parallel lines have 0 intersections.', 'Confusing with perpendicular.', 'mm_u3_l2'),
        ],
      },
    },

    // UNIT 4: Algebra II
    {
      id: 'mm_u4_alg2',
      order: 4,
      title: 'Algebra II: Quadratics, Polynomials & Logarithms',
      summary: 'Master factoring, the parabola vertex & discriminant, exponents, and inverse logarithm rules.',
      prerequisiteSummary: 'Requires Unit 3 (linear functions & equations).',
      lessons: [
        {
          id: 'mm_u4_l1',
          order: 1,
          title: 'Quadratics, Parabolas & The Discriminant',
          singleConceptFocus: 'Connecting roots, vertex form, and $b^2 - 4ac$ directly to the graph of a parabola.',
          estimatedMinutes: 14,
          visuals: [
            {
              kind: 'coordinate_graph',
              title: 'Parabola $y = x^2 - 2x - 3$ (Vertex, Roots & Axis of Symmetry)',
              xMin: -3, xMax: 5, yMin: -5, yMax: 6,
              series: [{ label: '$y = x^2 - 2x - 3$', points: sampleCurve((x) => x * x - 2 * x - 3, -3, 5, 48) }],
              keyPoints: [
                { x: -1, y: 0, label: 'root (−1,0)' },
                { x: 3, y: 0, label: 'root (3,0)' },
                { x: 1, y: -4, label: 'vertex (1,−4)', color: 'var(--accent-sage)' },
              ],
              caption: 'Notice the vertex $x = 1$ sits **exactly halfway** between the two roots $x = -1$ and $x = 3$!',
            },
          ],
          stage1Intro: {
            hookQuestion: 'How can you tell in 5 seconds if a parabola touches the $x$-axis twice, once, or never?',
            plainExplanation:
              'A quadratic $ax^2 + bx + c$ bends into a **parabola**. Its roots sit at $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$. The piece under the square root — the **discriminant** $\\Delta = b^2 - 4ac$ — reveals everything: $\\Delta > 0$ gives **2 real roots**, $\\Delta = 0$ gives **1 repeated root** (vertex touches axis), and $\\Delta < 0$ gives **0 real roots**.',
            whyItExists: 'Projectile arcs, optimization, area maximization, and economics profit curves are all quadratics.',
            realWorldAnalogy: 'Throwing a basketball upward forms a parabola whose vertex is the highest point.',
            prerequisiteConnection: 'Factoring & square roots from Units 2–3.',
            definitions: [
              { term: 'Discriminant', symbol: '\\Delta = b^2 - 4ac', meaning: 'Predicts the count of real solutions without solving fully.' },
              { term: 'Vertex Form', symbol: 'a(x-h)^2 + k', meaning: 'Reads the turning point $(h, k)$ directly off the formula.' },
            ],
          },
          stage2Examples: [
            {
              id: 'mm_u4_l1_ex1', difficulty: 'Easy', title: 'Factoring to Find Roots',
              problem: 'Solve $x^2 - 2x - 3 = 0$.',
              steps: [
                { stepNumber: 1, expression: '(x - 3)(x + 1) = 0', whyNecessary: 'Find two numbers multiplying to $-3$ and adding to $-2$ ($-3$ and $+1$).' },
                { stepNumber: 2, expression: 'x = 3 \\quad \\text{or} \\quad x = -1', whyNecessary: 'By Zero Product Property, if $AB=0$ then $A=0$ or $B=0$.' },
              ],
              finalAnswer: '$x = -1,\\ 3$', keyTakeaway: 'Roots sit symmetrically around vertex $x = -b/(2a) = 1$.',
            },
            {
              id: 'mm_u4_l1_ex2', difficulty: 'Exam-Level', title: 'Discriminant Parameter Problem',
              problem: 'Find $k$ so that $x^2 - 6x + k = 0$ has exactly ONE real solution.',
              steps: [
                { stepNumber: 1, expression: '\\Delta = (-6)^2 - 4(1)(k) = 0', whyNecessary: 'Exactly one real root requires $\\Delta = 0$.' },
                { stepNumber: 2, expression: '36 - 4k = 0 \\implies k = 9', whyNecessary: 'Isolate $k$. Check: $(x-3)^2 = 0$.' },
              ],
              finalAnswer: '$k = 9$', keyTakeaway: 'Setting $\\Delta = 0$ detects perfect-square quadratics instantly.',
            },
          ],
          stage3Practice: [
            fibPractice('mm_u4_l1_p1', 'Discriminant', 'Compute $b^2 - 4ac$ for $2x^2 + 3x + 5 = 0$.', ['-31'], ['$a=2, b=3, c=5$.', '$9 - 40 = ?$'], 'Exact: $-31$ (no real solutions!).', '$3^2 - 4(2)(5) = 9 - 40 = -31$.', 'Sign error on $-4ac$.'),
            mcqPractice('mm_u4_l1_p2', 'Vertex Form', 'What is the vertex of $y = (x - 4)^2 + 7$?', ['$(-4, 7)$', '$(4, 7)$', '$(4, -7)$', '$(-4, -7)$'], 1, ['Compare to $a(x - h)^2 + k$.', '$x - 4 = 0 \\Rightarrow h = 4$.'], 'Correct: $(4, 7)$.', 'Inside parentheses flips sign ($h=4$); outside keeps sign ($k=7$).', 'Reading $h = -4$.'),
            fibPractice('mm_u4_l1_p3', 'Discriminant', 'For $x^2 + 8x + k = 0$ to have 1 real root, what is $k$?', ['16'], ['Set $8^2 - 4(1)k = 0$.'], 'Spot on: $(x+4)^2 = 0$.', '$64 - 4k = 0 \\Rightarrow k = 16$.', 'Taking half of $8$ without squaring.'),
            tfPractice('mm_u4_l1_p4', 'Parabola Symmetry', 'The vertex $x$-value equals the average of the two real roots.', true, ['Try $(-1 + 3)/2 = 1$ in our graph!'], 'Yes! Parabolas are mirror-symmetric across $x = -b/(2a)$.', 'Symmetry forces the vertex midway between roots.', 'Forgetting symmetry.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('mm_u4_l1_q1', 'Discriminant', 'How many real roots does $x^2 - 4x + 10 = 0$ have?', ['0', '1', '2', '3'], 0, '$\\Delta = 16 - 40 = -24 < 0 \\Rightarrow 0$ real roots.', 'Check the sign of $b^2 - 4ac$.', 'Solving without checking $\\Delta$.'),
            fibQuiz('mm_u4_l1_q2', 'Quadratic Roots', 'If $(x - 5)(x + 2) = 0$, enter the POSITIVE root.', ['5'], '$x = 5$ or $x = -2$.', 'Set $x - 5 = 0$.', 'Flipping sign to $-5$.'),
            mcqQuiz('mm_u4_l1_q3', 'Vertex Form', 'Vertex of $y = -(x + 3)^2 + 5$?', ['$(3, 5)$', '$(-3, 5)$', '$(-3, -5)$', '$(3, -5)$'], 1, '$h = -3$, $k = 5$ (opens downward).', 'Set $x + 3 = 0$ to find $h = -3$.', 'Sign flip error on $h$.'),
            fibQuiz('mm_u4_l1_q4', 'Discriminant', 'Find $k$ so $x^2 - 10x + k = 0$ has 1 real root.', ['25'], '$100 - 4k = 0 \\Rightarrow k = 25$.', 'Use $b^2 = 4ac$.', 'Answering $5$ instead of $25$.'),
          ],
        },
        {
          id: 'mm_u4_l2',
          order: 2,
          title: 'Exponential & Logarithmic Functions',
          singleConceptFocus: 'Understanding $\\log_b(y) = x$ as the exact inverse question of $b^x = y$.',
          estimatedMinutes: 12,
          visuals: [
            {
              kind: 'coordinate_graph',
              title: 'Mirror Inverses: $y = 2^x$ and $y = \\log_2(x)$ across $y = x$',
              xMin: -3, xMax: 8, yMin: -3, yMax: 8,
              series: [
                { label: '$y = 2^x$', points: sampleCurve((x) => Math.pow(2, x), -3, 3, 30) },
                { label: '$y = \\log_2(x)$', points: sampleCurve((x) => Math.log2(x), 0.12, 8, 36) },
                { label: '$y = x$ mirror', points: sampleCurve((x) => x, -3, 8, 4), dashed: true, color: 'var(--world-text-soft)' },
              ],
              keyPoints: [{ x: 0, y: 1, label: '(0,1)' }, { x: 1, y: 0, label: '(1,0)' }],
              caption: 'Every point $(a, b)$ on $y=2^x$ reflects to $(b, a)$ on $y=\\log_2(x)$ — proving logarithms undo exponentials.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'If $2^x = 16$, you know $x = 4$. What symbol asks for $x$ when $2^x = 10$?',
            plainExplanation:
              'A **logarithm is simply an exponent in disguise**. Writing $\\log_b(y) = x$ asks one question: **"What power must I raise $b$ to, in order to get $y$?"** Because logs are exponents, multiplying inside a log **adds** the logs: $\\log(AB) = \\log A + \\log B$, and powers hop out front: $\\log(A^k) = k\\log A$.',
            whyItExists: 'pH, decibels, Richter earthquakes, algorithm complexity $O(\\log n)$, and compound interest all run on logs.',
            realWorldAnalogy: 'A log tells you how many times you doubled a number to reach a target.',
            prerequisiteConnection: 'Integer exponent laws from Unit 2.',
            definitions: [
              { term: 'Logarithm', symbol: '\\log_b(y) = x \\iff b^x = y', meaning: 'The exponent on base $b$ producing $y$ (for $y > 0$).' },
              { term: 'Natural Log', symbol: '\\ln(x) = \\log_e(x)', meaning: 'Logarithm with Euler’s base $e \\approx 2.718$.' },
            ],
          },
          stage2Examples: [
            {
              id: 'mm_u4_l2_ex1', difficulty: 'Easy', title: 'Evaluating Logs Mentally',
              problem: 'Evaluate $\\log_3(81)$.',
              steps: [
                { stepNumber: 1, expression: '3^x = 81', whyNecessary: 'Translate the log into its exponential question.' },
                { stepNumber: 2, expression: '3^4 = 81 \\implies x = 4', whyNecessary: 'Count how many $3$s multiply to $81$.' },
              ],
              finalAnswer: '$4$', keyTakeaway: 'Read $\\log_3(81)$ as "3 to the what equals 81?"',
            },
            {
              id: 'mm_u4_l2_ex2', difficulty: 'Exam-Level', title: 'Solving an Exponential Equation',
              problem: 'Solve $\\log_2(x) + \\log_2(x - 2) = 3$.',
              steps: [
                { stepNumber: 1, expression: '\\log_2(x(x-2)) = 3', whyNecessary: 'Product rule combines added logs into one log.' },
                { stepNumber: 2, expression: 'x(x-2) = 2^3 = 8 \\implies x^2 - 2x - 8 = 0', whyNecessary: 'Exponentiate both sides with base $2$.' },
                { stepNumber: 3, expression: '(x-4)(x+2)=0 \\implies x = 4', whyNecessary: 'Reject $x = -2$ because $\\log_2(-2)$ is undefined in real numbers!' },
              ],
              finalAnswer: '$x = 4$', keyTakeaway: 'ALWAYS check domain ($\\text{inside log} > 0$) to reject extraneous roots.',
            },
          ],
          stage3Practice: [
            fibPractice('mm_u4_l2_p1', 'Logarithm Basics', 'Evaluate $\\log_2(32)$.', ['5'], ['$2^x = 32$.', '$2^4 = 16$, multiply by $2$ again.'], 'Exact: $5$.', '$2^5 = 32$.', 'Dividing $32/2 = 16$.'),
            mcqPractice('mm_u4_l2_p2', 'Log Properties', 'Which equals $\\log(x^3)$?', ['$3 + \\log(x)$', '$3\\log(x)$', '$(\\log x)^3$', '$\\frac{1}{3}\\log(x)$'], 1, ['Powers inside a log pull to the front as a multiplier.'], 'Correct: $3\\log(x)$.', 'By power law, $\\log(A^k) = k\\log(A)$.', 'Moving power to outside exponent.'),
            fibPractice('mm_u4_l2_p3', 'Logarithm Domain', 'Evaluate $\\log_5(1)$.', ['0'], ['$5^x = 1$.'], 'Yes! Any positive base to power $0$ equals $1$.', '$5^0 = 1 \\implies \\log_5(1) = 0$.', 'Answering $1$.'),
            tfPractice('mm_u4_l2_p4', 'Logarithm Properties', '$\\log(A + B) = \\log(A) + \\log(B)$.', false, ['Log of a PRODUCT becomes a SUM, not log of a sum!'], 'Correct — $\\log(AB) = \\log A + \\log B$.', 'Never distribute $\\log$ over addition.', 'Distributing $\\log$ linearly.'),
          ],
          stage4MasteryCheck: [
            fibQuiz('mm_u4_l2_q1', 'Logarithm Basics', 'Evaluate $\\log_4(64)$.', ['3'], '$4^3 = 64$.', 'Ask: $4$ to what power is $64$?', 'Dividing $64/4 = 16$.'),
            mcqQuiz('mm_u4_l2_q2', 'Log Properties', 'Simplify $\\log_2(12) - \\log_2(3)$.', ['$2$', '$3$', '$4$', '$9$'], 0, '$\\log_2(12/3) = \\log_2(4) = 2$.', 'Subtraction of logs divides arguments.', 'Subtracting $12-3=9$.'),
            tfQuiz('mm_u4_l2_q3', 'Logarithm Domain', '$\\ln(0)$ is defined and equals $0$.', false, '$e^x$ is always strictly positive, so $e^x = 0$ has no solution.', '$\\ln(1) = 0$; $\\ln(0)$ is undefined.', 'Confusing $\\ln(0)$ with $\\ln(1)$.'),
            fibQuiz('mm_u4_l2_q4', 'Exponential Equations', 'If $3^{x-1} = 27$, enter $x$.', ['4'], '$x - 1 = 3 \\Rightarrow x = 4$.', '$27 = 3^3$, so set exponents equal.', 'Answering $3$.'),
          ],
        },
      ],
      unitExam: {
        id: 'mm_u4_exam',
        title: 'Unit 4 Test: Algebra II',
        passingScoreRatio: 0.75,
        questions: [
          mcqQuiz('mm_u4_e1', 'Discriminant', 'How many real roots does $x^2 + 2x + 5 = 0$ have?', ['0', '1', '2', 'Infinite'], 0, '$4 - 20 = -16 < 0$.', 'Check discriminant.', 'Guessing 2.', 'mm_u4_l1'),
          fibQuiz('mm_u4_e2', 'Discriminant', 'Value of $k$ for 1 real root in $x^2 - 12x + k = 0$?', ['36'], '$144 - 4k = 0 \\Rightarrow k = 36$.', 'Set $\\Delta = 0$.', 'Entering $6$.', 'mm_u4_l1'),
          mcqQuiz('mm_u4_e3', 'Vertex Form', 'Vertex of $y = 2(x - 1)^2 - 9$?', ['$(-1,-9)$', '$(1,-9)$', '$(1,9)$', '$(2,-9)$'], 1, '$h=1, k=-9$.', 'Read directly from vertex form.', 'Flipping $h$ sign.', 'mm_u4_l1'),
          tfQuiz('mm_u4_e4', 'Parabola Symmetry', 'The graph of $y = -x^2 + 4$ opens downward.', true, 'Leading coefficient $a = -1 < 0$.', 'Negative $a$ flips parabola down.', 'Ignoring sign of $a$.', 'mm_u4_l1'),
          fibQuiz('mm_u4_e5', 'Logarithm Basics', 'Evaluate $\\log_2(64)$.', ['6'], '$2^6 = 64$.', 'Count doublings.', 'Dividing by 2.', 'mm_u4_l2'),
          mcqQuiz('mm_u4_e6', 'Log Properties', 'Simplify $\\log_5(50) - \\log_5(2)$.', ['$2$', '$5$', '$25$', '$1$'], 0, '$\\log_5(25) = 2$.', 'Divide $50/2$.', 'Subtracting arguments.', 'mm_u4_l2'),
          fibQuiz('mm_u4_e7', 'Exponential Equations', 'Solve $2^{x+2} = 32$. Enter $x$.', ['3'], '$x+2 = 5 \\Rightarrow x = 3$.', 'Rewrite $32 = 2^5$.', 'Answering 5.', 'mm_u4_l2'),
          tfQuiz('mm_u4_e8', 'Logarithm Domain', '$\\log(10x) = 1 + \\log(x)$ for $x > 0$.', true, '$\\log(10) + \\log(x) = 1 + \\log(x)$.', 'Apply product law.', 'Thinking $\\log(10) = 0$.', 'mm_u4_l2'),
        ],
      },
    },

    // UNIT 5: Geometry
    {
      id: 'mm_u5_geom',
      order: 5,
      title: 'Geometry: Triangles, Circles & Deductive Proofs',
      summary: 'Visualize right triangles, the Pythagorean theorem, polygon angle sums, and circle sector relationships.',
      prerequisiteSummary: 'Requires Algebra I & square roots.',
      lessons: [
        {
          id: 'mm_u5_l1',
          order: 1,
          title: 'Right Triangles & The Pythagorean Theorem',
          singleConceptFocus: 'Finding unknown sides of right triangles using $a^2 + b^2 = c^2$ and Pythagorean triples.',
          estimatedMinutes: 10,
          visuals: [
            {
              kind: 'geometry_triangle',
              title: 'Right Triangle 3–4–5 Relationship',
              sideA: 'a = 3', sideB: 'b = 4', hypotenuse: 'c = 5', angleLabel: 'θ', highlight: 'c',
              caption: 'The **hypotenuse** $c$ is always the longest side, sitting directly across from the $90^\\circ$ right angle.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'How can you measure the diagonal of a TV screen without a tape measure?',
            plainExplanation:
              'In ANY right triangle, the squares built on the two legs add up to the square built on the hypotenuse: **$a^2 + b^2 = c^2$**. Memorizing common integer triples (**3-4-5, 5-12-13, 8-15-17**) saves huge time on SAT and ACT exams.',
            whyItExists: 'Distance formulas, vector lengths, structural engineering, and trigonometry all rest on $a^2 + b^2 = c^2$.',
            realWorldAnalogy: 'Walking $3$ blocks east and $4$ blocks north puts you exactly $5$ blocks away in a straight line.',
            prerequisiteConnection: 'Square roots from Unit 2.',
            definitions: [{ term: 'Hypotenuse', symbol: 'c', meaning: 'Longest side opposite the $90^\\circ$ angle.' }],
          },
          stage2Examples: [
            {
              id: 'mm_u5_l1_ex1', difficulty: 'Easy', title: 'Finding the Hypotenuse',
              problem: 'Legs are $6$ and $8$. Find hypotenuse $c$.',
              steps: [
                { stepNumber: 1, expression: '6^2 + 8^2 = c^2 \\implies 36 + 64 = 100', whyNecessary: 'Plug both legs into $a^2 + b^2 = c^2$.' },
                { stepNumber: 2, expression: 'c = \\sqrt{100} = 10', whyNecessary: 'Take the positive root for length.' },
              ],
              finalAnswer: '$10$', keyTakeaway: 'Notice $6$-$8$-$10$ is just $2 \\times (3$-$4$-$5)$.',
            },
            {
              id: 'mm_u5_l1_ex2', difficulty: 'Intermediate', title: 'Finding a Missing Leg',
              problem: 'Hypotenuse is $13$ and one leg is $5$. Find the other leg.',
              steps: [
                { stepNumber: 1, expression: '5^2 + b^2 = 13^2 \\implies 25 + b^2 = 169', whyNecessary: '$13$ goes in the $c$ slot (opposite $90^\\circ$).' },
                { stepNumber: 2, expression: 'b^2 = 144 \\implies b = 12', whyNecessary: 'Subtract $25$ BEFORE taking the square root.' },
              ],
              finalAnswer: '$12$', keyTakeaway: 'Never put the hypotenuse into $a$ or $b$!',
            },
          ],
          stage3Practice: [
            fibPractice('mm_u5_l1_p1', 'Pythagorean Theorem', 'Right triangle legs are $9$ and $12$. Hypotenuse?', ['15'], ['Scale the 3-4-5 triple by $3$.'], 'Exact: $15$ ($9^2+12^2=225$).', 'Compute $\\sqrt{81 + 144} = \\sqrt{225} = 15$.', 'Adding $9+12=21$.'),
            fibPractice('mm_u5_l1_p2', 'Missing Leg', 'Hypotenuse is $10$ and one leg is $6$. Other leg?', ['8'], ['$6^2 + b^2 = 10^2$.'], 'Correct: $8$!', 'Subtract $100 - 36 = 64$, then $\\sqrt{64} = 8$.', 'Computing $\\sqrt{100+36}$.'),
            tfPractice('mm_u5_l1_p3', 'Right Triangles', 'A triangle with sides $5, 6, 8$ is a right triangle.', false, ['Check if $5^2 + 6^2 = 8^2$.'], 'Good eye: $25+36=61 \\neq 64$.', 'It is obtuse since $c^2 > a^2 + b^2$.', 'Assuming any ascending triple is right.'),
            mcqPractice('mm_u5_l1_p4', 'Distance Formula', 'Distance between $(1, 2)$ and $(4, 6)$?', ['$3$', '$4$', '$5$', '$7$'], 2, ['$\\Delta x = 3$, $\\Delta y = 4$.'], 'Yes: $5$!', 'Form the right triangle with legs $3$ and $4$.', 'Adding $\\Delta x + \\Delta y$.'),
          ],
          stage4MasteryCheck: [
            fibQuiz('mm_u5_l1_q1', 'Pythagorean Theorem', 'Legs are $8$ and $15$. Hypotenuse?', ['17'], '$64 + 225 = 289 = 17^2$.', 'Classic 8-15-17 triple.', 'Arithmetic error.'),
            fibQuiz('mm_u5_l1_q2', 'Missing Leg', 'Hypotenuse $25$, leg $7$. Other leg?', ['24'], '$625 - 49 = 576 = 24^2$.', 'Subtract $7^2$ from $25^2$.', 'Adding instead of subtracting.'),
            mcqQuiz('mm_u5_l1_q3', 'Angles', 'Two angles in a triangle are $42^\\circ$ and $68^\\circ$. Third angle?', ['$60^\\circ$', '$70^\\circ$', '$80^\\circ$', '$110^\\circ$'], 1, '$180 - 110 = 70^\\circ$.', 'Triangle interior angles always sum to $180^\\circ$.', 'Subtracting from $360^\\circ$.'),
            tfQuiz('mm_u5_l1_q4', 'Distance Formula', 'The distance between $(0,0)$ and $(1,1)$ is $2$.', false, 'Equals $\\sqrt{1^2 + 1^2} = \\sqrt{2} \\approx 1.41$.', 'Use Pythagorean theorem.', 'Adding coordinates.'),
          ],
        },
      ],
      unitExam: {
        id: 'mm_u5_exam',
        title: 'Unit 5 Test: Geometry',
        passingScoreRatio: 0.75,
        questions: [
          fibQuiz('mm_u5_e1', 'Pythagorean', 'Legs $3$ and $4$. Hypotenuse?', ['5'], '$9+16=25$.', '3-4-5 triple.', 'None.', 'mm_u5_l1'),
          fibQuiz('mm_u5_e2', 'Pythagorean', 'Hypotenuse $13$, leg $12$. Other leg?', ['5'], '$169-144=25$.', '5-12-13 triple.', 'Adding.', 'mm_u5_l1'),
          mcqQuiz('mm_u5_e3', 'Angles', 'Sum of interior angles of a quadrilateral?', ['$180^\\circ$', '$270^\\circ$', '$360^\\circ$', '$540^\\circ$'], 2, '$(4-2)\\cdot 180^\\circ = 360^\\circ$.', 'Splits into 2 triangles.', 'Using $180^\\circ$.', 'mm_u5_l1'),
          mcqQuiz('mm_u5_e4', 'Circles', 'Circumference of a circle with radius $5$?', ['$5\\pi$', '$10\\pi$', '$25\\pi$', '$50\\pi$'], 1, '$C = 2\\pi r = 10\\pi$.', 'Circumference is $2\\pi r$, area is $\\pi r^2$.', 'Confusing area and circumference.', 'mm_u5_l1'),
          fibQuiz('mm_u5_e5', 'Distance', 'Distance from $(0,0)$ to $(6,8)$?', ['10'], '$\\sqrt{36+64} = 10$.', 'Scaled 3-4-5.', 'Adding $6+8$.', 'mm_u5_l1'),
          tfQuiz('mm_u5_e6', 'Right Triangles', 'A $6, 8, 10$ triangle is right.', true, '$36+64=100$.', 'Double 3-4-5.', 'None.', 'mm_u5_l1'),
          mcqQuiz('mm_u5_e7', 'Circles', 'Area of a circle with diameter $12$?', ['$144\\pi$', '$36\\pi$', '$12\\pi$', '$24\\pi$'], 1, 'Radius is $6$, so $A = \\pi(6^2) = 36\\pi$.', 'Halve diameter first.', 'Using diameter as radius.', 'mm_u5_l1'),
          fibQuiz('mm_u5_e8', 'Angles', 'Each angle of an equilateral triangle in degrees?', ['60'], '$180/3 = 60^\\circ$.', 'All 3 angles equal.', 'None.', 'mm_u5_l1'),
        ],
      },
    },

    // UNIT 6: Trigonometry
    {
      id: 'mm_u6_trig',
      order: 6,
      title: 'Trigonometry: Unit Circle & Identities',
      summary: 'See $\\sin(\\theta)$ and $\\cos(\\theta)$ as $(x, y)$ coordinates on the unit circle and derive core identities.',
      prerequisiteSummary: 'Requires Unit 5 (right triangles & Pythagorean theorem).',
      lessons: [
        {
          id: 'mm_u6_l1',
          order: 1,
          title: 'SOH-CAH-TOA & The Unit Circle',
          singleConceptFocus: 'Reading $\\sin(\\theta)$, $\\cos(\\theta)$, and $\\tan(\\theta)$ from right triangles and the unit circle.',
          estimatedMinutes: 12,
          visuals: [
            {
              kind: 'unit_circle',
              title: 'Unit Circle at $\\theta = 60^\\circ$ ($\\pi/3$ rad)',
              angleDeg: 60, label: '(1/2, √3/2)', cosLabel: '1/2', sinLabel: '√3/2',
              caption: 'On a circle of radius $1$, the horizontal leg is $\\cos\\theta$ and the vertical leg is $\\sin\\theta$ — which is why $\\cos^2\\theta + \\sin^2\\theta = 1$!',
            },
          ],
          stage1Intro: {
            hookQuestion: 'How does the Pythagorean theorem become $\\sin^2\\theta + \\cos^2\\theta = 1$?',
            plainExplanation:
              'In a right triangle, **SOH-CAH-TOA** defines ratios: $\\sin\\theta = \\frac{\\text{opp}}{\\text{hyp}}$, $\\cos\\theta = \\frac{\\text{adj}}{\\text{hyp}}$, $\\tan\\theta = \\frac{\\text{opp}}{\\text{adj}}$. Shrink the hypotenuse to $1$ on the **unit circle**, and suddenly every point is $(\\cos\\theta,\\ \\sin\\theta)$ — valid for ALL angles, even past $90^\\circ$!',
            whyItExists: 'Waves, alternating current, graphics rotations, sound, and calculus oscillations all rely on trig.',
            realWorldAnalogy: 'A Ferris wheel seat’s height above the hub is $\\sin\\theta$; its horizontal offset is $\\cos\\theta$.',
            prerequisiteConnection: 'Pythagorean theorem from Unit 5.',
            definitions: [
              { term: 'Pythagorean Identity', symbol: '\\sin^2\\theta + \\cos^2\\theta = 1', meaning: 'Always true for every angle $\\theta$.' },
              { term: 'Radians', symbol: '\\pi\\text{ rad} = 180^\\circ', meaning: 'Angle measured by arc length on the unit circle.' },
            ],
          },
          stage2Examples: [
            {
              id: 'mm_u6_l1_ex1', difficulty: 'Easy', title: 'Finding $\\cos\\theta$ from $\\sin\\theta$',
              problem: 'If $\\theta$ is acute and $\\sin\\theta = \\frac{5}{13}$, find $\\cos\\theta$.',
              steps: [
                { stepNumber: 1, expression: 'a^2 + 5^2 = 13^2 \\implies a = 12', whyNecessary: 'Draw a right triangle with opposite $=5$, hypotenuse $=13$.' },
                { stepNumber: 2, expression: '\\cos\\theta = \\frac{\\text{adj}}{\\text{hyp}} = \\frac{12}{13}', whyNecessary: 'Read adjacent over hypotenuse.' },
              ],
              finalAnswer: '$\\frac{12}{13}$', keyTakeaway: 'Alternative: $\\cos\\theta = \\sqrt{1 - (5/13)^2} = \\sqrt{144/169} = 12/13$.',
            },
          ],
          stage3Practice: [
            mcqPractice('mm_u6_l1_p1', 'SOH-CAH-TOA', 'If $\\sin\\theta = 3/5$ and $\\theta$ is acute, what is $\\tan\\theta$?', ['$4/5$', '$3/4$', '$4/3$', '$5/3$'], 1, ['Find adjacent $= 4$ (3-4-5).', '$\\tan = \\text{opp}/\\text{adj}$.'], 'Correct: $3/4$.', 'Opposite $= 3$, adjacent $= 4$, so $\\tan = 3/4$.', 'Using hypotenuse in tangent.'),
            fibPractice('mm_u6_l1_p2', 'Radians', 'Convert $90^\\circ$ to radians as a fraction of $\\pi$ (e.g. type `pi/2`).', ['pi/2', 'π/2'], ['$\\pi = 180^\\circ$.', 'Divide by $2$.'], 'Exact: $\\pi/2$.', '$90/180 \\cdot \\pi = \\pi/2$.', 'Confusing $\\pi$ with $360^\\circ$.'),
            tfPractice('mm_u6_l1_p3', 'Identities', '$\\sin^2(37^\\circ) + \\cos^2(37^\\circ) = 1$.', true, ['Pythagorean identity holds for EVERY angle!'], 'Yes — always $1$ regardless of angle.', 'By the unit circle, $x^2 + y^2 = 1$ always.', 'Thinking it only holds for $30^\\circ/45^\\circ/60^\\circ$.'),
            mcqPractice('mm_u6_l1_p4', 'Unit Circle', 'What is $\\cos(180^\\circ)$?', ['$1$', '$0$', '$-1$', '$1/2$'], 2, ['At $180^\\circ$, point is $(-1, 0)$ on unit circle.'], 'Correct: $-1$.', 'The $x$-coordinate at $180^\\circ$ is $-1$.', 'Confusing $\\cos$ with $\\sin$.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('mm_u6_l1_q1', 'SOH-CAH-TOA', 'If acute $\\cos\\theta = 8/17$, find $\\sin\\theta$.', ['$9/17$', '$15/17$', '$8/15$', '$17/15$'], 1, '8-15-17 triple gives $\\sin\\theta = 15/17$.', 'Use $\\sqrt{17^2 - 8^2} = 15$.', 'Subtracting $17-8$.'),
            mcqQuiz('mm_u6_l1_q2', 'Unit Circle', 'Value of $\\sin(\\pi/2)$?', ['$0$', '$1$', '$-1$', '$\\sqrt{2}/2$'], 1, 'Top of unit circle $(0, 1)$ has $y = 1$.', 'Recall $\\pi/2 = 90^\\circ$.', 'Reading $x$ instead of $y$.'),
            tfQuiz('mm_u6_l1_q3', 'Cofunctions', 'For acute $\\theta$, $\\sin(\\theta) = \\cos(90^\\circ - \\theta)$.', true, 'Complementary angles swap opposite and adjacent legs.', 'Core SAT/ACT cofunction identity.', 'None.'),
            fibQuiz('mm_u6_l1_q4', 'Radians', 'Convert $\\pi/3$ radians to degrees.', ['60'], '$180^\\circ / 3 = 60^\\circ$.', 'Replace $\\pi$ with $180^\\circ$.', 'Using $360^\\circ$.'),
          ],
        },
      ],
      unitExam: {
        id: 'mm_u6_exam',
        title: 'Unit 6 Test: Trigonometry',
        passingScoreRatio: 0.75,
        questions: [
          mcqQuiz('mm_u6_e1', 'SOH-CAH-TOA', '$\\sin\\theta = 4/5$ (acute). $\\cos\\theta$?', ['$3/5$', '$4/3$', '$3/4$', '$1/5$'], 0, '3-4-5 triangle.', 'Adjacent is $3$.', 'Subtracting $5-4$.', 'mm_u6_l1'),
          mcqQuiz('mm_u6_e2', 'Identities', 'Simplify $1 - \\sin^2\\theta$.', ['$\\tan^2\\theta$', '$\\cos^2\\theta$', '$\\cos\\theta$', '$0$'], 1, 'Rearrange $\\sin^2 + \\cos^2 = 1$.', 'Pythagorean identity.', 'Dropping square.', 'mm_u6_l1'),
          fibQuiz('mm_u6_e3', 'Radians', 'Convert $\\pi/6$ radians to degrees.', ['30'], '$180/6 = 30^\\circ$.', 'Replace $\\pi = 180^\\circ$.', 'Using $360$.', 'mm_u6_l1'),
          mcqQuiz('mm_u6_e4', 'Unit Circle', 'Value of $\\cos(0)$?', ['$0$', '$1$', '$-1$', 'Undefined'], 1, 'Point $(1, 0)$ has $x=1$.', 'Read $x$-coordinate.', 'Confusing with $\\sin(0)$.', 'mm_u6_l1'),
          mcqQuiz('mm_u6_e5', 'Unit Circle', 'Value of $\\sin(270^\\circ)$?', ['$1$', '$0$', '$-1$', '$1/2$'], 2, 'Point $(0, -1)$ has $y=-1$.', 'Bottom of unit circle.', 'Sign error.', 'mm_u6_l1'),
          tfQuiz('mm_u6_e6', 'Cofunctions', '$\\sin(30^\\circ) = \\cos(60^\\circ)$.', true, 'Both equal $1/2$.', 'Complementary angles.', 'None.', 'mm_u6_l1'),
          fibQuiz('mm_u6_e7', 'SOH-CAH-TOA', 'If $\\tan(45^\\circ) = x$, enter $x$.', ['1'], 'Opp = adj in 45-45-90 triangle.', 'Isosceles right triangle.', 'None.', 'mm_u6_l1'),
          tfQuiz('mm_u6_e8', 'Identities', '$\\tan\\theta = \\sin\\theta / \\cos\\theta$.', true, 'Always true where $\\cos\\theta \\neq 0$.', 'Slope of radius on unit circle.', 'Inverting ratio.', 'mm_u6_l1'),
        ],
      },
    },

    // UNIT 7: Pre-Calculus
    {
      id: 'mm_u7_precalc',
      order: 7,
      title: 'Pre-Calculus: Functions, Composition & Limits Preview',
      summary: 'Connect domain/range, function composition $f(g(x))$, and approaching values near holes and asymptotes.',
      prerequisiteSummary: 'Requires Algebra II & Trigonometry.',
      lessons: [
        {
          id: 'mm_u7_l1',
          order: 1,
          title: 'Function Composition & Domain',
          singleConceptFocus: 'Evaluating nested functions $f(g(x))$ inside-out and checking domain restrictions.',
          estimatedMinutes: 12,
          visuals: [
            {
              kind: 'coordinate_graph',
              title: 'Hyperbola $y = 1/x$ Showing Vertical Asymptote at $x = 0$',
              xMin: -4, xMax: 4, yMin: -5, yMax: 5,
              series: [
                { label: '$y = 1/x$ ($x < 0$)', points: sampleCurve((x) => 1 / x, -4, -0.2, 24) },
                { label: '$y = 1/x$ ($x > 0$)', points: sampleCurve((x) => 1 / x, 0.2, 4, 24) },
              ],
              caption: 'Because division by zero is undefined, $x = 0$ is excluded from the domain — creating a vertical asymptote.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'If $f(x) = x^2$ and $g(x) = x + 3$, is $f(g(x))$ the same as $g(f(x))$?',
            plainExplanation:
              'A **composition** $f(g(x))$ pipes the output of the **inner** function $g$ straight into the **outer** function $f$. Order matters! Meanwhile, the **domain** is the set of valid inputs — watch for two classic blockers: **dividing by zero** and **negative numbers under even roots**.',
            whyItExists: 'Composition is the exact structure behind the Calculus Chain Rule.',
            realWorldAnalogy: 'Putting on socks ($g$) then shoes ($f$) gives a totally different result from shoes then socks!',
            prerequisiteConnection: 'Algebraic evaluation from Unit 2.',
            definitions: [{ term: 'Composition', symbol: '(f\\circ g)(x) = f(g(x))', meaning: 'Apply $g$ first, then feed that output into $f$.' }],
          },
          stage2Examples: [
            {
              id: 'mm_u7_l1_ex1', difficulty: 'Easy', title: 'Evaluating Inside-Out',
              problem: 'Given $f(x) = 2x + 1$ and $g(x) = x^2$, find $f(g(3))$.',
              steps: [
                { stepNumber: 1, expression: 'g(3) = 3^2 = 9', whyNecessary: 'Always compute the INNER function first.' },
                { stepNumber: 2, expression: 'f(9) = 2(9) + 1 = 19', whyNecessary: 'Feed $9$ as the input to outer function $f$.' },
              ],
              finalAnswer: '$19$', keyTakeaway: 'Inside first, outside second.',
            },
          ],
          stage3Practice: [
            fibPractice('mm_u7_l1_p1', 'Composition', 'If $f(x) = x + 4$ and $g(x) = 3x$, find $f(g(2))$.', ['10'], ['$g(2) = 6$.', '$f(6) = 6 + 4$.'], 'Correct: $10$.', 'Compute inner $g(2)=6$, then $f(6)=10$.', 'Evaluating $g(f(2)) = 18$.'),
            mcqPractice('mm_u7_l1_p2', 'Domain', 'Which value is NOT in the domain of $f(x) = \\frac{1}{x - 5}$?', ['$x = 0$', '$x = 5$', '$x = -5$', '$x = 1$'], 1, ['Set denominator equal to zero.'], 'Yes! $x = 5$ forces division by zero.', 'Only $x - 5 = 0$ fails.', 'Assuming $x = 0$ is always excluded.'),
            tfPractice('mm_u7_l1_p3', 'Composition', 'For all functions $f$ and $g$, $f(g(x)) = g(f(x))$.', false, ['Test $f(x)=x^2, g(x)=x+1$ at $x=2$.'], 'Correct — $f(g(2))=9$, while $g(f(2))=5$.', 'Function composition is not commutative.', 'Treating composition like multiplication.'),
            mcqPractice('mm_u7_l1_p4', 'Domain', 'Domain of $h(x) = \\sqrt{x - 3}$?', ['$x > 0$', '$x \\ge 3$', '$x \\le 3$', 'All real $x$'], 1, ['Require inside $\\ge 0$: $x - 3 \\ge 0$.'], 'Exact: $x \\ge 3$.', 'Square roots allow $0$ and positives, so $x \\ge 3$.', 'Excluding $x = 3$.'),
          ],
          stage4MasteryCheck: [
            fibQuiz('mm_u7_l1_q1', 'Composition', 'With $f(x) = x^2$ and $g(x) = x - 1$, find $f(g(4))$.', ['9'], '$g(4)=3$, $f(3)=9$.', 'Inner first.', 'Computing $g(f(4))=15$.'),
            mcqQuiz('mm_u7_l1_q2', 'Domain', 'Excluded value for $y = \\frac{x+2}{x+7}$?', ['$x = -2$', '$x = -7$', '$x = 7$', '$x = 0$'], 1, 'Denominator $x + 7 = 0$ at $x = -7$.', 'Numerator can be $0$; denominator cannot.', 'Checking numerator instead.'),
            tfQuiz('mm_u7_l1_q3', 'Domain', '$x = 0$ is inside the domain of $\\sqrt{x}$.', true, '$\\sqrt{0} = 0$, which is real.', 'Only negatives fail.', 'Writing $x > 0$.'),
            fibQuiz('mm_u7_l1_q4', 'Composition', 'If $f(x) = 2x$, find $f(f(3))$.', ['12'], '$f(3) = 6$, $f(6) = 12$.', 'Apply $f$ twice.', 'Returning $6$.'),
          ],
        },
      ],
      unitExam: {
        id: 'mm_u7_exam',
        title: 'Unit 7 Test: Pre-Calculus',
        passingScoreRatio: 0.75,
        questions: [
          fibQuiz('mm_u7_e1', 'Composition', '$f(x)=x+5, g(x)=2x$. Find $f(g(3))$.', ['11'], '$g(3)=6, f(6)=11$.', 'Inner first.', 'Swapping order.', 'mm_u7_l1'),
          fibQuiz('mm_u7_e2', 'Composition', '$f(x)=x+5, g(x)=2x$. Find $g(f(3))$.', ['16'], '$f(3)=8, g(8)=16$.', 'Inner first.', 'Swapping order.', 'mm_u7_l1'),
          mcqQuiz('mm_u7_e3', 'Domain', 'Domain of $1/(x-2)$?', ['$x \\neq 0$', '$x \\neq 2$', '$x > 2$', 'All real $x$'], 1, 'Denominator $\\neq 0$.', 'Avoid $x=2$.', 'None.', 'mm_u7_l1'),
          mcqQuiz('mm_u7_e4', 'Domain', 'Domain of $\\sqrt{x+4}$?', ['$x \\ge -4$', '$x \\ge 4$', '$x > 0$', '$x \\le -4$'], 0, '$x+4 \\ge 0$.', 'Inside root non-negative.', 'Sign slip.', 'mm_u7_l1'),
          tfQuiz('mm_u7_e5', 'Asymptotes', '$y=1/x$ has a vertical asymptote at $x=0$.', true, 'Cannot divide by $0$.', 'Graph shoots to $\\pm\\infty$.', 'None.', 'mm_u7_l1'),
          fibQuiz('mm_u7_e6', 'Composition', 'If $h(x)=x^2+1$, find $h(h(1))$.', ['5'], '$h(1)=2, h(2)=5$.', 'Apply twice.', 'Returning $2$.', 'mm_u7_l1'),
          mcqQuiz('mm_u7_e7', 'Inverse', 'Inverse of $f(x) = 3x - 6$?', ['$f^{-1}(x) = (x+6)/3$', '$x/3 - 6$', '$3x+6$', '$-3x+6$'], 0, 'Swap $x,y$ and solve for $y$.', 'Undo $-6$ then $\\times 3$.', 'Wrong order.', 'mm_u7_l1'),
          tfQuiz('mm_u7_e8', 'Domain', 'Polynomials like $x^3 - 2x + 1$ have domain all real numbers.', true, 'No division or even roots.', 'Valid everywhere.', 'None.', 'mm_u7_l1'),
        ],
      },
    },

    // UNIT 8: Introductory Calculus
    {
      id: 'mm_u8_calc',
      order: 8,
      title: 'Introductory Calculus: Limits, Derivatives & Integration',
      summary: 'See derivatives as tangent slopes (power rule & chain rule for $\\ln(3x^2+1)$) and integrals as signed area.',
      prerequisiteSummary: 'Requires Pre-Calculus (functions, composition, slopes).',
      lessons: [
        {
          id: 'mm_u8_l1',
          order: 1,
          title: 'Limits, Power Rule & Chain Rule',
          singleConceptFocus: 'Finding instantaneous slope with $\\frac{d}{dx}[x^n] = nx^{n-1}$ and nested Chain Rule.',
          estimatedMinutes: 14,
          visuals: [
            {
              kind: 'coordinate_graph',
              title: 'Curve $f(x) = x^2$ and Tangent Line at $x = 1$ (Slope $f\'(1) = 2$)',
              xMin: -2, xMax: 3, yMin: -2, yMax: 6,
              series: [
                { label: '$f(x) = x^2$', points: sampleCurve((x) => x * x, -2, 3, 40) },
                { label: 'Tangent $y = 2x - 1$', points: sampleCurve((x) => 2 * x - 1, -0.5, 3, 10), dashed: true },
              ],
              keyPoints: [{ x: 1, y: 1, label: '(1,1), slope = 2', color: 'var(--accent-sage)' }],
              caption: 'The derivative $f\'(x) = 2x$ gives the exact slope of the tangent line grazing the curve at ANY point $x$.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'How fast is a car moving at ONE frozen instant in time — when $\\Delta t = 0$?',
            plainExplanation:
              'A **derivative** $f\'(x)$ finds instantaneous rate of change by shrinking the interval $\\Delta x \\to 0$ (**limit**). Shortcuts let us differentiate cleanly: **Power Rule** $\\frac{d}{dx}[x^n] = nx^{n-1}$, **Log Rule** $\\frac{d}{dx}[\\ln u] = \\frac{1}{u}\\cdot\\frac{du}{dx}$, and **Chain Rule** (outer derivative times inner derivative).',
            whyItExists: 'Physics velocity/acceleration, machine learning backpropagation, and optimization all use derivatives.',
            realWorldAnalogy: 'Your car speedometer shows instantaneous slope $dx/dt$, not your whole trip average.',
            prerequisiteConnection: 'Slope from Unit 3 and composition $f(g(x))$ from Unit 7.',
            definitions: [
              { term: 'Power Rule', symbol: '\\frac{d}{dx}[x^n] = nx^{n-1}', meaning: 'Bring exponent down, subtract $1$ from exponent.' },
              { term: 'Chain Rule', symbol: '\\frac{d}{dx}[f(g(x))] = f\'(g(x))\\cdot g\'(x)', meaning: 'Outer derivative (keeping inner) times inner derivative.' },
            ],
          },
          stage2Examples: [
            {
              id: 'mm_u8_l1_ex1', difficulty: 'Easy', title: 'Power Rule',
              problem: 'Differentiate $f(x) = 3x^2 - 5x + 7$.',
              steps: [
                { stepNumber: 1, expression: '\\frac{d}{dx}[3x^2] = 6x, \\quad \\frac{d}{dx}[-5x] = -5, \\quad \\frac{d}{dx}[7] = 0', whyNecessary: 'Apply power rule term by term; constants have slope $0$.' },
              ],
              finalAnswer: '$6x - 5$', keyTakeaway: 'Horizontal lines (constants) always have derivative $0$.',
            },
            {
              id: 'mm_u8_l1_ex2', difficulty: 'Exam-Level', title: 'Chain Rule on $\\ln(3x^2 + 1)$',
              problem: 'Differentiate $y = \\ln(3x^2 + 1)$.',
              steps: [
                { stepNumber: 1, expression: 'u = 3x^2 + 1 \\implies \\frac{du}{dx} = 6x', whyNecessary: 'Spot the inner function $u$ tucked inside $\\ln(\\cdot)$.' },
                { stepNumber: 2, expression: '\\frac{d}{du}[\\ln(u)] = \\frac{1}{u} = \\frac{1}{3x^2+1}', whyNecessary: 'Differentiate the outer natural log while keeping $u$ untouched.' },
                { stepNumber: 3, expression: '\\frac{dy}{dx} = \\frac{1}{3x^2+1} \\cdot 6x = \\frac{6x}{3x^2+1}', whyNecessary: 'Multiply by inner derivative $u\'$ per the Chain Rule.' },
              ],
              finalAnswer: '$\\frac{6x}{3x^2 + 1}$', keyTakeaway: 'Always verify you multiplied by $u\'$! Writing only $\\frac{1}{3x^2+1}$ skips the Chain Rule.',
              commonMistake: 'Forgetting the inner derivative $6x$.',
            },
          ],
          stage3Practice: [
            mcqPractice('mm_u8_l1_p1', 'Power Rule', 'Find $f\'(x)$ for $f(x) = x^4$.', ['$x^3$', '$4x^3$', '$4x^4$', '$3x^4$'], 1, ['Bring $4$ down, lower power to $3$.'], 'Exact: $4x^3$.', 'Power rule: $nx^{n-1} = 4x^3$.', 'Forgetting to subtract $1$ from exponent.'),
            mcqPractice('mm_u8_l1_p2', 'Chain Rule', 'Differentiate $\\ln(5x^2 + 3)$.', ['$\\frac{1}{5x^2+3}$', '$\\frac{10x}{5x^2+3}$', '$\\frac{5x}{5x^2+3}$', '$10x\\ln(5x^2+3)$'], 1, ['Apply $\\frac{u\'}{u}$ with $u = 5x^2 + 3$.'], 'Spot on: $\\frac{10x}{5x^2+3}$.', 'Outer $1/u$ times inner $10x$.', 'Omitting inner derivative.'),
            fibPractice('mm_u8_l1_p3', 'Tangent Slope', 'If $f(x) = x^2 + 2x$, find the slope $f\'(3)$.', ['8'], ['$f\'(x) = 2x + 2$.', 'Plug in $x = 3$.'], 'Yes! $2(3) + 2 = 8$.', 'Differentiate first ($2x+2$), then substitute $3$.', 'Plugging $3$ into $f(x)$ instead of $f\'(x)$.'),
            tfPractice('mm_u8_l1_p4', 'Integration Preview', 'An antiderivative of $2x$ is $x^2 + C$.', true, ['Differentiate $x^2 + C$: you get $2x$!'], 'Correct — integration reverses differentiation!', 'The constant $C$ disappears when differentiating.', 'Forgetting constant of integration $+C$.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('mm_u8_l1_q1', 'Chain Rule', 'Derivative of $\\ln(3x^2 + 1)$?', ['$\\frac{1}{3x^2+1}$', '$\\frac{6x}{3x^2+1}$', '$\\frac{3x}{3x^2+1}$', '$6x\\ln(3x^2+1)$'], 1, '$u\'/u = 6x/(3x^2+1)$.', 'Multiply outer $1/u$ by inner $6x$.', 'Skipping Chain Rule.'),
            fibQuiz('mm_u8_l1_q2', 'Power Rule', 'If $f(x) = 2x^3$, enter $f\'(2)$.', ['24'], '$f\'(x) = 6x^2 \\implies f\'(2) = 6(4) = 24$.', 'Differentiate before substituting $2$.', 'Arithmetic error.'),
            mcqQuiz('mm_u8_l1_q3', 'Integration', 'Evaluate $\\int_0^2 2x\\,dx$.', ['$2$', '$4$', '$6$', '$8$'], 1, '$[x^2]_0^2 = 4 - 0 = 4$.', 'Antiderivative is $x^2$; evaluate top minus bottom.', 'Forgetting limits.'),
            tfQuiz('mm_u8_l1_q4', 'Constant Rule', 'The derivative of $99\\pi$ is $0$.', true, '$99\\pi$ is a constant number with zero slope.', 'All constants differentiate to $0$.', 'Treating $\\pi$ as variable $x$.'),
          ],
        },
      ],
      unitExam: {
        id: 'mm_u8_exam',
        title: 'Unit 8 Test: Introductory Calculus',
        passingScoreRatio: 0.75,
        questions: [
          mcqQuiz('mm_u8_e1', 'Power Rule', 'Derivative of $5x^3 - 2$?', ['$15x^2$', '$15x^2 - 2$', '$5x^2$', '$15x^3$'], 0, 'Constant vanishes.', 'Apply power rule.', 'Keeping $-2$.', 'mm_u8_l1'),
          mcqQuiz('mm_u8_e2', 'Chain Rule', 'Derivative of $\\ln(x^2 + 4)$?', ['$1/(x^2+4)$', '$2x/(x^2+4)$', '$2/(x^2+4)$', '$2x$'], 1, '$u\'/u$.', 'Include $u\'=2x$.', 'Missing chain rule.', 'mm_u8_l1'),
          fibQuiz('mm_u8_e3', 'Tangent Slope', 'Slope of $y = x^3$ at $x = 2$?', ['12'], '$3(2^2) = 12$.', 'Evaluate $f\'(2)$.', 'Returning $f(2)=8$.', 'mm_u8_l1'),
          mcqQuiz('mm_u8_e4', 'Integration', '$\\int 3x^2\\,dx$?', ['$x^3 + C$', '$6x + C$', '$3x^3 + C$', '$x^2 + C$'], 0, 'Reverse power rule.', 'Check by differentiating.', 'Differentiating instead.', 'mm_u8_l1'),
          fibQuiz('mm_u8_e5', 'Integration', 'Evaluate $\\int_0^3 2x\\,dx$.', ['9'], '$3^2 - 0^2 = 9$.', 'Area of triangle $\\frac{1}{2}(3)(6) = 9$.', 'None.', 'mm_u8_l1'),
          tfQuiz('mm_u8_e6', 'Limits', 'If $f(x)$ has a removable hole at $x=2$, $\\lim_{x\\to 2} f(x)$ can still exist.', true, 'Limits depend on approaching values, not $f(2)$.', 'Classic limit idea.', 'Confusing value with limit.', 'mm_u8_l1'),
          mcqQuiz('mm_u8_e7', 'Chain Rule', 'Derivative of $(2x + 1)^3$?', ['$3(2x+1)^2$', '$6(2x+1)^2$', '$(2x+1)^2$', '$6(2x+1)$'], 1, 'Multiply by inner derivative $2$.', 'Chain rule.', 'Forgetting $\\times 2$.', 'mm_u8_l1'),
          tfQuiz('mm_u8_e8', 'Constant Rule', 'Derivative of $e^2$ is $2e$.', false, '$e^2$ is a constant, so its derivative is $0$.', 'Power rule does not apply to constants.', 'Treating $e$ as a variable.', 'mm_u8_l1'),
        ],
      },
    },

    // UNIT 9: College Mathematics Foundations
    {
      id: 'mm_u9_college',
      order: 9,
      title: 'College Mathematics Foundations: Logic, Counting & Vectors',
      summary: 'Prepare for university STEM proofs with contrapositives, combinatorics, probability, and matrices.',
      prerequisiteSummary: 'Requires mastery of core Algebra & Calculus basics.',
      lessons: [
        {
          id: 'mm_u9_l1',
          order: 1,
          title: 'Discrete Logic & Combinatorics',
          singleConceptFocus: 'Using logical contrapositives ($P \\to Q \\equiv \\neg Q \\to \\neg P$) and distinguishing permutations vs. combinations.',
          estimatedMinutes: 12,
          visuals: [
            {
              kind: 'data_table',
              title: 'Permutations vs. Combinations',
              headers: ['Type', 'Does Order Matter?', 'Formula', 'Example (pick 3 of 7)'],
              rows: [
                ['Permutation P(n, k)', 'YES (rank/PIN)', 'n! / (n − k)!', '7 × 6 × 5 = 210'],
                ['Combination C(n, k)', 'NO (committee/team)', 'n! / (k!(n − k)!)', '210 / 6 = 35'],
              ],
              caption: 'If rearranging the chosen items creates the SAME group (like a committee), divide out $k!$ duplicate orders.',
            },
          ],
          stage1Intro: {
            hookQuestion: 'If someone says "If it rains, the ground is wet", does "The ground is wet" prove it rained?',
            plainExplanation:
              'NO — a sprinkler could have run! The statement $P \\to Q$ is **logically equivalent ONLY to its contrapositive** $\\neg Q \\to \\neg P$ ("If the ground is NOT wet, it did NOT rain"). In counting, ask one question first: **Does order matter?** Yes = **Permutation**; No = **Combination**.',
            whyItExists: 'Computer science algorithms, proofs, probability, and entrance exams (TMUA/MAT) heavily test logic and counting.',
            realWorldAnalogy: 'Choosing Gold/Silver/Bronze medals cares about order (permutation); picking 3 teammates does not (combination).',
            prerequisiteConnection: 'Factorials and fraction simplification.',
            definitions: [
              { term: 'Contrapositive', symbol: '\\neg Q \\to \\neg P', meaning: 'Always shares the exact truth value of $P \\to Q$.' },
              { term: 'Combination', symbol: '\\binom{n}{k} = \\frac{n!}{k!(n-k)!}', meaning: 'Ways to pick $k$ items when order does NOT matter.' },
            ],
          },
          stage2Examples: [
            {
              id: 'mm_u9_l1_ex1', difficulty: 'Intermediate', title: 'Choosing a Committee',
              problem: 'How many 3-student committees can be chosen from 7 students?',
              steps: [
                { stepNumber: 1, expression: '7 \\times 6 \\times 5 = 210', whyNecessary: 'Ways to pick 3 students in order.' },
                { stepNumber: 2, expression: '\\frac{210}{3!} = \\frac{210}{6} = 35', whyNecessary: 'Divide by $3!=6$ because committee order does not matter.' },
              ],
              finalAnswer: '$35$', keyTakeaway: 'Divide out $k!$ whenever swapping picks yields the same group.',
            },
          ],
          stage3Practice: [
            mcqPractice('mm_u9_l1_p1', 'Discrete Logic', 'Equivalent to "If $P$, then $Q$"?', ['If $Q$, then $P$', 'If not $P$, then not $Q$', 'If not $Q$, then not $P$', '$P$ and not $Q$'], 2, ['Flip AND negate both clauses.'], 'Correct: the contrapositive $\\neg Q \\to \\neg P$.', 'Only the contrapositive is logically equivalent.', 'Confusing converse with contrapositive.'),
            fibPractice('mm_u9_l1_p2', 'Combinations', 'Compute $\\binom{6}{2}$ (choose 2 from 6, order irrelevant).', ['15'], ['$(6 \\times 5) / 2!$.'], 'Exact: $15$.', '$(6 \\times 5)/2 = 15$.', 'Forgetting to divide by $2!$.'),
            tfPractice('mm_u9_l1_p3', 'Matrices', 'A $2 \\times 3$ matrix can multiply a $3 \\times 4$ matrix on the right, giving size $2 \\times 4$.', true, ['Check inner dimensions: $3 = 3$!'], 'Yes! Inner dims match, outer dims give $2 \\times 4$.', 'Matching inner dimensions makes multiplication valid.', 'Confusing outer and inner sizes.'),
            fibPractice('mm_u9_l1_p4', 'Permutations', 'How many 3-letter codes from A, B, C, D with NO repeats?', ['24'], ['Order matters for a code: $4 \\times 3 \\times 2$.'], 'Correct: $24$.', 'Multiply $4 \\times 3 \\times 2 = 24$.', 'Dividing by $3!$ when order matters.'),
          ],
          stage4MasteryCheck: [
            mcqQuiz('mm_u9_l1_q1', 'Discrete Logic', 'Which is equivalent to "If $x > 3$, then $x^2 > 9$"?', ['If $x^2 > 9$, then $x > 3$', 'If $x^2 \\le 9$, then $x \\le 3$', 'If $x \\le 3$, then $x^2 \\le 9$', 'None'], 1, 'Contrapositive reverses and negates.', 'Test $x=-4$ to eliminate converse/inverse.', 'Picking converse.'),
            fibQuiz('mm_u9_l1_q2', 'Combinations', 'How many ways to pick 2 books from 5?', ['10'], '$(5\\times 4)/2 = 10$.', 'Order does not matter.', 'Answering $20$.'),
            mcqQuiz('mm_u9_l1_q3', 'Matrices', 'Size of $(4\\times 2) \\cdot (2\\times 5)$?', ['$2\\times 2$', '$4\\times 5$', '$5\\times 4$', 'Undefined'], 1, 'Inner $2=2$, outer $4\\times 5$.', 'Keep outer dimensions.', 'Keeping inner dimensions.'),
            tfQuiz('mm_u9_l1_q4', 'Probability', 'Fair coin flipped twice: $P(\\text{two heads}) = 1/4$.', true, '$(1/2)(1/2) = 1/4$.', 'Independent events multiply.', 'Adding $1/2 + 1/2$.'),
          ],
        },
      ],
      unitExam: {
        id: 'mm_u9_exam',
        title: 'Unit 9 Test: College Mathematics Foundations',
        passingScoreRatio: 0.75,
        questions: [
          mcqQuiz('mm_u9_e1', 'Logic', 'Contrapositive of $A \\to B$?', ['$B \\to A$', '$\\neg B \\to \\neg A$', '$\\neg A \\to \\neg B$', '$A \\land B$'], 1, 'Reverse & negate.', 'Classic logic equivalence.', 'Picking converse.', 'mm_u9_l1'),
          fibQuiz('mm_u9_e2', 'Combinations', 'Compute $C(7, 2)$.', ['21'], '$42/2 = 21$.', 'Order irrelevant.', 'Entering $42$.', 'mm_u9_l1'),
          fibQuiz('mm_u9_e3', 'Permutations', 'Number of ways to arrange 4 distinct books on a shelf?', ['24'], '$4! = 24$.', '$4\\times 3\\times 2\\times 1$.', 'None.', 'mm_u9_l1'),
          mcqQuiz('mm_u9_e4', 'Matrices', 'Can a $2\\times 3$ multiply a $2\\times 3$?', ['Yes, $2\\times 3$', 'Yes, $3\\times 2$', 'No, undefined', 'Yes, $2\\times 2$'], 2, 'Inner dims $3 \\neq 2$.', 'Check inner dims.', 'Assuming matching sizes multiply.', 'mm_u9_l1'),
          mcqQuiz('mm_u9_e5', 'Logic', '"$x > 3$" is ____ for "$x^2 > 9$".', ['Necessary & sufficient', 'Sufficient, not necessary', 'Necessary, not sufficient', 'Neither'], 1, '$x=-4$ disproves necessity.', 'Test counterexamples.', 'Forgetting negatives.', 'mm_u9_l1'),
          tfQuiz('mm_u9_e6', 'Counting', 'Choosing a team of 4 uses combinations, not permutations.', true, 'Order inside a team does not matter.', 'Team = combination.', 'None.', 'mm_u9_l1'),
          fibQuiz('mm_u9_e7', 'Combinations', 'Compute $C(5, 3)$.', ['10'], '$C(5,3) = C(5,2) = 10$.', 'Symmetric combinations.', 'None.', 'mm_u9_l1'),
          tfQuiz('mm_u9_e8', 'Probability', 'Rolling a 6 on a fair die has probability $1/6$.', true, '1 favorable out of 6 outcomes.', 'Basic probability.', 'None.', 'mm_u9_l1'),
        ],
      },
    },
  ],
};
