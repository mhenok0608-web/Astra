import type { Khan13Question } from '../types/khan13Mastery';
import { buildVerifiedMcq, hashString, makeRng } from './khan13Builder';

export type ActSciFamilyId =
  | 'data_table_lookup'
  | 'data_interpolation'
  | 'data_extrapolation'
  | 'data_bar_compare'
  | 'data_line_trend'
  | 'data_slope_rate'
  | 'data_unit_convert'
  | 'res_variables'
  | 'res_control_group'
  | 'res_hypothesis'
  | 'res_experiment_mod'
  | 'res_error_source'
  | 'view_disagreement'
  | 'view_new_evidence'
  | 'view_predict_scientist';

function rInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function buildActSciQuestions(
  family: ActSciFamilyId,
  skillId: string,
  unitNumber: number,
  conceptTag: string,
  difficulty: Khan13Question['difficulty'],
  variantOffset: number,
  count: number
): Khan13Question[] {
  const out: Khan13Question[] = [];
  for (let i = 0; i < count; i++) {
    const seed = hashString(`${skillId}_${family}_${variantOffset + i}`);
    const rng = makeRng(seed);
    const id = `${skillId}_q${variantOffset + i}`;
    const idx = i + variantOffset;

    if (family === 'data_table_lookup') {
      const temps = [10, 20, 30, 40, 50];
      const base = rInt(rng, 12, 24);
      const step = rInt(rng, 3, 7);
      const rates = temps.map((_, k) => base + k * step);
      const pick = rInt(rng, 1, 3);
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `According to the table, what was the measured reaction rate at **${temps[pick]}°C**?`,
        visual: {
          kind: 'data_table',
          title: 'Enzyme Reaction Rate vs Temperature',
          headers: ['Trial', 'Temp (°C)', 'Rate (mg/s)', 'pH'],
          rows: temps.map((t, k) => [k + 1, t, rates[k], '7.0']),
          highlightColumn: 2,
          caption: 'Scan straight to the requested row first — never rely on memory.',
        },
        correct: `${rates[pick]} mg/s`,
        correctWhy: `Trial ${pick + 1} corresponds to ${temps[pick]}°C, where the Rate column reads ${rates[pick]} mg/s.`,
        traps: [
          { text: `${rates[pick - 1]} mg/s`, why: `Read one row too high (${temps[pick - 1]}°C instead of ${temps[pick]}°C).` },
          { text: `${rates[pick + 1]} mg/s`, why: `Read one row too low (${temps[pick + 1]}°C instead of ${temps[pick]}°C).` },
          { text: `${temps[pick]} mg/s`, why: 'Copied the temperature value instead of the rate column.' },
        ],
        hints: [`Match column "Temp (°C)" to ${temps[pick]}, then slide across to "Rate (mg/s)".`],
        solutionSteps: [`Locate ${temps[pick]}°C in Temp column (Trial ${pick + 1}).`, `Read matching Rate: ${rates[pick]} mg/s.`],
        explanation: 'On ACT Science, accuracy comes from indexing row AND column headers before reading the cell.',
        commonTrap: 'Off-by-one row slip or reading the wrong column header.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'data_interpolation') {
      const start = rInt(rng, 10, 20);
      const step = rInt(rng, 4, 8) * 2; // even step for clean midpoint
      const mid = start + step / 2;
      const tLow = 20;
      const tHigh = 40;
      const tAsk = 30;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `Based on the linear trend in the table, what is the best estimate for conductivity at **${tAsk}°C** (between ${tLow}°C and ${tHigh}°C)?`,
        visual: {
          kind: 'data_table',
          title: 'Solution Conductivity by Temperature',
          headers: ['Temp (°C)', 'Conductivity (mS/cm)'],
          rows: [
            [0, start - step],
            [tLow, start],
            [tHigh, start + step],
            [60, start + 2 * step],
          ],
          caption: 'Values climb by a steady amount every 20°C.',
        },
        correct: `${mid} mS/cm`,
        correctWhy: `Since ${tAsk}°C sits halfway between ${tLow}°C (${start}) and ${tHigh}°C (${start + step}), the midpoint estimate is (${start} + ${start + step}) / 2 = ${mid} mS/cm.`,
        traps: [
          { text: `${start} mS/cm`, why: `That is the value at ${tLow}°C, not halfway between ${tLow}°C and ${tHigh}°C.` },
          { text: `${start + step} mS/cm`, why: `That is the value at ${tHigh}°C.` },
          { text: `${start + 2 * step} mS/cm`, why: `Extrapolated to 60°C instead of interpolating at ${tAsk}°C.` },
        ],
        hints: [`Notice ${tAsk}°C is strictly between ${tLow}°C and ${tHigh}°C.`, `Average the outputs at ${tLow}°C and ${tHigh}°C.`],
        solutionSteps: [`Midpoint = (${start} + ${start + step}) / 2 = ${mid} mS/cm`],
        explanation: 'ACT Science interpolation questions almost always fall halfway between two consecutive table rows.',
        commonTrap: 'Picking an endpoint instead of the midpoint between rows.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'data_extrapolation') {
      const start = rInt(rng, 5, 15);
      const step = rInt(rng, 4, 9);
      const vals = [start, start + step, start + 2 * step, start + 3 * step];
      const next = start + 4 * step;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `If the pattern between Time and Gas Volume continues unchanged, what gas volume would be expected at **t = 40 s**?`,
        visual: {
          kind: 'data_table',
          title: 'Gas Produced Over Time',
          headers: ['Time (s)', 'Gas Volume (mL)'],
          rows: [
            [0, vals[0]],
            [10, vals[1]],
            [20, vals[2]],
            [30, vals[3]],
          ],
          caption: 'Compute the constant jump per 10-second interval.',
        },
        correct: `${next} mL`,
        correctWhy: `Each +10 s interval adds exactly +${step} mL. Adding ${step} to ${vals[3]} gives ${next} mL at t = 40 s.`,
        traps: [
          { text: `${vals[3] + step * 2} mL`, why: 'Added TWO intervals (+20 s) instead of one (+10 s).' },
          { text: `${vals[3]} mL`, why: 'Assumed volume stops rising with no evidence of a plateau.' },
          { text: `${vals[3] + 10} mL`, why: `Added the time step (10) instead of the volume step (${step}).` },
        ],
        hints: [`Subtract consecutive volume rows to find the exact step per 10 s.`],
        solutionSteps: [`Constant ΔV = +${step} mL per 10 s`, `At 40 s: ${vals[3]} + ${step} = ${next} mL`],
        explanation: 'Extrapolation extends the measured trend one interval beyond the final recorded row.',
        commonTrap: 'Adding the x-axis step (10) instead of the y-axis step.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'data_bar_compare') {
      const a = rInt(rng, 22, 36);
      const b = rInt(rng, 45, 68);
      const c = rInt(rng, 30, 42);
      const d = rInt(rng, 52, 76);
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: 'Which soil type showed the **largest increase** in plant height from Trial 1 (Untreated) to Trial 2 (Fertilized)?',
        visual: {
          kind: 'bar_chart',
          title: 'Plant Height Gain by Soil Type (cm)',
          xLabel: 'Soil Type',
          yLabel: 'Height (cm)',
          unit: 'cm',
          seriesLabels: ['Untreated', 'Fertilized'],
          bars: [
            { label: 'Sandy', value: a, secondaryValue: b },
            { label: 'Clay', value: c, secondaryValue: c + 12 },
            { label: 'Loam', value: d - 14, secondaryValue: d },
          ],
          caption: 'Compare the GAP (Fertilized − Untreated), not just the tallest single bar!',
        },
        correct: b - a >= 14 ? 'Sandy' : 'Loam',
        correctWhy: `Gains: Sandy = ${b} − ${a} = ${b - a} cm; Clay = 12 cm; Loam = 14 cm. The largest gap is ${b - a >= 14 ? `Sandy (${b - a} cm)` : 'Loam (14 cm)'}.`,
        traps: [
          { text: 'Clay', why: 'Clay gained only 12 cm — smaller than the winner.' },
          { text: b - a >= 14 ? 'Loam' : 'Sandy', why: `ACT TRAP: Loam has a taller final bar (${d} cm), NOT the largest increase!` },
          { text: 'All three gained identically', why: 'Subtracting each pair proves the gains differ clearly.' },
        ],
        hints: [`Compute (Fertilized − Untreated) for EACH soil type separately.`],
        solutionSteps: [`Sandy: ${b}−${a}=${b - a} cm`, `Clay: 12 cm`, `Loam: 14 cm`],
        explanation: 'Never pick the tallest bar automatically when the prompt asks for the largest INCREASE (difference).',
        commonTrap: 'Picking the highest endpoint bar instead of the biggest difference.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'data_line_trend') {
      const s1 = [10, 18, 29, 34, 34, 34];
      const s2 = [45, 38, 31, 24, 18, 12];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: 'Between t = 3 min and t = 5 min, how did **Curve A** behave compared to **Curve B**?',
        visual: {
          kind: 'line_chart',
          title: 'Reaction Progress Across Time',
          xLabel: 'Time (min)',
          yLabel: 'Concentration',
          labels: ['0', '1', '2', '3', '4', '5'],
          series: [
            { label: 'Curve A', values: s1, color: '#2b6cb0' },
            { label: 'Curve B', values: s2, color: '#c05621' },
          ],
          caption: 'Track each curve independently over the requested interval t = 3 to t = 5.',
        },
        correct: 'Curve A stayed constant (plateaued) while Curve B decreased steadily.',
        correctWhy: 'Curve A reads 34 at t = 3, 4, and 5 (flat plateau), while Curve B drops from 24 → 18 → 12.',
        traps: [
          { text: 'Both curves increased continuously from t = 0 to t = 5.', why: 'Curve B decreases throughout the entire run.' },
          { text: 'Curve A decreased while Curve B plateaued.', why: 'Swapped Curve A and Curve B.' },
          { text: 'Curve A hit zero at t = 5 min.', why: 'Curve A stays steady at 34, nowhere near zero.' },
        ],
        hints: [`Restrict your eyes strictly to x = 3, 4, and 5.`, `Check Curve A's y-values vs Curve B's y-values.`],
        solutionSteps: [`Curve A (3→5): 34, 34, 34 (constant)`, `Curve B (3→5): 24, 18, 12 (decreasing)`],
        explanation: 'A flat horizontal segment on a line chart always indicates zero change (plateau/saturation).',
        commonTrap: 'Answering using the whole graph trend (0→5) instead of the specified interval (3→5).',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'data_slope_rate') {
      const m = rInt(rng, 2, 6);
      const y0 = rInt(rng, 5, 15);
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `What is the average rate of temperature increase from **t = 2 min** to **t = 6 min**?`,
        visual: {
          kind: 'data_table',
          title: 'Heating Chamber Log',
          headers: ['Time (min)', 'Temperature (°C)'],
          rows: [
            [0, y0],
            [2, y0 + 2 * m],
            [4, y0 + 4 * m],
            [6, y0 + 6 * m],
          ],
          caption: 'Compute ΔTemp ÷ ΔTime with exact units (°C/min).',
        },
        correct: `${m} °C/min`,
        correctWhy: `(Temp(6) − Temp(2)) / (6 − 2) = (${y0 + 6 * m} − ${y0 + 2 * m}) / 4 = ${4 * m} / 4 = ${m} °C/min.`,
        traps: [
          { text: `${4 * m} °C/min`, why: 'Forgot to divide total temperature change by the 4-minute span.' },
          { text: `${m * 2} °C/min`, why: 'Divided by 2 minutes (one row gap) instead of 4 minutes (t=2 to t=6).' },
          { text: `${Number((1 / m).toFixed(2))} °C/min`, why: 'Inverted ΔTime / ΔTemp.' },
        ],
        hints: [`Find ΔT = T(6) − T(2) and Δt = 6 − 2 = 4 min.`, `Divide ΔT / Δt.`],
        solutionSteps: [`ΔT = ${4 * m} °C`, `Δt = 4 min`, `Rate = ${m} °C/min`],
        explanation: 'Rate = change in dependent variable divided by change in independent variable.',
        commonTrap: 'Reporting total Δy without dividing by Δx.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'data_unit_convert') {
      const m = rInt(rng, 2, 9);
      const mm = m * 1000;
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        prompt: `A sensor reports distance as **${m} m**, but Table 2 records distances in **millimeters (mm)**. Which entry matches ${m} m? (1 m = 1,000 mm)`,
        correct: `${mm.toLocaleString()} mm`,
        correctWhy: `Multiplying ${m} m by 1,000 mm/m yields ${mm.toLocaleString()} mm.`,
        traps: [
          { text: `${m * 100} mm`, why: 'Used centimeters factor (100) instead of millimeters (1,000).' },
          { text: `${m / 1000} mm`, why: 'Divided by 1,000 instead of multiplying.' },
          { text: `${m * 10} mm`, why: 'Off by two powers of ten.' },
        ],
        hints: [`Milli- means one-thousandth, so 1 full meter holds 1,000 millimeters.`],
        solutionSteps: [`${m} m × (1,000 mm / 1 m) = ${mm.toLocaleString()} mm`],
        explanation: 'Always check whether two tables on the same ACT Science passage use different metric prefixes (m vs cm vs mm, s vs ms).',
        commonTrap: 'Mixing up cm (×100) and mm (×1,000).',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'res_variables') {
      const cases = [
        {
          passage: 'Students tested how light wavelength (400 nm, 500 nm, 600 nm, 700 nm) affects oxygen bubbles released per minute by identical Elodea plants kept at 22°C in 200 mL water.',
          p: 'In this experiment, which quantity is the **independent variable**?',
          c: 'Light wavelength (nm)',
          w: 'The independent variable is the single factor intentionally manipulated by the experimenter.',
          tr: [
            { text: 'Oxygen bubbles released per minute', why: 'That is the DEPENDENT variable (the measured outcome).' },
            { text: 'Water temperature (22°C)', why: 'That is a CONTROLLED variable held constant across trials.' },
            { text: 'Water volume (200 mL)', why: 'That is a CONTROLLED variable, not changed between groups.' },
          ],
        },
        {
          passage: 'Chemists varied catalyst mass (0 g, 1 g, 2 g, 4 g) in identical 50 mL peroxide flasks at 25°C and measured the time (seconds) until bubbling stopped.',
          p: 'Which quantity is the **dependent variable**?',
          c: 'Time until bubbling stopped (seconds)',
          w: 'The dependent variable is the result measured to observe the effect of changing catalyst mass.',
          tr: [
            { text: 'Catalyst mass (0–4 g)', why: 'That is the INDEPENDENT variable deliberately changed by the chemists.' },
            { text: 'Flask volume (50 mL)', why: 'Held constant across all flasks (control constant).' },
            { text: 'Temperature (25°C)', why: 'Controlled constant, not the outcome measured.' },
          ],
        },
      ];
      const pick = cases[idx % cases.length];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty, passage: pick.passage, prompt: pick.p,
        correct: pick.c, correctWhy: pick.w, traps: pick.tr,
        hints: [`Independent = "I change it". Dependent = "Data measured". Control = "Kept identical".`],
        solutionSteps: [`Identify changed factor (IV), measured output (DV), and fixed constants.`],
        explanation: pick.w,
        commonTrap: 'Swapping independent (manipulated) and dependent (measured) variables.',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'res_control_group') {
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty,
        passage: 'Researchers added 0 mg, 5 mg, 10 mg, or 20 mg of Fertilizer X to four identical plots receiving equal sunlight and water, then recorded weekly corn yield.',
        prompt: 'What is the purpose of the **0 mg Fertilizer X** plot?',
        correct: 'It serves as a baseline control group to show growth that occurs without Fertilizer X.',
        correctWhy: 'Without a 0 mg baseline, researchers cannot tell how much yield gain was actually caused by the fertilizer vs normal sunlight and water.',
        traps: [
          { text: 'It eliminates the need to measure water and sunlight.', why: 'Controls still require identical water and sunlight across all plots.' },
          { text: 'It acts as an experimental outlier to discard later.', why: 'Baseline controls are essential data, never discarded.' },
          { text: 'It maximizes corn yield for comparison.', why: 'The 0 mg plot tests NO treatment, not maximum treatment.' },
        ],
        hints: [`Ask: "What would happen if we had NOT added the treatment at all?"`],
        solutionSteps: [`0 mg = untreated baseline.`, `Enables causal comparison against 5, 10, and 20 mg plots.`],
        explanation: 'A control group isolates the true effect of the independent variable.',
        commonTrap: 'Confusing a control group (no treatment) with controlled variables (kept constant).',
        rotateBy: idx,
      }));
      continue;
    }

    if (family === 'res_hypothesis' || family === 'res_experiment_mod' || family === 'res_error_source') {
      const sets = [
        {
          passage: 'Trial 1 tested Salt + Cold Water. Trial 2 tested Sugar + Hot Water. Trial 2 dissolved much faster.',
          p: 'Why can the student NOT validly conclude that sugar dissolves faster than salt?',
          c: 'Two independent variables (solute type AND temperature) changed at once, confounding the result.',
          w: 'A fair experiment changes only ONE independent variable at a time so the cause of any difference is unambiguous.',
          tr: [
            { text: 'The student should have changed the beaker color too.', why: 'Adding extra changes worsens confounding.' },
            { text: 'Sugar never dissolves faster than salt in any liquid.', why: 'Unsupported outside claim.' },
            { text: 'Only one trial is ever needed when temperature changes.', why: 'Multiple variables changing destroys causal inference.' },
          ],
        },
        {
          passage: 'A lab team measures boiling point across 5 altitudes using an uncalibrated thermometer that always reads +2.0°C too high.',
          p: 'How does this systematic error affect the **trend** vs the **raw values**?',
          c: 'All raw readings shift +2.0°C upward, while the difference (slope/trend) between altitudes stays unchanged.',
          w: 'A constant offset raises every point equally without altering the relative slope between points.',
          tr: [
            { text: 'The slope between altitudes doubles.', why: 'Adding a constant never multiplies slope.' },
            { text: 'Raw readings stay completely unaffected.', why: 'A +2.0°C bias shifts every raw reading upward by 2.0°C.' },
            { text: 'Boiling point now increases with higher altitude.', why: 'Constant offset cannot reverse a downward physical trend.' },
          ],
        },
      ];
      const pick = sets[idx % sets.length];
      out.push(buildVerifiedMcq({
        id, skillId, unitNumber, conceptTag, difficulty, passage: pick.passage, prompt: pick.p,
        correct: pick.c, correctWhy: pick.w, traps: pick.tr,
        hints: [`Check how many variables changed between Trial 1 and Trial 2, or how a constant offset shifts y vs Δy.`],
        solutionSteps: [`Isolate single-variable fairness / offset geometry.`],
        explanation: pick.w,
        commonTrap: 'Assuming a flawed comparison or constant offset proves a physical reversal.',
        rotateBy: idx,
      }));
      continue;
    }

    // view_disagreement | view_new_evidence | view_predict_scientist
    const vpSets = [
      {
        passage: 'Scientist 1: Alpine glaciers retreated mainly due to rising summer air temperatures accelerating surface melt.\nScientist 2: Alpine glaciers retreated mainly due to reduced winter snowfall lowering annual ice replenishment.',
        p: 'Which statement BEST describes the core disagreement between Scientist 1 and Scientist 2?',
        c: 'Whether greater summer melting or smaller winter snow accumulation is the primary driver of glacier retreat.',
        w: 'Both agree glaciers are retreating; they disagree strictly on the main mechanism (melt vs input loss).',
        tr: [
          { text: 'Whether alpine glaciers are retreating at all.', why: 'Both scientists explicitly agree glaciers retreated!' },
          { text: 'Whether winter occurs after summer.', why: 'Irrelevant distortion.' },
          { text: 'Scientist 1 says snowfall never occurs in the mountains.', why: 'Extreme distortion not stated by Scientist 1.' },
        ],
      },
      {
        passage: 'Scientist 1: Alpine glaciers retreated mainly due to rising summer air temperatures accelerating surface melt.\nScientist 2: Alpine glaciers retreated mainly due to reduced winter snowfall lowering annual ice replenishment.',
        p: 'A 30-year record shows winter snowfall stayed completely constant while summer highs rose +2.3°C. Which scientist does this new evidence SUPPORT?',
        c: 'Scientist 1, because rising summer temperatures occurred while snowfall did not decline.',
        w: 'Constant winter snowfall undercuts Scientist 2’s mechanism, while +2.3°C summer warming directly matches Scientist 1.',
        tr: [
          { text: 'Scientist 2, because constant snowfall proves melt stopped.', why: 'Constant snowfall contradicts Scientist 2’s claim of reduced snowfall.' },
          { text: 'Neither scientist, because glaciers cannot change over 30 years.', why: 'Unsupported dismissal.' },
          { text: 'Both scientists equally.', why: 'The evidence clearly differentiates between the two mechanisms.' },
        ],
      },
    ];
    const pick = vpSets[idx % vpSets.length];
    out.push(buildVerifiedMcq({
      id, skillId, unitNumber, conceptTag, difficulty, passage: pick.passage, prompt: pick.p,
      correct: pick.c, correctWhy: pick.w, traps: pick.tr,
      hints: [`Map each scientist in 5 words: S1 = summer melt; S2 = less winter snow. Compare the new fact directly.`],
      solutionSteps: [`Separate shared agreement from exact disagreement point.`, `Match new observation to the consistent hypothesis.`],
      explanation: pick.w,
      commonTrap: 'Claiming scientists disagree on a background fact that both actually accept.',
      rotateBy: idx,
    }));
  }
  return out;
}
