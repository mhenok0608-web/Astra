import type { KhanAssessmentQuestion, KhanGuidedQuestion } from '../types/khanMastery';

export function sampleCurve(
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  steps = 40
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    const y = fn(x);
    if (Number.isFinite(y)) {
      pts.push({ x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 });
    }
  }
  return pts;
}

export function mcqPractice(
  id: string,
  conceptTag: string,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  hints: string[],
  explanationCorrect: string,
  explanationIncorrect: string,
  misconception: string,
  desmosTip?: string
): KhanGuidedQuestion {
  return {
    id,
    format: 'multiple_choice',
    conceptTag,
    prompt,
    options,
    correctIndex,
    hints,
    explanationCorrect,
    explanationIncorrect,
    misconception,
    ...(desmosTip ? { desmosTip } : {}),
  };
}

export function fibPractice(
  id: string,
  conceptTag: string,
  prompt: string,
  acceptedAnswers: string[],
  hints: string[],
  explanationCorrect: string,
  explanationIncorrect: string,
  misconception: string,
  desmosTip?: string
): KhanGuidedQuestion {
  return {
    id,
    format: 'fill_in_blank',
    conceptTag,
    prompt,
    acceptedAnswers,
    hints,
    explanationCorrect,
    explanationIncorrect,
    misconception,
    ...(desmosTip ? { desmosTip } : {}),
  };
}

export function tfPractice(
  id: string,
  conceptTag: string,
  prompt: string,
  isTrue: boolean,
  hints: string[],
  explanationCorrect: string,
  explanationIncorrect: string,
  misconception: string
): KhanGuidedQuestion {
  return {
    id,
    format: 'true_false',
    conceptTag,
    prompt,
    options: ['True', 'False'],
    correctIndex: isTrue ? 0 : 1,
    hints,
    explanationCorrect,
    explanationIncorrect,
    misconception,
  };
}

export function mcqQuiz(
  id: string,
  conceptTag: string,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanationCorrect: string,
  explanationIncorrect: string,
  misconception: string,
  lessonId?: string
): KhanAssessmentQuestion {
  return {
    id,
    format: 'multiple_choice',
    ...(lessonId ? { lessonId } : {}),
    conceptTag,
    prompt,
    options,
    correctIndex,
    explanationCorrect,
    explanationIncorrect,
    misconception,
  };
}

export function fibQuiz(
  id: string,
  conceptTag: string,
  prompt: string,
  acceptedAnswers: string[],
  explanationCorrect: string,
  explanationIncorrect: string,
  misconception: string,
  lessonId?: string
): KhanAssessmentQuestion {
  return {
    id,
    format: 'fill_in_blank',
    ...(lessonId ? { lessonId } : {}),
    conceptTag,
    prompt,
    acceptedAnswers,
    explanationCorrect,
    explanationIncorrect,
    misconception,
  };
}

export function tfQuiz(
  id: string,
  conceptTag: string,
  prompt: string,
  isTrue: boolean,
  explanationCorrect: string,
  explanationIncorrect: string,
  misconception: string,
  lessonId?: string
): KhanAssessmentQuestion {
  return {
    id,
    format: 'true_false',
    ...(lessonId ? { lessonId } : {}),
    conceptTag,
    prompt,
    options: ['True', 'False'],
    correctIndex: isTrue ? 0 : 1,
    explanationCorrect,
    explanationIncorrect,
    misconception,
  };
}
