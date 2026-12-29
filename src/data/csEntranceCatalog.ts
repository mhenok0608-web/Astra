import type { CsExamAcademy, CsExamId, CsPracticeQuestion } from '../types/csEntranceExam';
import { TMUA_ACADEMY, MAT_ACADEMY } from './csEntranceTmuaMat';
import { EJU_ACADEMY, CSCA_ACADEMY } from './csEntranceEjuCsca';

export const CS_EXAM_ACADEMIES: CsExamAcademy[] = [
  TMUA_ACADEMY,
  MAT_ACADEMY,
  EJU_ACADEMY,
  CSCA_ACADEMY,
];

export const CS_EXAM_BY_ID: Record<CsExamId, CsExamAcademy> = {
  tmua: TMUA_ACADEMY,
  mat: MAT_ACADEMY,
  eju: EJU_ACADEMY,
  csca: CSCA_ACADEMY,
};

/**
 * Collects all original MCQ/short-answer practice questions across an exam
 * (plus cross-academy math foundations when generating a larger 48-question CSCA mock).
 * Always labels provenance honestly.
 */
export function buildMockQuestionPool(
  examId: CsExamId,
  targetCount: number
): Array<{
  question: CsPracticeQuestion;
  unitId: string;
  unitTitle: string;
  lessonId: string;
  lessonTitle: string;
  sourceExamId: CsExamId;
}> {
  const academy = CS_EXAM_BY_ID[examId];
  const primary: Array<{
    question: CsPracticeQuestion;
    unitId: string;
    unitTitle: string;
    lessonId: string;
    lessonTitle: string;
    sourceExamId: CsExamId;
  }> = [];

  for (const unit of academy.units) {
    for (const q of unit.unitTest) {
      if (q.format === 'mcq' || q.format === 'short_answer') {
        primary.push({
          question: q,
          unitId: unit.id,
          unitTitle: unit.title,
          lessonId: `${unit.id}-test`,
          lessonTitle: 'Unit Test',
          sourceExamId: examId,
        });
      }
    }
    for (const lesson of unit.lessons) {
      for (const q of [...lesson.stage5MasteryQuiz, ...lesson.stage4GuidedPractice]) {
        if (q.format === 'mcq' || q.format === 'short_answer') {
          primary.push({
            question: q,
            unitId: unit.id,
            unitTitle: unit.title,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            sourceExamId: examId,
          });
        }
      }
    }
  }

  // Deduplicate by question ID
  const seen = new Set<string>();
  const pool = primary.filter((item) => {
    if (seen.has(item.question.id)) return false;
    seen.add(item.question.id);
    return true;
  });

  // If the student requests a larger mock (e.g. 48-question CSCA practice format),
  // top up from the other original entrance-exam math question banks rather than duplicating items.
  if (pool.length < targetCount) {
    const others = CS_EXAM_ACADEMIES.filter((a) => a.id !== examId);
    for (const other of others) {
      for (const unit of other.units) {
        for (const q of unit.unitTest) {
          if (pool.length >= targetCount) break;
          if ((q.format === 'mcq' || q.format === 'short_answer') && !seen.has(q.id)) {
            seen.add(q.id);
            pool.push({
              question: q,
              unitId: unit.id,
              unitTitle: `${other.shortName}: ${unit.title}`,
              lessonId: `${unit.id}-test`,
              lessonTitle: `${other.shortName} Cross-Drill`,
              sourceExamId: other.id,
            });
          }
        }
        for (const lesson of unit.lessons) {
          for (const q of [...lesson.stage5MasteryQuiz, ...lesson.stage4GuidedPractice]) {
            if (pool.length >= targetCount) break;
            if ((q.format === 'mcq' || q.format === 'short_answer') && !seen.has(q.id)) {
              seen.add(q.id);
              pool.push({
                question: q,
                unitId: unit.id,
                unitTitle: `${other.shortName}: ${unit.title}`,
                lessonId: lesson.id,
                lessonTitle: `${other.shortName}: ${lesson.title}`,
                sourceExamId: other.id,
              });
            }
          }
        }
      }
    }
  }

  return pool.slice(0, targetCount);
}
