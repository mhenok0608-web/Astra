import type {
  Khan13CheckpointQuiz,
  Khan13Course,
  Khan13CourseId,
  Khan13Definition,
  Khan13Question,
  Khan13Skill,
  Khan13TierId,
  Khan13Unit,
  Khan13WorkedExample,
} from '../types/khan13Mastery';
import type { KhanVisualSpec } from '../types/khanMastery';

export const TIER_LABELS: Record<Khan13TierId, string> = {
  foundations: 'Tier 1 — Foundations (Units 2–5)',
  intermediate: 'Tier 2 — Intermediate (Units 6–9)',
  advanced: 'Tier 3 — Advanced (Units 10–13)',
  challenge: 'Tier 4 — Challenge (Unit 14)',
};

export function tierForUnit(unitNumber: number): Khan13TierId {
  if (unitNumber <= 5) return 'foundations';
  if (unitNumber <= 9) return 'intermediate';
  if (unitNumber <= 13) return 'advanced';
  return 'challenge';
}

export function difficultyForTier(tier: Khan13TierId): Khan13Question['difficulty'] {
  if (tier === 'foundations') return 'foundation';
  if (tier === 'intermediate') return 'intermediate';
  if (tier === 'advanced') return 'advanced';
  return 'challenge';
}

/** Deterministic PRNG (mulberry32) so question sets are reproducible and stable across renders. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Builds a clean MCQ with guaranteed unique options and verified correctIndex. */
export function buildVerifiedMcq(args: {
  id: string;
  skillId: string;
  unitNumber: number;
  conceptTag: string;
  difficulty: Khan13Question['difficulty'];
  prompt: string;
  passage?: string;
  visual?: KhanVisualSpec;
  correct: string;
  correctWhy: string;
  traps: Array<{ text: string; why: string }>;
  hints: string[];
  solutionSteps: string[];
  explanation: string;
  desmosHint?: string;
  commonTrap: string;
  rotateBy: number;
}): Khan13Question {
  const seen = new Set<string>([args.correct]);
  const cleanTraps: Array<{ text: string; why: string }> = [];
  for (const t of args.traps) {
    if (!seen.has(t.text) && t.text.trim().length > 0) {
      seen.add(t.text);
      cleanTraps.push(t);
    }
    if (cleanTraps.length === 3) break;
  }
  let fallbackIdx = 1;
  while (cleanTraps.length < 3) {
    const candidate = `${args.correct} (off by ${fallbackIdx})`;
    if (!seen.has(candidate)) {
      seen.add(candidate);
      cleanTraps.push({
        text: candidate,
        why: 'This option does not match the exact calculated result or evidence.',
      });
    }
    fallbackIdx++;
  }

  const all = [
    { text: args.correct, why: args.correctWhy, isCorrect: true },
    ...cleanTraps.map((t) => ({ text: t.text, why: t.why, isCorrect: false })),
  ];
  const shift = ((args.rotateBy % 4) + 4) % 4;
  const rotated = all.map((_, idx) => all[(idx + shift) % 4]);
  const correctIndex = rotated.findIndex((item) => item.isCorrect);

  return {
    id: args.id,
    skillId: args.skillId,
    unitNumber: args.unitNumber,
    conceptTag: args.conceptTag,
    format: 'mcq',
    difficulty: args.difficulty,
    prompt: args.prompt,
    passage: args.passage,
    visual: args.visual,
    options: rotated.map((r) => r.text),
    correctIndex,
    distractorExplanations: rotated.map((r) => r.why),
    hints: args.hints,
    solutionSteps: args.solutionSteps,
    explanation: args.explanation,
    desmosHint: args.desmosHint,
    commonTrap: args.commonTrap,
  };
}

export function makeLinearGraph(
  title: string,
  m: number,
  b: number,
  caption: string
): KhanVisualSpec {
  const pts: Array<{ x: number; y: number }> = [];
  for (let x = -4; x <= 4; x += 1) {
    pts.push({ x, y: Number((m * x + b).toFixed(2)) });
  }
  const ys = pts.map((p) => p.y);
  const yMin = Math.min(-6, Math.floor(Math.min(...ys) - 2));
  const yMax = Math.max(6, Math.ceil(Math.max(...ys) + 2));
  return {
    kind: 'coordinate_graph',
    title,
    caption,
    xMin: -5,
    xMax: 5,
    yMin,
    yMax,
    xLabel: 'x',
    yLabel: 'y',
    series: [{ label: `y = ${m}x ${b >= 0 ? '+' : '−'} ${Math.abs(b)}`, color: '#2b6cb0', points: pts }],
    keyPoints: [
      { x: 0, y: b, label: `(0, ${b})`, color: '#c05621' },
      { x: 2, y: Number((2 * m + b).toFixed(2)), label: `(2, ${Number((2 * m + b).toFixed(2))})`, color: '#2f855a' },
    ],
  };
}

export function makeParabolaGraph(
  title: string,
  a: number,
  h: number,
  k: number,
  caption: string
): KhanVisualSpec {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = -20; i <= 20; i++) {
    const x = Number((h + i * 0.25).toFixed(2));
    const y = Number((a * (x - h) * (x - h) + k).toFixed(2));
    pts.push({ x, y });
  }
  const ys = pts.map((p) => p.y);
  return {
    kind: 'coordinate_graph',
    title,
    caption,
    xMin: Math.floor(h - 6),
    xMax: Math.ceil(h + 6),
    yMin: Math.min(-4, Math.floor(Math.min(...ys) - 2)),
    yMax: Math.max(8, Math.ceil(Math.max(...ys) + 2)),
    xLabel: 'x',
    yLabel: 'y',
    series: [{ label: `y = ${a}(x - ${h})² + ${k}`, color: '#2b6cb0', points: pts }],
    keyPoints: [{ x: h, y: k, label: `Vertex (${h}, ${k})`, color: '#c05621' }],
  };
}

export function makeExponentialGraph(
  title: string,
  init: number,
  base: number,
  caption: string
): KhanVisualSpec {
  const pts: Array<{ x: number; y: number }> = [];
  for (let x = 0; x <= 6; x++) {
    pts.push({ x, y: Number((init * Math.pow(base, x)).toFixed(2)) });
  }
  const yMax = Math.max(10, Math.ceil(Math.max(...pts.map((p) => p.y)) * 1.15));
  return {
    kind: 'coordinate_graph',
    title,
    caption,
    xMin: 0,
    xMax: 6,
    yMin: 0,
    yMax,
    xLabel: 't',
    yLabel: 'f(t)',
    series: [{ label: `f(t) = ${init}·(${base})^t`, color: '#2f855a', points: pts }],
    keyPoints: [
      { x: 0, y: init, label: `(0, ${init})`, color: '#c05621' },
      { x: 2, y: Number((init * base * base).toFixed(2)), label: `(2, ${Number((init * base * base).toFixed(2))})`, color: '#2b6cb0' },
    ],
  };
}

export interface SkillSpecInput {
  title: string;
  domainLabel: string;
  singleConcept: string;
  formulaLabel?: string;
  formula?: string;
  formulaNote?: string;
  hook: string;
  explanation: string[];
  definitions: Khan13Definition[];
  realWorldApp: string;
  commonTrap: string;
  desmosTip?: string;
  enableGrapher?: boolean;
  defaultGraphExprs?: string[];
  visual?: KhanVisualSpec;
  workedExamples: Khan13WorkedExample[];
  /** Builds 4+ unique practice/quiz/test questions given a variant seed offset. */
  buildQuestions: (
    skillId: string,
    unitNumber: number,
    difficulty: Khan13Question['difficulty'],
    variantOffset: number,
    count: number
  ) => Khan13Question[];
}

export interface UnitSpecInput {
  unitNumber: number; // 2..14
  title: string;
  summary: string;
  objectives: string[];
  domainFocus: string;
  skills: SkillSpecInput[]; // 9 skills
}

/**
 * Assembles a complete 13-unit, 117-skill, 34-checkpoint, 13-unit-test course.
 * Checkpoint cluster layout:
 * - Units 2–9 (8 units): 3 checkpoints each (skills [0,1,2], [3,4,5], [6,7,8]) => 24 checkpoints
 * - Units 10–13 (4 units): 2 checkpoints each (skills [0,1,2,3], [4,5,6,7,8]) => 8 checkpoints
 * - Unit 14 (1 unit): 2 checkpoints (skills [0,1,2,3,4], [5,6,7,8]) => 2 checkpoints
 * Total = 24 + 8 + 2 = 34 checkpoint quizzes!
 */
export function assembleKhan13Course(args: {
  id: Khan13CourseId;
  title: string;
  shortTitle: string;
  subtitle: string;
  storageKey: string;
  badgeLabel: string;
  examMeta: Array<{ label: string; value: string }>;
  unitSpecs: UnitSpecInput[];
}): Khan13Course {
  let prevSkillId: string | undefined;
  let prevSkillTitle = 'Arithmetic & basic reasoning';

  const units: Khan13Unit[] = args.unitSpecs.map((uSpec) => {
    const unitId = `${args.id}_u${uSpec.unitNumber}`;
    const tier = tierForUnit(uSpec.unitNumber);
    const diff = difficultyForTier(tier);

    // Determine cluster breakdown for exact 34 checkpoints across 13 units
    const clusterRanges: number[][] =
      uSpec.unitNumber <= 9
        ? [
            [0, 1, 2],
            [3, 4, 5],
            [6, 7, 8],
          ]
        : uSpec.unitNumber <= 13
        ? [
            [0, 1, 2, 3],
            [4, 5, 6, 7, 8],
          ]
        : [
            [0, 1, 2, 3, 4],
            [5, 6, 7, 8],
          ];

    const ensureThreeHints = (
      q: Khan13Question,
      skillTitle: string,
      commonTrap: string,
      formula?: string
    ): Khan13Question => {
      const existing = (q.hints || []).map((h) => h.trim()).filter(Boolean);
      if (existing.length >= 3) return { ...q, hints: existing.slice(0, 3) };
      const out = [...existing];
      if (out.length === 0) {
        out.push(
          `Focus on the core idea for "${skillTitle}" and identify what the question is actually asking you to find.`
        );
      }
      if (out.length === 1) {
        const firstStep = (q.solutionSteps || [])[0];
        if (firstStep && firstStep.length < 140) {
          out.push(`Next step to try: set up the relationship (${firstStep.split('=')[0].trim()}).`);
        } else if (formula) {
          out.push(`Use the governing rule for this skill: $${formula.replace(/\$/g, '')}$.`);
        } else {
          out.push(`Break the prompt into one small step and check units, signs, or key evidence clues before computing.`);
        }
      }
      if (out.length === 2) {
        out.push(`Strong clue (watch the trap): ${commonTrap || q.commonTrap || 'Double-check your final substitution against the original prompt.'}`);
      }
      return { ...q, hints: out.slice(0, 3) };
    };

    const skills: Khan13Skill[] = uSpec.skills.map((sSpec, idx) => {
      const skillId = `${unitId}_s${idx + 1}`;
      const clusterIndex = clusterRanges.findIndex((r) => r.includes(idx));
      const practiceQuestions = sSpec
        .buildQuestions(skillId, uSpec.unitNumber, diff, 0, 4)
        .map((q) => ensureThreeHints(q, sSpec.title, sSpec.commonTrap, sSpec.formula));

      const skillObj: Khan13Skill = {
        id: skillId,
        unitId,
        unitNumber: uSpec.unitNumber,
        orderInUnit: idx + 1,
        clusterIndex: Math.max(0, clusterIndex),
        title: sSpec.title,
        domainLabel: sSpec.domainLabel,
        singleConcept: sSpec.singleConcept,
        tier,
        prerequisiteSkillId: prevSkillId,
        prerequisiteLabel: prevSkillTitle,
        estimatedMinutes: tier === 'foundations' ? 9 : tier === 'intermediate' ? 11 : tier === 'advanced' ? 13 : 15,
        enableGrapher: sSpec.enableGrapher,
        defaultGraphExprs: sSpec.defaultGraphExprs,
        learn: {
          hook: sSpec.hook,
          explanation: sSpec.explanation,
          definitions: sSpec.definitions,
          formulaCard: sSpec.formula
            ? {
                label: sSpec.formulaLabel || 'Core Formula & Rule',
                formula: sSpec.formula,
                note: sSpec.formulaNote || sSpec.commonTrap,
              }
            : undefined,
          realWorldApp: sSpec.realWorldApp,
          commonTrap: sSpec.commonTrap,
          desmosTip: sSpec.desmosTip,
          visual: sSpec.visual,
          workedExamples: sSpec.workedExamples,
        },
        practiceQuestions,
      };

      prevSkillId = skillId;
      prevSkillTitle = `Unit ${uSpec.unitNumber}: ${sSpec.title}`;
      return skillObj;
    });

    // Build checkpoint quizzes strictly testing the preceding cluster's skills
    const checkpoints: Khan13CheckpointQuiz[] = clusterRanges.map((indices, cIdx) => {
      const clusterSkillIds = indices.map((i) => skills[i].id);
      const qList: Khan13Question[] = [];
      indices.forEach((skillIdx, localPos) => {
        const sSpec = uSpec.skills[skillIdx];
        const skillId = skills[skillIdx].id;
        // 1–2 fresh parametric questions per skill so every checkpoint has 5 questions
        const howMany = indices.length <= 3 ? (localPos < 2 ? 2 : 1) : 1;
        const fresh = sSpec.buildQuestions(skillId, uSpec.unitNumber, diff, 100 + cIdx * 10 + localPos, howMany);
        fresh.forEach((q, qi) => {
          qList.push(
            ensureThreeHints(
              { ...q, id: `${unitId}_cp${cIdx + 1}_q${qList.length + 1}_${qi}` },
              sSpec.title,
              sSpec.commonTrap,
              sSpec.formula
            )
          );
        });
      });

      const firstTitle = skills[indices[0]]?.title || '';
      const lastTitle = skills[indices[indices.length - 1]]?.title || '';

      return {
        id: `${unitId}_cp${cIdx + 1}`,
        unitId,
        unitNumber: uSpec.unitNumber,
        orderInUnit: cIdx + 1,
        title: `Checkpoint Quiz ${cIdx + 1}: ${firstTitle.split(' ').slice(0, 3).join(' ')} → ${lastTitle.split(' ').slice(0, 3).join(' ')}`,
        skillIds: clusterSkillIds,
        passingPct: 80,
        estimatedMinutes: 8 + qList.length,
        questions: qList,
      };
    });

    // Build Unit Test: 11 mixed questions covering ALL 9 skills + 2 challenge synthesis items
    const unitTestQuestions: Khan13Question[] = [];
    uSpec.skills.forEach((sSpec, sIdx) => {
      const skillId = skills[sIdx].id;
      const fresh = sSpec.buildQuestions(skillId, uSpec.unitNumber, diff, 500 + sIdx * 7, 1);
      unitTestQuestions.push(
        ensureThreeHints(
          { ...fresh[0], id: `${unitId}_ut_q${sIdx + 1}` },
          sSpec.title,
          sSpec.commonTrap,
          sSpec.formula
        )
      );
    });
    // Add 2 synthesis questions from the hardest skills in the unit (indices 4 and 8)
    [4, 8].forEach((sIdx, extraIdx) => {
      const sSpec = uSpec.skills[sIdx];
      const skillId = skills[sIdx].id;
      const synth = sSpec.buildQuestions(
        skillId,
        uSpec.unitNumber,
        uSpec.unitNumber >= 10 ? 'challenge' : 'advanced',
        900 + extraIdx * 13,
        1
      );
      unitTestQuestions.push(
        ensureThreeHints(
          {
            ...synth[0],
            id: `${unitId}_ut_synth${extraIdx + 1}`,
            conceptTag: `${synth[0].conceptTag} (Synthesis)`,
          },
          sSpec.title,
          sSpec.commonTrap,
          sSpec.formula
        )
      );
    });

    const estMin = tier === 'foundations' ? 15 : tier === 'intermediate' ? 18 : tier === 'advanced' ? 22 : 25;

    return {
      id: unitId,
      unitNumber: uSpec.unitNumber,
      title: `Unit ${uSpec.unitNumber}: ${uSpec.title}`,
      tier,
      tierLabel: TIER_LABELS[tier],
      summary: uSpec.summary,
      objectives: uSpec.objectives,
      domainFocus: uSpec.domainFocus,
      skills,
      checkpoints,
      unitTest: {
        id: `${unitId}_test`,
        unitId,
        unitNumber: uSpec.unitNumber,
        title: `Unit ${uSpec.unitNumber} Test: ${uSpec.title}`,
        passingPct: 80,
        estimatedMinutes: estMin,
        questions: unitTestQuestions,
      },
    };
  });

  return {
    id: args.id,
    title: args.title,
    shortTitle: args.shortTitle,
    subtitle: args.subtitle,
    storageKey: args.storageKey,
    badgeLabel: args.badgeLabel,
    totalSkillsTarget: 117,
    totalPointsTarget: 11700,
    totalCheckpointsTarget: 34,
    totalUnitTestsTarget: 13,
    examMeta: args.examMeta,
    units,
  };
}
