import type { Khan13Question } from '../types/khan13Mastery';
import { buildVerifiedMcq, hashString, makeRng } from './khan13Builder';
import { buildMathFamilyQuestions, type MathFamilyId } from './khan13MathGenerators';

export type SatRwFamilyId =
  | 'rw_main_idea'
  | 'rw_evidence'
  | 'rw_inference'
  | 'rw_vocab_context'
  | 'rw_text_structure'
  | 'rw_transitions'
  | 'rw_rhetorical_synth'
  | 'rw_boundaries'
  | 'rw_subject_verb'
  | 'rw_modifiers_tense'
  | 'sat_data_mean_median'
  | 'sat_prob_twoway'
  | 'sat_trap_ask';

export type SatFamilyId = MathFamilyId | SatRwFamilyId;

function rInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

const RW_FAMILIES = new Set<string>([
  'rw_main_idea',
  'rw_evidence',
  'rw_inference',
  'rw_vocab_context',
  'rw_text_structure',
  'rw_transitions',
  'rw_rhetorical_synth',
  'rw_boundaries',
  'rw_subject_verb',
  'rw_modifiers_tense',
  'sat_data_mean_median',
  'sat_prob_twoway',
  'sat_trap_ask',
]);

export function buildSatFamilyQuestions(
  family: SatFamilyId,
  skillId: string,
  unitNumber: number,
  conceptTag: string,
  difficulty: Khan13Question['difficulty'],
  variantOffset: number,
  count: number
): Khan13Question[] {
  if (!RW_FAMILIES.has(family)) {
    return buildMathFamilyQuestions(
      family as MathFamilyId,
      skillId,
      unitNumber,
      conceptTag,
      difficulty,
      variantOffset,
      count
    );
  }

  const out: Khan13Question[] = [];
  for (let i = 0; i < count; i++) {
    const seed = hashString(`${skillId}_${family}_${variantOffset + i}`);
    const rng = makeRng(seed);
    const id = `${skillId}_q${variantOffset + i}`;
    const idx = i + variantOffset;

    if (family === 'sat_data_mean_median') {
      const base = rInt(rng, 4, 12);
      const vals = [base, base + 2, base + 4, base + 6, base + 28]; // Clear right-skewed outlier!
      const median = vals[2];
      const mean = Number((vals.reduce((a, b) => a + b, 0) / 5).toFixed(1));
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `A dataset of 5 lab readings is $\\{${vals.join(', ')}\\}$. Which statement accurately compares the mean and median?`,
        correct: `The mean (${mean}) is greater than the median (${median}) because the high outlier pulls the mean upward.`,
        correctWhy: `Sum is ${vals.reduce((a, b) => a + b, 0)}, so mean $= ${mean}$. The middle value (3rd sorted) is median $= ${median}$. Outliers pull means, not medians.`,
        traps: [
          { text: `The median (${median}) is greater than the mean (${mean}).`, why: 'A large positive outlier drags the mean upward above the median.' },
          { text: `The mean and median are equal because the dataset is symmetric.`, why: `The jump from ${vals[3]} to ${vals[4]} makes the dataset strongly right-skewed.` },
          { text: `Removing ${vals[4]} increases the mean.`, why: `Removing the highest value ALWAYS decreases the mean.` },
        ],
        hints: [`Find the middle value (3rd of 5 sorted numbers) for the median.`, `Sum all 5 values and divide by 5 for the mean.`],
        solutionSteps: [`Median $= ${median}$ (3rd sorted value)`, `Mean $= \\frac{${vals.reduce((a, b) => a + b, 0)}}{5} = ${mean}$`, `Mean > Median due to right skew`],
        explanation: `On the Digital SAT, remember: the median resists outliers; the mean gets dragged toward extreme values.`,
        commonTrap: 'Confusing mean and median or guessing outliers shift the median dramatically.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'sat_prob_twoway') {
      const a = rInt(rng, 18, 32);
      const b = rInt(rng, 12, 24);
      const c = rInt(rng, 10, 22);
      const d = rInt(rng, 16, 28);
      const row1 = a + b;
      const grand = a + b + c + d;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `If a student is selected at random from ONLY the **Morning Lab** group, what is the probability they scored ≥80%?`,
        visual: {
          kind: 'data_table',
          title: 'Two-Way Lab Session Results',
          headers: ['Session', 'Scored ≥80%', 'Below 80%', 'Row Total'],
          rows: [
            ['Morning Lab', a, b, row1],
            ['Afternoon Lab', c, d, c + d],
            ['Column Total', a + c, b + d, grand],
          ],
          highlightColumn: 1,
          caption: 'Watch the conditioning word "from ONLY the Morning Lab" — it shrinks the denominator!',
        },
        correct: `$\\frac{${a}}{${row1}}$`,
        correctWhy: `Conditional probability restricts the denominator to the Morning Lab row total ($${row1}$), with numerator $${a}$.`,
        traps: [
          { text: `$\\frac{${a}}{${grand}}$`, why: `SAT TRAP: Used the grand total (${grand}) instead of restricting to Morning Lab (${row1}).` },
          { text: `$\\frac{${a}}{${a + c}}$`, why: `Conditioned on the ≥80% column total instead of the Morning Lab row.` },
          { text: `$\\frac{${b}}{${row1}}$`, why: `Selected "Below 80%" instead of "≥80%".` },
        ],
        hints: [`Circle the exact group stated after "given that" or "from ONLY".`, `Put target overlap over THAT group's total.`],
        solutionSteps: [`Denominator (Morning Lab total) $= ${row1}$`, `Numerator (Morning AND ≥80%) $= ${a}$`, `Probability $= ${a}/${row1}$`],
        explanation: `The #1 SAT two-way table trap is using the grand total when the question restricts to a single row or column.`,
        commonTrap: 'Using the grand total in the denominator of a conditional probability question.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'sat_trap_ask') {
      const a = rInt(rng, 2, 5);
      const x = rInt(rng, 3, 8);
      const rhs = a * x - 4;
      const askVal = 2 * x + 3;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `SAT Final-Target Trap: If $${a}x - 4 = ${rhs}$, what is the value of $2x + 3$?`,
        correct: `$${askVal}$`,
        correctWhy: `First solve for $x$: $${a}x = ${rhs + 4} \\implies x = ${x}$. Then plug into $2x + 3 = 2(${x}) + 3 = ${askVal}$.`,
        traps: [
          { text: `$${x}$`, why: `CLASSIC SAT TRAP! You solved for $x = ${x}$, NOT for the requested expression $2x + 3$!` },
          { text: `$${2 * x}$`, why: 'Forgot to add $+3$ after doubling $x$.' },
          { text: `$${x + 3}$`, why: 'Added $3$ to $x$ without multiplying $x$ by $2$.' },
        ],
        hints: [`Solve for $x$ first.`, `WAIT — underline what the question asks for at the end before picking an answer!`],
        solutionSteps: [`$${a}x = ${rhs + 4} \\implies x = ${x}$`, `$2x + 3 = 2(${x}) + 3 = ${askVal}$`],
        explanation: `Digital SAT writers almost always put the intermediate value $x$ as Choice A or B to trap students who rush.`,
        commonTrap: 'Stopping at $x$ instead of evaluating the target expression.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'rw_transitions') {
      const sets = [
        {
          passage: 'Early solar panels lost efficiency rapidly on cloudy days. ________, modern bifacial designs capture reflected ambient light from both sides and maintain steadier output.',
          c: 'However,',
          w: 'Sentence 1 describes a limitation; Sentence 2 introduces a contrasting improvement — requiring a contrast transition.',
          tr: [
            { text: 'Similarly,', why: 'Indicates likeness, contradicting the shift from limitation to improvement.' },
            { text: 'Consequently,', why: 'Signals cause-and-effect, which does not fit a contrast between old limits and new designs.' },
            { text: 'For example,', why: 'Signals an illustration of the limitation rather than a new contrasting design.' },
          ],
        },
        {
          passage: 'The prototype antenna failed three thermal stress tests in vacuum chambers. ________, engineers redesigned its mounting bracket with titanium alloys before scheduling a fourth trial.',
          c: 'Therefore,',
          w: 'Because the tests failed (cause), the engineers redesigned the bracket (effect).',
          tr: [
            { text: 'Nevertheless,', why: 'Signals contrast rather than a logical response to test failure.' },
            { text: 'In contrast,', why: 'Compares two opposing things instead of cause → action.' },
            { text: 'Meanwhile,', why: 'Indicates simultaneous events rather than causal redesign.' },
          ],
        },
      ];
      const pick = sets[idx % sets.length];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty, passage: pick.passage,
        prompt: 'Which choice completes the text with the most logical transition?',
        correct: pick.c, correctWhy: pick.w, traps: pick.tr,
        hints: [`Ignore the choices first! Label the relationship between Sentence 1 and Sentence 2: Continue, Contrast, or Cause/Effect.`],
        solutionSteps: [`Read S1 and S2 ignoring the blank.`, `Classify relationship → matches "${pick.c}".`],
        explanation: pick.w,
        commonTrap: 'Picking a fancy-sounding transition without checking whether the two sentences agree, contrast, or cause one another.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'rw_boundaries') {
      const sets = [
        {
          passage: 'Astronomer Vera Rubin measured galactic rotation curves using high-precision ________ her data provided decisive evidence for unseen dark matter halos.',
          c: 'spectrographs; her',
          w: 'Two complete independent clauses sit back-to-back! A semicolon (or period / comma + FANBOYS) correctly joins them; a comma alone creates a comma splice.',
          tr: [
            { text: 'spectrographs, her', why: 'COMMA SPLICE: a bare comma cannot join two complete independent clauses!' },
            { text: 'spectrographs her', why: 'RUN-ON (fused sentence): zero punctuation between two independent clauses.' },
            { text: 'spectrographs, and, her', why: 'Inserts an unnecessary comma right after "and".' },
          ],
        },
        {
          passage: 'Developed in 1953, the battery cell relies on silicon ________ it converts sunlight directly into usable electric current.',
          c: 'wafers; it',
          w: 'Both halves can stand alone as full sentences, so a semicolon cleanly separates them.',
          tr: [
            { text: 'wafers, it', why: 'Comma splice joining two independent clauses with only a comma.' },
            { text: 'wafers it', why: 'Run-on sentence missing boundary punctuation.' },
            { text: 'wafers: because it', why: 'Colon followed by incomplete dependent fragment breaks sentence structure.' },
          ],
        },
      ];
      const pick = sets[idx % sets.length];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty, passage: pick.passage,
        prompt: 'Which choice completes the text so that it conforms to the conventions of Standard English?',
        correct: pick.c, correctWhy: pick.w, traps: pick.tr,
        hints: [`Read left of the blank and right of the blank separately: can BOTH stand alone as full sentences?`, `Two full sentences need a period, semicolon, or comma + FANBOYS.`],
        solutionSteps: [`Clause 1 is complete; Clause 2 is complete.`, `Eliminate comma splice and run-on options → "${pick.c}".`],
        explanation: pick.w,
        commonTrap: 'Picking a comma splice because a pause "sounds right" aloud.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'rw_subject_verb') {
      const sets = [
        {
          passage: 'A collection of handwritten field notebooks spanning three decades of Antarctic expeditions ________ recently digitized by the university archive.',
          c: 'was',
          w: 'The TRUE subject is singular ("collection"), NOT the plural nouns inside the prepositional phrase ("of handwritten field notebooks...").',
          tr: [
            { text: 'were', why: 'SAT TRAP: agrees with nearby plural "expeditions" instead of the true singular subject "collection"!' },
            { text: 'have been', why: 'Plural verb does not match singular subject "collection".' },
            { text: 'are being', why: 'Plural verb; "collection" requires singular agreement.' },
          ],
        },
        {
          passage: 'The researchers studying coral bleaching across multiple Pacific reefs ________ unexpected recovery patterns after cooler currents returned.',
          c: 'document',
          w: 'The true subject is plural ("researchers"), matching the plural verb "document" (no -s ending in present tense).',
          tr: [
            { text: 'documents', why: 'Singular verb (-s) disagrees with plural subject "researchers".' },
            { text: 'is documenting', why: 'Singular helping verb "is" disagrees with plural "researchers".' },
            { text: 'has documented', why: 'Singular helping verb "has" disagrees with plural "researchers".' },
          ],
        },
      ];
      const pick = sets[idx % sets.length];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty, passage: pick.passage,
        prompt: 'Which choice completes the text so that it conforms to Standard English?',
        correct: pick.c, correctWhy: pick.w, traps: pick.tr,
        hints: [`Cross out every prepositional phrase or participle modifier between the subject and the verb!`],
        solutionSteps: [`Strip away modifying phrase.`, `Match core subject number directly to verb → "${pick.c}".`],
        explanation: pick.w,
        commonTrap: 'Matching the verb to the closest noun instead of the actual sentence subject.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'rw_vocab_context') {
      const sets = [
        {
          passage: 'Although earlier historians dismissed the medieval trade ledger as fragmentary, recent chemical dating confirmed the document is remarkably ________, preserving intact price records from 1412 to 1448.',
          c: 'comprehensive',
          w: 'The contrast cue "Although... fragmentary" demands a word meaning thorough and complete — "comprehensive".',
          tr: [
            { text: 'ambiguous', why: 'Means unclear; contradicts "intact price records".' },
            { text: 'ephemeral', why: 'Means short-lived; contradicts spanning 36 intact years.' },
            { text: 'redundant', why: 'Means unnecessarily repetitive, which does not contrast with "fragmentary".' },
          ],
        },
        {
          passage: 'To keep the rover’s solar telemetry readable during dust storms, engineers avoided ornate interfaces and built a ________ dashboard displaying only battery reserve and thermal status.',
          c: 'minimalist',
          w: 'Contrast with "ornate" plus "only battery reserve and thermal status" points straight to "minimalist".',
          tr: [
            { text: 'convoluted', why: 'Means overly complex — exact opposite of the context clue.' },
            { text: 'ornamental', why: 'Repeats "ornate" instead of contrasting with it.' },
            { text: 'speculative', why: 'Means based on guesswork, unrelated to clean visual design.' },
          ],
        },
      ];
      const pick = sets[idx % sets.length];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty, passage: pick.passage,
        prompt: 'Which choice completes the text with the most logical and precise word?',
        correct: pick.c, correctWhy: pick.w, traps: pick.tr,
        hints: [`Cover the choices and predict your OWN simple word using contrast words like "although" or "avoided".`],
        solutionSteps: [`Spot contrast cue in passage.`, `Match your predicted meaning → "${pick.c}".`],
        explanation: pick.w,
        commonTrap: 'Picking the hardest-sounding vocabulary word instead of the one matching the exact passage clue.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'rw_modifiers_tense') {
      const sets = [
        {
          passage: 'Calibrating the telescope mirror at dawn, ________ before atmospheric heat distortion could blur the images.',
          c: 'the observatory team completed all alignment checks',
          w: 'DANGLING MODIFIER rule: the person/thing performing "Calibrating the telescope mirror" MUST appear immediately after the comma — "the observatory team".',
          tr: [
            { text: 'all alignment checks were completed by the team', why: 'Dangling modifier! Alignment checks cannot calibrate a mirror.' },
            { text: 'the dawn sky cleared for alignment checks', why: 'The sky does not calibrate a telescope mirror.' },
            { text: 'mirror alignment became faster', why: 'An abstract noun cannot perform the action of calibrating.' },
          ],
        },
      ];
      const pick = sets[idx % sets.length];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty, passage: pick.passage,
        prompt: 'Which choice completes the text so that it conforms to Standard English?',
        correct: pick.c, correctWhy: pick.w, traps: pick.tr,
        hints: [`Ask: "WHO is performing the opening -ing phrase?" That exact actor must sit right after the comma.`],
        solutionSteps: [`Actor calibrating mirror = observatory team.`, `Place actor immediately after comma.`],
        explanation: pick.w,
        commonTrap: 'Accepting passive voice right after an opening modifier phrase.',
        rotateBy: idx,
      }));
      continue;
    }

    // rw_main_idea | rw_evidence | rw_inference | rw_text_structure | rw_rhetorical_synth
    const synthSets = [
      {
        passage: 'Marine biologists tracked 42 tagged sea turtles over two winters. While earlier models assumed turtles migrated strictly by water temperature, individuals consistently held identical compass headings even after abrupt 4°C surface shifts, indicating reliance on geomagnetic cues rather than temperature alone.',
        p: 'Which choice best states the main conclusion supported by the text?',
        c: 'Sea turtles likely use non-thermal cues, such as Earth’s magnetic field, to maintain navigation headings.',
        w: 'Directly paraphrases the passage’s exact evidence without extreme words like "never" or "only".',
        tr: [
          { text: 'Water temperature plays zero role in any marine species’ migration.', why: 'EXTREME TRAP: says "zero role" and overgeneralizes to "any marine species".' },
          { text: 'Sea turtles cannot detect changes of 4°C or less.', why: 'Passage says they held heading despite shifts, NOT that they failed to detect temperature.' },
          { text: 'All 42 tagged turtles swam in identical circles throughout winter.', why: 'Direct distortion of "identical compass headings".' },
        ],
      },
      {
        passage: 'Student notes:\n• Biogas digesters capture methane from food waste.\n• Methane traps far more heat per molecule than CO₂ over 20 years.\n• Campus dining hall generates 1.8 tons of organic waste weekly.\n• Capturing methane prevents release and offsets natural-gas heating.',
        p: 'Which choice most effectively uses relevant information from the notes to emphasize the climate impact of methane capture?',
        c: 'Because methane traps far more heat per molecule than CO₂ over 20 years, capturing food-waste methane in biogas digesters prevents potent warming emissions while supplying heat.',
        w: 'Directly targets the goal in the prompt ("emphasize the climate impact") using the exact factual note.',
        tr: [
          { text: 'The campus dining hall produces 1.8 tons of organic waste every week.', why: 'True note, but fails to answer the specific prompt goal (climate impact).' },
          { text: 'Biogas digesters exist in many cafeterias nationwide.', why: 'Introduces unsupported outside claim not present in the notes.' },
          { text: 'Natural gas is always cleaner than composting food waste.', why: 'Contradicts and exaggerates beyond the student notes.' },
        ],
      },
    ];
    const pick = synthSets[idx % synthSets.length];
    out.push(buildVerifiedMcq({
      id, skillId, unitNumber, conceptTag, difficulty, passage: pick.passage,
      prompt: pick.p,
      correct: pick.c, correctWhy: pick.w, traps: pick.tr,
      hints: [`Eliminate choices with EXTREME words ("always", "never", "zero", "all") unless the passage literally states them.`, `Match every detail strictly to the text.`],
      solutionSteps: [`Identify exact claim supported by passage evidence.`, `Reject extreme, distorted, and off-topic distractors.`],
      explanation: pick.w,
      commonTrap: 'Picking a choice that sounds plausible in real life even though the passage never supports it.',
      rotateBy: idx,
    }));
  }
  return out;
}
